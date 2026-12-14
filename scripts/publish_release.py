"""Arcadaily local publisher. Only publish the exact Git index that passed the gates."""

import argparse
import fcntl
import hashlib
import json
import os
import re
import shutil
import subprocess as sp
import sys
import tempfile
import time
from pathlib import Path

from verify_android import PACKAGE, verify_android

REPO = "MaiconKevyn/arcadaily"
URL = "https://github.com/" + REPO
API = "https://api.github.com/repos/" + REPO
VERSION = r"(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)"
FILES = ("app/build.gradle", "package.json", "package-lock.json", "app/src/main/assets/app.js")
APP_PATHS = (
    "app/src/main",
    "app/src/release",
    "app/build.gradle",
    "app/proguard-rules.pro",
    "build.gradle",
    "settings.gradle",
    "gradle.properties",
    "gradle",
    "gradlew",
)
GH = ["gh", "release"]


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def output(*cmd):
    return sp.check_output(cmd, text=True, timeout=120).strip()


def git(*args):
    return output("git", *args)


def run(*cmd, **kwargs):
    sp.run(cmd, check=True, **kwargs)


def bump(version, kind):
    require(re.fullmatch(VERSION, version), "Versão inválida.")
    numbers = list(map(int, version.split(".")))
    i = ("major", "minor", "patch").index(kind)
    return ".".join(map(str, numbers[:i] + [numbers[i] + 1] + [0] * (2 - i)))


def replace_one(path, pattern, value):
    data = path.read_text()
    require(len(re.findall(pattern, data)) == 1, f"Versão ausente, duplicada ou divergente em {path.name}.")
    path.write_text(re.sub(pattern, lambda m: m[1] + str(value), data))


def prepare_version(source, current, code, target):
    gradle, package, lock, app = (source / f for f in FILES)
    v = re.escape(current)
    replace_one(gradle, rf"(?m)^(\s*versionCode\s+){code}(?=\s*$)", code + 1)
    replace_one(gradle, rf"(?m)^(\s*versionName\s+'){v}(?=')", target)
    replace_one(app, rf"(<small>Arcadaily · Clube Solar · ){v}(?=</small>)", target)
    for path in (package, lock):
        data = json.loads(path.read_text())
        entries = [data] if path == package else [data, data["packages"][""]]
        for entry in entries:
            require(entry["version"] == current, "Versão divergente em " + path.name)
            entry["version"] = target
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def check_apk(apk, version, expected=None):
    tools = Path(os.environ["ANDROID_HOME"]) / "build-tools/35.0.0"
    if expected:
        require(sha(apk) == expected, "O SHA-256 do APK diverge do artefato esperado.")
    cert = output(tools / "apksigner", "verify", "--print-certs", apk)
    fingerprints = re.findall(r"Signer #\d+ certificate SHA-256 digest: (\w+)", cert)
    require(
        fingerprints == [Path("scripts/release-cert.sha256").read_text().strip()],
        "Certificado diferente da assinatura oficial.",
    )
    manifest = output(tools / "aapt", "dump", "badging", apk)
    match = re.search(r"package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'", manifest)
    require(match and match[1] == PACKAGE and match[3] == version, "Pacote ou versão incorretos.")
    require(
        "application-debuggable" not in manifest and "android.permission.INTERNET" not in manifest,
        "APK de depuração ou com permissão de internet.",
    )
    return int(match[2])


def download(url, path):
    run("curl", "-q", "--proto", "=https", "-fsSL", "--retry", "2", "--max-time", "90", "--output", path, url)


def public_release(work, expected=None):
    meta = work / "latest.json"
    download(API + "/releases/latest", meta)
    release = json.loads(meta.read_text())
    tag = release["tag_name"]
    require(
        re.fullmatch("v" + VERSION, tag) and not release["draft"] and not release["prerelease"],
        "A release mais recente não é estável.",
    )
    require(len(release["assets"]) == 1, "A release deve conter um único APK universal.")
    asset = release["assets"][0]
    name = f"Arcadaily-{tag[1:]}.apk"
    url = f"{URL}/releases/download/{tag}/{name}"
    require(asset["browser_download_url"] == url and asset["state"] == "uploaded", "Anexo incorreto.")
    apk = work / name
    download(url, apk)
    require(asset["digest"] == "sha256:" + sha(apk), "Digest do GitHub inválido.")
    code = check_apk(apk, tag[1:], expected)
    print(f"Release pública validada · {tag} · código {code} · SHA-256 {sha(apk)}")
    return tag, code, apk


