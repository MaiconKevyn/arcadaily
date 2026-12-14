"""No GitHub writes: disposable bare origin, stub APK/HTTP/gh and file-only Git transport."""

import json
import os
import subprocess as sp
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import publish_release as publisher


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.base = Path(folder.name).resolve()
        self.remote = self.base / "origin.git"
        self.source = self.base / "checkout"
        self.source.mkdir()
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(self.source)
        env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
        env.update(GIT_ALLOW_PROTOCOL="file", GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1")
        self.mock(patch.dict(os.environ, env, clear=True))
        self.git("init", "-q", "--bare", str(self.remote))
        self.git("init", "-q", "-b", "main")
        self.git("config", "user.name", "Release test")
        self.git("config", "user.email", "release@example.invalid")
        self.git("remote", "add", "origin", str(self.remote))
        self.write("app/build.gradle", "versionCode 3\nversionName '0.2.0'\n")
        self.write("package.json", '{"version":"0.2.0"}')
        self.write("package-lock.json", '{"version":"0.2.0","packages":{"":{"version":"0.2.0"}}}')
        self.write("app/src/main/assets/app.js", "<small>Arcadaily · Clube Solar · 0.2.0</small>\n")
        self.write(".gitignore", "build/\n")
        self.git("commit", "-qm", "Base")
        self.git("tag", "v0.2.0")
        self.git("push", "-q", "origin", "main", "v0.2.0")
        self.original = self.git("rev-parse", "HEAD")
        self.args = SimpleNamespace(
            verify=False, resume=False, dry_run=False, kind="patch", message="Ajuste do Echo"
        )
        self.entries = []
        self.actions = []
        self.mock(patch.object(publisher, "remote_refs", self.refs))
        self.public = self.mock(
            patch.object(publisher, "public_release", return_value=("v0.2.0", 3, self.base / "old.apk"))
        )
        self.build = self.mock(patch.object(publisher, "build_and_test", side_effect=self.candidate))
        self.mock(patch.object(publisher, "check_apk", return_value=4))
        # Keep all Git operations real, including atomic push and the local tag.
        self.original_run = publisher.run
        self.original_output = publisher.output
        self.mock(patch.object(publisher, "run", side_effect=self.command))
        self.mock(patch.object(publisher, "output", side_effect=self.query))
        self.verify = self.mock(patch.object(publisher, "verify_latest"))

    def mock(self, ctx):
        self.addCleanup(ctx.stop)
        return ctx.start()

    @staticmethod
    def git(*args):
        return sp.check_output(["git", *args], text=True).strip()

    def refs(self):
        return {
            ref: sha
            for sha, ref in (l.split() for l in self.git("ls-remote", "--refs", "origin").splitlines())
        }

    def write(self, name, data):
        path = Path(name)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(data)
        self.git("add", "--", name)

    def candidate(self, source, old, target, code):
        self.assertEqual(code, 3)
        self.assertIn("versionCode 4", (source / publisher.FILES[0]).read_text())
        for path in publisher.FILES:
            self.assertIn(target, (source / path).read_text())
        apk = source / f"Arcadaily-{target}.apk"
        apk.write_bytes(b"isolated test")
        return apk

    def command(self, *args, **kw):
        if args[0] != "gh":
            return self.original_run(*args, **kw)
        action = args[2]
        self.actions.append(action)
        if action == "create":
            self.assertIn("--draft", args)
            self.assertIn("--verify-tag", args)
            self.entries.append(
                {
                    "id": 1,
                    "tag_name": args[3],
                    "draft": True,
                    "prerelease": False,
                    "assets": [],
                    "body": kw["input"],
                }
            )
        elif action == "upload":
            self.entries[0]["assets"].append(
                {"name": args[4].name, "state": "uploaded", "digest": "sha256:" + publisher.sha(args[4])}
            )
        elif action == "edit":
            self.assertIn("--latest", args)
            self.assertIn("--draft=false", args)
            self.entries[0]["draft"] = False
        else:
            self.fail(str(args))

    def query(self, *args):
        if args[0] != "gh":
            return self.original_output(*args)
        if args[2] == "user":
            return "MaiconKevyn"
        return json.dumps(self.entries[0] if args[2].endswith("/1") else self.entries)

    def publish(self):
        with tempfile.TemporaryDirectory(dir=self.base) as d:
            publisher.publish(self.args, Path(d))

    def test_version_policy(self):
        for kind, expected in [("patch", "1.9.10"), ("minor", "1.10.0"), ("major", "2.0.0")]:
            self.assertEqual(publisher.bump("1.9.9", kind), expected)

    def test_docs_and_tests_do_not_publish(self):
        self.write("AGENTS.md", "Instruções")
        self.write("tests/smoke.js", "// smoke")
        self.publish()
        self.build.assert_not_called()
        self.assertEqual(self.actions, [])

    def test_dry_run_and_failure_preserve_staged_files(self):
        self.write("app/src/main/assets/new.js", "// update")
        before = publisher.snapshot()
        self.args.dry_run = True
        self.publish()
        self.assertEqual(before, publisher.snapshot())
        self.args.dry_run = False
        self.build.side_effect = RuntimeError("teste reprovado")
        with self.assertRaisesRegex(RuntimeError, "reprovado"):
            self.publish()
        self.assertEqual(before, publisher.snapshot())
        self.assertEqual(self.refs()["refs/heads/main"], self.original)
        self.assertEqual(self.actions, [])

    def test_unreviewed_files_and_secret_block(self):
        Path("pending.txt").write_text("Unrelated")
        with self.assertRaisesRegex(RuntimeError, "índice"):
            self.publish()
        self.write("pending.txt", "Reviewed")
        self.write("secret.p12", "fake")
        with self.assertRaisesRegex(RuntimeError, "sensível"):
            self.publish()
        self.build.assert_not_called()

    def test_foreign_origin_rejected(self):
        with self.assertRaisesRegex(RuntimeError, "origin"):
            # Exercise the real origin check before any network access.
            self.check_origin()

    check_origin = staticmethod(publisher.remote_refs)

    def test_index_change_during_testing_prevents_push(self):
        def concurrent(*args):
            apk = self.candidate(*args)
            self.write("other.md", "changed while testing")
            return apk

        self.build.side_effect = concurrent
        self.write("app/src/main/assets/new.js", "// update")
        with self.assertRaisesRegex(RuntimeError, "mudaram"):
            self.publish()
        self.assertEqual(self.actions, [])
        self.assertEqual(self.git("rev-parse", "HEAD"), self.original)

    def test_release_then_resume_after_upload_failure(self):
        self.write("app/src/main/assets/new.js", "// update")

        def fail(*args, **kw):
            if args[:3] == ("gh", "release", "upload"):
                raise RuntimeError("upload interrompido")
            return self.command(*args, **kw)

        with (
            patch.object(publisher, "run", side_effect=fail),
            self.assertRaisesRegex(RuntimeError, "interrompido"),
        ):
            self.publish()
        self.assertTrue(self.entries[0]["draft"])
        self.assertEqual(self.actions, ["create"])
        commit = self.git("rev-parse", "HEAD")
        self.assertEqual(commit, self.refs()["refs/heads/main"])
        self.assertEqual(commit, self.refs()["refs/tags/v0.2.1"])
        self.args.resume = True
        self.publish()
        self.assertEqual(self.git("rev-parse", "HEAD"), commit)
        self.assertEqual(self.actions, ["create", "upload", "edit"])
        self.assertFalse(self.entries[0]["draft"])
        self.assertEqual(self.build.call_count, 1)
        self.verify.assert_called_once()
        self.assertEqual(self.verify.call_args.args[1], "v0.2.1")

    def test_draft_visibility_lag_retries_only_the_read(self):
        apk = Path("fake.apk")
        apk.write_bytes(b"tested")
        stale = iter([True, True, True, False])

        def delayed(*args):
            if args[0] == "gh" and "per_page" in args[2] and next(stale):
                return "[]"
            return self.query(*args)

        with patch.object(publisher, "output", side_effect=delayed), patch.object(publisher.time, "sleep") as sleep:
            publisher.publish_github("v0.3.0", apk, publisher.sha(apk), "test")
        self.assertEqual(sleep.call_count, 2)
        self.assertEqual(self.actions, ["create", "upload", "edit"])

    def test_missing_draft_never_recreated_or_published(self):
        apk = Path("fake.apk")
        apk.write_bytes(b"tested")
        with (
            patch.object(publisher, "output", return_value="[]"),
            patch.object(publisher.time, "sleep"),
            self.assertRaisesRegex(RuntimeError, "rascunho ainda não apareceu"),
        ):
            publisher.publish_github("v0.3.0", apk, publisher.sha(apk), "test")
        self.assertEqual(self.actions, ["create"])

    def test_mismatched_asset_never_published(self):
        apk = Path("fake.apk")
        apk.write_text("test")
        digest = publisher.sha(apk)
        self.entries.append(
            {
                "id": 1,
                "tag_name": "v0.2.1",
                "body": digest,
                "prerelease": False,
                "draft": True,
                "assets": [{"name": apk.name, "state": "uploaded", "digest": "sha256:bad"}],
            }
        )
        with self.assertRaisesRegex(RuntimeError, "divergentes"):
            publisher.publish_github("v0.2.1", apk, digest, "test")
        self.assertEqual(self.actions, [])

    def test_git_rejection_preserves_reviewed_index(self):
        self.write("app/src/main/assets/new.js", "// reviewed")
        before = publisher.snapshot()
        hook = Path(".git/hooks/pre-commit")
        hook.write_text("#!/bin/sh\nexit 1\n")
        hook.chmod(0o755)
        with self.assertRaises(sp.CalledProcessError):
            self.publish()
        self.assertEqual(publisher.snapshot(), before)
        self.assertEqual(self.actions, [])
        self.assertNotIn("refs/tags/v0.2.1", self.refs())

    def test_existing_tag_not_moved(self):
        self.write("app/src/main/assets/new.js", "// new")
        self.git("tag", "v0.2.1")
        with self.assertRaisesRegex(RuntimeError, "já existe"):
            self.publish()
        self.build.assert_not_called()
        self.assertEqual(self.actions, [])

    def test_minor_success_and_idempotent_resume(self):
        self.write("app/src/main/assets/new.js", "// new")
        self.args.kind = "minor"
        self.publish()
        self.assertEqual(self.actions, ["create", "upload", "edit"])
        self.assertEqual(self.refs()["refs/tags/v0.3.0"], self.git("rev-parse", "HEAD"))
        apk = Path("build/Arcadaily-0.3.0.apk")
        self.public.return_value = ("v0.3.0", 4, apk)
        self.args.resume = True
        self.publish()
        self.assertEqual(self.actions, ["create", "upload", "edit"])
        self.assertEqual(self.build.call_count, 1)

    def test_only_checked_content_can_be_uploaded(self):
        apk = Path("candidate.apk")
        apk.write_text("updated after testing")
        with self.assertRaisesRegex(RuntimeError, "alterado"):
            publisher.publish_github("v0.2.1", apk, "0" * 64, "test")
        self.assertEqual(self.actions, [])


if __name__ == "__main__":
    unittest.main()
