"""Exercise an actual Android upgrade and both game modes on a disposable AVD."""

import contextlib
import os
import re
import socket
import subprocess as sp
import time
import xml.etree.ElementTree as ET

PACKAGE = "com.maiconkevyn.arcadaily"


def free_port():
    active = sp.check_output(["adb", "devices"], text=True)
    for port in range(5576, 5682, 2):
        if f"emulator-{port}\t" in active:
            continue
        try:
            with socket.socket() as a, socket.socket() as b:
                a.bind(("127.0.0.1", port))
                b.bind(("127.0.0.1", port + 1))
                return port
        except OSError:
            continue
    raise RuntimeError("Sem par de portas livre para o emulador.")


@contextlib.contextmanager
def isolated_device(log):
    avd = os.getenv("ARCADAILY_AVD", "Monk_Galaxy")
    if avd not in sp.check_output(["emulator", "-list-avds"], text=True).splitlines():
        raise RuntimeError("Defina ARCADAILY_AVD com o nome de um AVD local de teste.")
    port = free_port()
    serial = f"emulator-{port}"
    print(f"Android offline · {avd} · {serial} · sessão temporária")
    with log.open("w") as output:
        proc = sp.Popen(
            [
                "emulator",
                "-avd",
                avd,
                "-port",
                str(port),
                "-read-only",
                "-gpu",
                "host",
                "-no-window",
                "-no-audio",
                "-no-boot-anim",
                "-no-snapshot",
                "-no-metrics",
            ],
            stdout=output,
            stderr=sp.STDOUT,
            start_new_session=True,
        )

    def adb(*args):
        if proc.poll() is not None:
            raise RuntimeError("Emulador encerrou. " + log.read_text()[-600:])
        return sp.check_output(["adb", "-s", serial, *args], text=True, timeout=90).strip()

    try:
        deadline = time.monotonic() + 180
        while time.monotonic() < deadline:
            # Never operate on an existing endpoint even if a second process won the port race.
            owners = sp.run(
                ["lsof", "-nP", "-t", f"-iTCP:{port}", "-sTCP:LISTEN"],
                capture_output=True,
                text=True,
                check=False,
            ).stdout.split()
            if proc.poll() is not None:
                raise RuntimeError(log.read_text()[-600:])
            if (
                str(proc.pid) in owners
                and f"{serial}\tdevice" in sp.check_output(["adb", "devices"], text=True)
                and adb("shell", "getprop", "sys.boot_completed") == "1"
            ):
                break
            time.sleep(1)
        else:
            raise RuntimeError("O emulador temporário não iniciou em 180 s.")
        for package in (PACKAGE, PACKAGE + ".debug"):
            if "package:" + package in adb("shell", "pm", "list", "packages", package).splitlines():
                raise RuntimeError("Use um AVD sem Arcadaily instalado para os testes.")
        adb("shell", "cmd", "connectivity", "airplane-mode", "enable")
        adb("shell", "svc", "wifi", "disable")
        adb("shell", "svc", "data", "disable")
        if "Active default network: none" not in adb("shell", "dumpsys", "connectivity"):
            raise RuntimeError("Android ainda conectado à rede.")
        yield adb
    finally:
        # Stop only the child created by this invocation.
        if proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(timeout=15)
            except sp.TimeoutExpired:
                proc.kill()
                proc.wait()


def screen(adb, pattern):
    for _ in range(5):
        xml = adb("exec-out", "uiautomator", "dump", "/dev/tty")
        if "</hierarchy>" not in xml:
            continue
        root = ET.fromstring(xml[: xml.index("</hierarchy>") + len("</hierarchy>")])
        labels = {
            node.get("text"): node.get("bounds")
            for node in root.iter("node")
            if node.get("package") == PACKAGE and node.get("text")
        }
        if any(re.fullmatch(pattern, label) for label in labels):
            return labels
    raise RuntimeError(f"Interface de produção não exibiu {pattern!r}.")


def tap(adb, labels, pattern):
    bounds = next((v for k, v in labels.items() if re.fullmatch(pattern, k)), None)
    if bounds is None:
        raise RuntimeError(f"Botão ausente: {pattern}")
    x, y, x2, y2 = map(int, re.findall(r"\d+", bounds))
    adb("shell", "input", "tap", str((x + x2) // 2), str((y + y2) // 2))
    time.sleep(0.45)


def history(adb):
    tap(adb, screen(adb, "Histórico"), "Histórico")
    labels = screen(adb, r"\d+/\d+ acertos")
    if "Solo" not in labels:
        raise RuntimeError("Histórico do Solo ausente.")
    return next(k for k in labels if k.endswith(" acertos"))


def verify_upgrade(adb, previous, candidate, version):
    def launch(apk):
        adb("install", "-r", str(apk))
        adb("shell", "am", "start", "-W", PACKAGE + "/.MainActivity")
        time.sleep(1)

    launch(previous)
    daily = r"Diário 0/[1-9]\d*"
    home = screen(adb, daily)
    tap(adb, home, daily)
    tap(adb, screen(adb, "Solo, jogar"), "Solo, jogar")
    # A daily circuit records a score even with misses. Locate the board without
    # assuming a display resolution. The central area is tappable at every size.
    board = screen(adb, r"Rodada \d+ / \d+")
    rounds = int(next(k for k in board if k.startswith("Rodada ")).split("/")[-1])
    x, y, x2, y2 = map(int, re.findall(r"\d+", board["Arcadaily · Clube Solar"]))
    if not 1 <= rounds <= 32:
        raise RuntimeError("Quantidade de rodadas inesperada.")
    # Aim just off centre so an even-sized grid does not put the tap in a gutter.
    tx, ty = x + int(0.44 * (x2 - x)), y + int(0.54 * (y2 - y))
    for _ in range(rounds):
        adb("shell", "input", "tap", str(tx), str(ty))
        time.sleep(1.1)
    tap(adb, screen(adb, "Voltar ao início"), "Voltar ao início")
    before = history(adb)
    adb("shell", "am", "force-stop", PACKAGE)
    launch(candidate)
    if history(adb) != before:
        raise RuntimeError("O resultado salvo mudou na atualização.")
    if f"versionName={version}" not in adb("shell", "dumpsys", "package", PACKAGE):
        raise RuntimeError("Versão inesperada após atualizar.")
    print(f"Atualização offline OK · Solo · {before} preservado")


def verify_android(source, previous, candidate, version):
    with isolated_device(source.parent / "emulator.log") as adb:
        verify_upgrade(adb, previous, candidate, version)
        debug = PACKAGE + ".debug"
        adb("install", str(source / "app/build/outputs/apk/debug/app-debug.apk"))
        adb("shell", "am", "start", "-W", debug + "/" + PACKAGE + ".MainActivity")
        pid = adb("shell", "pidof", debug)
        if not pid.isdigit():
            raise RuntimeError("Processo de teste não iniciou.")
        port = adb("forward", "tcp:0", "localabstract:webview_devtools_remote_" + pid)
        try:
            time.sleep(2)
            env = dict(os.environ, ARC_CDP="http://127.0.0.1:" + port)
            for test in ["smoke.js", "endless.js"]:
                sp.run(["node", "tests/" + test], check=True, cwd=source, env=env, timeout=390)
        finally:
            adb("forward", "--remove", "tcp:" + port)