def verify_latest(work, tag, digest):
    # The anonymous GitHub API can still serve the preceding release for a minute.
    for wait in (0, 5, 15, 25, 35):
        time.sleep(wait)
        try:
            latest, _, _ = public_release(work, digest)
            require(latest == tag, "O GitHub ainda não marcou a tag correta como Latest.")
            print(f"{URL}/releases/tag/{tag}\nObtainium · {URL}")
            return
        except (RuntimeError, sp.CalledProcessError):
            if wait == 35:
                raise
            print("Aguardando a confirmação pelo endereço público do GitHub…")


def remote_refs():
    remotes = git("remote", "get-url", "--push", "--all", "origin").splitlines()
    allowed = (URL, URL + ".git", f"git@github.com:{REPO}.git", f"ssh://git@github.com/{REPO}.git")
    require(
        len(remotes) == 1 and remotes[0] in allowed and git("remote", "get-url", "origin") in allowed,
        "origin deve apontar para " + URL,
    )
    lines = git("ls-remote", "--refs", "origin", "refs/heads/main", "refs/tags/v*").splitlines()
    return {name: oid for oid, name in (line.split() for line in lines)}


def snapshot():
    require(git("branch", "--show-current") == "main", "Publique na branch main.")
    require(
        not git("diff", "--name-only") and not git("ls-files", "--others", "--exclude-standard"),
        "Revise e adicione ao índice somente arquivos da entrega. Há alterações fora do índice.",
    )
    for name in ("MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "rebase-merge", "rebase-apply"):
        require(not Path(git("rev-parse", "--git-path", name)).exists(), "Operação Git em andamento.")
    return git("rev-parse", "HEAD"), git("write-tree")


def preflight(tag, head):
    remote = remote_refs()
    base = git("rev-parse", "--verify", f"refs/tags/{tag}")
    require(remote.get("refs/tags/" + tag) == base, "Tag pública diferente da local.")
    main = remote["refs/heads/main"]
    run("git", "merge-base", "--is-ancestor", base, main)
    run("git", "merge-base", "--is-ancestor", main, head)
    run("git", "diff", "--cached", "--check", tag)
    files = git("diff", "--cached", "--no-renames", "--name-only", tag).splitlines()
    for path in files:
        require(
            not re.search(
                r"(^|/)(\.env(?:\..*)?|local\.properties|(?:signing|keystore)\.properties)$"
                r"|\.(?:apk|aab|p12|pfx|jks|keystore|pem|key|pass|idsig)$",
                path,
                re.IGNORECASE,
            ),
            "Artefato local ou arquivo sensível no índice.",
        )
    require("scripts/release-cert.sha256" not in files, "O certificado oficial mudou.")
    require(
        not any(line.startswith(("120000 ", "160000 ")) for line in git("ls-files", "--stage").splitlines()),
        "Revise os links simbólicos ou submódulos antes de executar uma cópia de release.",
    )
    return remote, bool(git("diff", "--cached", "--name-only", tag, "--", *APP_PATHS))


def build_and_test(source, previous, target, code):
    run("npm", "ci", "--prefer-offline", "--no-audit", "--no-fund", cwd=source)
    run("npm", "run", "test:all", cwd=source)
    run("./gradlew", ":app:assembleDebug", cwd=source)
    run("./scripts/release-android.sh", cwd=source)
    apk = source / f"build/Arcadaily-{target}.apk"
    require(check_apk(apk, target) == code + 1, "versionCode deve avançar uma unidade.")
    verify_android(source, previous, apk, target)
    return apk


def publish_github(tag, apk, digest, message):
    require(sha(apk) == digest, "APK alterado após a validação.")

    def release():
        items = json.loads(output("gh", "api", f"repos/{REPO}/releases?per_page=100"))
        return next((r for r in items if r["tag_name"] == tag), None)

    entry = release()
    if not entry:
        notes = (
            f"{message}\n\nAtualize pelo Obtainium usando a mesma origem {URL}.\n\n"
            f"APK universal · {PACKAGE} · SHA-256\n\n    {digest}\n"
        )
        run(
            *GH,
            "create",
            tag,
            "--repo",
            REPO,
            "--verify-tag",
            "--draft",
            "--title",
            "Arcadaily " + tag,
            "--notes-file",
            "-",
            input=notes,
            text=True,
        )
        # GitHub may still serve the list from just before "gh release create".
        # Retry only this read, never the write or a conflicting release.
        for wait in (0, 2, 4, 8, 16, 30):
            if wait:
                print("Aguardando o rascunho na lista de releases do GitHub…")
                time.sleep(wait)
            entry = release()
            if entry:
                break
        require(entry, "O rascunho ainda não apareceu na lista de releases do GitHub.")
    require(
        not entry["prerelease"] and digest in (entry["body"] or ""),
        "Release em conflito. Confira o rascunho no GitHub.",
    )
    if entry["draft"] and not entry["assets"]:
        run(*GH, "upload", tag, apk, "--repo", REPO)
        entry = json.loads(output("gh", "api", f"repos/{REPO}/releases/{entry['id']}"))
    assets = entry["assets"]
    require(
        len(assets) == 1
        and assets[0]["name"] == apk.name
        and assets[0]["state"] == "uploaded"
        and assets[0]["digest"] == "sha256:" + digest,
        "Anexos divergentes. Nenhum arquivo substituído.",
    )
    if entry["draft"]:
        run(*GH, "edit", tag, "--repo", REPO, "--draft=false", "--latest")


def deliver(work, head, tag, apk, digest, message):
    require(snapshot() == (head, git("rev-parse", "HEAD^{tree}")), "O commit da entrega mudou.")
    ref = "refs/tags/" + tag
    remote = remote_refs()
    require(remote.get(ref, head) == head, "A tag remota já pertence a outro commit.")
    if not git("tag", "--list", tag):
        run("git", "tag", tag, head)
    require(git("rev-parse", ref) == head, "A tag local aponta para outro commit.")
    if remote.get(ref) != head or remote["refs/heads/main"] != head:
        run(
            "git",
            "-c",
            "credential.helper=",
            "-c",
            "credential.helper=!gh auth git-credential",
            "push",
            "--atomic",
            "origin",
            head + ":refs/heads/main",
            ref,
        )
    refs = remote_refs()
    require(refs.get(ref) == refs.get("refs/heads/main") == head, "Falha ao confirmar o push atômico.")
    publish_github(tag, apk, digest, message)
    verify_latest(work, tag, digest)


def release_commit(source, head, tag, current, message, digest):
    original = {f: Path(f).read_bytes() for f in FILES}
    versioned = {f: (source / f).read_bytes() for f in FILES}
    for f, data in versioned.items():
        Path(f).write_bytes(data)
    try:
        run("git", "add", "--", *FILES)
        run("git", "diff", "--cached", "--check")
        tested_tree = git("write-tree")
        run(
            "git",
            "-c",
            "user.name=MaiconKevyn",
            "-c",
            "user.email=101146083+MaiconKevyn@users.noreply.github.com",
            "commit",
            "-m",
            f"Release {tag} · {message}",
            "-m",
            f"Base: {current}\nAPK-SHA256: {digest}",
        )
    except (Exception, KeyboardInterrupt):
        # Do not overwrite edits made concurrently or by a hook.
        if (
            git("rev-parse", "HEAD") == head
            and all(Path(f).read_bytes() == versioned[f] for f in FILES)
            and not git("diff", "--name-only", "--", *FILES)
        ):
            for f, data in original.items():
                Path(f).write_bytes(data)
            run("git", "add", "--", *FILES)
        raise
    require(git("rev-parse", "HEAD^{tree}") == tested_tree, "Commit divergente do índice validado.")
    return git("rev-parse", "HEAD")


def publish(args, work):
    if args.verify:
        tag, _, _ = public_release(work)
        print(f"{URL}/releases/tag/{tag}")
        return
    head, tree = snapshot()
    current, code, previous = public_release(work)
    remote, changed = preflight(current, head)
    if args.resume:
        body = git("log", "-1", "--format=%B")
        marker = re.fullmatch(
            r"Release (v" + VERSION + r") · (.+)\n\nBase: (v" + VERSION + r")\nAPK-SHA256: ([0-9a-f]{64})",
            body,
        )
        require(
            marker and tree == git("rev-parse", "HEAD^{tree}"),
            "Retome somente o commit de release, com índice e arquivos limpos.",
        )
        tag, message, base, digest = marker.groups()
        require(current in (base, tag), "Existe uma release mais recente.")
        if current == tag:
            require(
                remote.get("refs/tags/" + tag) == head and sha(previous) == digest,
                "A release pública não corresponde ao commit.",
            )
            print("Release já publicada e conferida.")
            return
        apk = Path("build") / f"Arcadaily-{tag[1:]}.apk"
        require(check_apk(apk, tag[1:], digest) == code + 1, "Código de retomada inválido.")
    else:
        if not changed and not args.dry_run:
            print("Sem alterações no app desde " + current + ". Nenhum commit, tag ou APK publicado.")
            return
        require(args.dry_run or args.message, "Informe --message com o resumo da atualização.")
        target = bump(current[1:], args.kind)
        tag = "v" + target
        require(
            not git("tag", "--list", tag) and "refs/tags/" + tag not in remote,
            f"{tag} já existe. Confira se deve usar --resume.",
        )
        if not args.dry_run:
            require(
                not re.match(r"^Release v[\d.]+ · ", git("log", "-1", "--format=%s"))
                or head == git("rev-parse", current),
                "Há uma publicação pendente. Use --resume.",
            )
            output("gh", "api", "user", "--jq", ".login")
        print(f"{current} → {tag} · versionCode {code} → {code + 1}")
        source = work / "source"
        source.mkdir()
        run("git", "checkout-index", "--all", "--prefix=" + str(source) + "/")
        require(snapshot() == (head, tree), "O índice mudou ao preparar a cópia.")
        prepare_version(source, current[1:], code, target)
        candidate = build_and_test(source, previous, target, code)
        digest = sha(candidate)
        require(snapshot() == (head, tree), "Os arquivos mudaram durante os testes. Recomece a validação.")
        if args.dry_run:
            print(f"Simulação OK · {tag} · nenhuma alteração no checkout, commit, tag, push ou release.")
            return
        apk = Path("build") / candidate.name
        apk.parent.mkdir(exist_ok=True)
        shutil.copyfile(candidate, apk)
        require(sha(apk) == digest, "Cópia do APK corrompida.")
        message = args.message
        head = release_commit(source, head, tag, current, message, digest)
    try:
        deliver(work, head, tag, apk, digest, message)
    except (Exception, KeyboardInterrupt):
        print(
            "Após corrigir a falha, rode ./scripts/publish-release.sh --resume. Preserve o APK.",
            file=sys.stderr,
        )
        raise


def main():
    parser = argparse.ArgumentParser(description="Publicar o índice revisado do Arcadaily para o Obtainium.")
    parser.add_argument("kind", nargs="?", choices=["patch", "minor", "major"], default="patch")
    parser.add_argument("--message", help="Resumo público em uma linha, usado no commit e nas notas.")
    group = parser.add_mutually_exclusive_group()
    group.add_argument(
        "--dry-run", action="store_true", help="Simular a próxima versão com os testes e a assinatura."
    )
    group.add_argument("--verify", action="store_true", help="Baixar e verificar a release pública atual.")
    group.add_argument(
        "--resume", action="store_true", help="Retomar uma entrega interrompida após o commit."
    )
    args = parser.parse_args()
    if args.message is not None:
        args.message = args.message.strip()
        require(
            0 < len(args.message) <= 160 and len(args.message.splitlines()) == 1,
            "O resumo deve ter uma linha de até 160 caracteres.",
        )
    lock = Path(git("rev-parse", "--git-common-dir")) / "arcadaily-release.lock"
    with lock.open("a") as handle, tempfile.TemporaryDirectory(prefix="arcadaily-release-") as d:
        try:
            fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise RuntimeError("Outra publicação está em andamento.") from None
        publish(args, Path(d).resolve())


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, OSError, sp.SubprocessError, ValueError, KeyError) as error:
        sys.exit(f"Falha na publicação: {error}")
