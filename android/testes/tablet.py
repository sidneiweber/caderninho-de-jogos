"""Usa o app como uma criança e como os pais, num tablet simulado recém-criado.

python3 testes/tablet.py app-debug.apk   (precisa do adb e de um emulador ligado, sem contas)
Nunca rode no tablet de verdade: o teste apaga as configurações do app.
"""
import pathlib, re, subprocess, sys, time
import xml.etree.ElementTree as ET

APP = "app.caderninho.infantil"
TELAS = pathlib.Path(__file__).parent / "telas"
TELAS.mkdir(exist_ok=True)


def adb(*a, ok=True):
    r = subprocess.run(["adb", *a], capture_output=True, text=True, timeout=120)
    if ok and r.returncode:
        raise SystemExit(f"adb {' '.join(a)}\n{r.stdout}{r.stderr}")
    return r.stdout + r.stderr


def sh(c, ok=True):
    return adb("shell", c, ok=ok)


def foto(nome):
    (TELAS / f"{nome}.png").write_bytes(subprocess.run(["adb", "exec-out", "screencap", "-p"], capture_output=True).stdout)


def nos():
    for _ in range(5):
        sh("uiautomator dump /sdcard/t.xml", ok=False)
        x = subprocess.run(["adb", "exec-out", "cat", "/sdcard/t.xml"], capture_output=True, text=True).stdout
        try:
            return list(ET.fromstring(x[x.index("<?xml"):]).iter("node"))
        except (ValueError, ET.ParseError):
            time.sleep(1)
    return []


def ate(oque, teste, seg=25):
    fim = time.time() + seg
    while time.time() < fim:
        r = teste()
        if r is not None and r is not False:  # um nó sem filhos conta como falso
            print("✓", oque, flush=True)
            return r
        time.sleep(0.7)
    foto("falhou")
    print("Na tela:", [n.get("text") for n in nos() if n.get("text")], "\nNa frente:", frente())
    print(adb("logcat", "-d", "-t", "150", "AndroidRuntime:E", "Caderninho:V", "ActivityTaskManager:I", "*:S"))
    raise SystemExit("FALHOU: " + oque)


def achar(t):
    for n in nos():
        if t in (n.get("text"), n.get("content-desc")) or (t.endswith("…") and n.get("text", "").startswith(t[:-1])):
            return n


def ver(t, seg=25):
    return ate(f"aparece “{t}”", lambda: achar(t), seg)


def apertar(n):
    a, b, c, d = map(int, re.findall(r"\d+", n.get("bounds")))
    sh(f"input tap {(a + c) // 2} {(b + d) // 2}")


def tocar(t):
    apertar(ver(t))


def numeros(s):
    teclas = {n.get("text"): n for n in nos()}
    for k in s + "✓":
        apertar(teclas[k])


def contas(n):
    for _ in range(n):
        t = ate("aparece uma conta", lambda: next((x.get("text") for x in nos() if re.fullmatch(r"\d+ [+−×] \d+", x.get("text", ""))), None))
        a, op, b = t.split()
        a, b = int(a), int(b)
        numeros(str(a + b if op == "+" else a - b if op == "−" else a * b))
        time.sleep(0.5)


def frente():
    m = re.search(r"(?:topResumedActivity|mResumedActivity|ResumedActivity)\W.*?u0 ([\w.]+)/", sh("dumpsys activity activities"))
    return m.group(1) if m else ""


def na_frente(pacote):
    ate(f"{pacote} está na frente", lambda: frente() == pacote)


def presa():
    return "mLockTaskModeState=LOCKED" in sh("dumpsys activity activities")


def ajuste(extras):
    sh(f"am broadcast -n {APP}/.Ajuste {extras}")


def tentar_fugir(pacote, intent):
    sh(f"am start {intent}", ok=False)
    time.sleep(4)
    assert frente() != pacote, f"{pacote} abriu e não devia"
    print(f"✓ {pacote} não abre", flush=True)


def abre(categoria):
    r = sh(f"cmd package resolve-activity --brief -a android.intent.action.MAIN -c {categoria}", ok=False).strip().splitlines()[-1]
    return r.split("/")[0], f"-n '{r}'"


adb("wait-for-device")
sh("settings put global hidden_api_policy 1", ok=False)
CONTATOS, abre_contatos = abre("android.intent.category.APP_CONTACTS")
NORMAL, _ = abre("android.intent.category.HOME")
AJUSTES, abre_ajustes = "com.android.settings", "-a android.settings.SETTINGS"
print("contatos:", CONTATOS, "| tela normal:", NORMAL)

# ---------- instalação e bloqueio firme ----------
adb("install", "-r", sys.argv[1])
print(sh(f"dpm set-device-owner {APP}/.Admin"))
sh(f"am start -n {APP}/.Inicio")
ver("Crie a senha dos pais")
numeros("1234")
ver("Digite a senha de novo")
numeros("1234")
ver("Bloqueio firme: …")
foto("1-pais")
ajuste(f"--es app {CONTATOS}")
tocar("Ligar o modo infantil")
ver("Responda para começar")
foto("2-conta")
ate("a tela está presa", presa)
contas(1)
ver("Oi! Vamos brincar?")
foto("3-inicio")

# ---------- sem saída ----------
sh("input keyevent HOME"); sh("input keyevent BACK"); sh("input keyevent APP_SWITCH")
na_frente(APP)
tentar_fugir(AJUSTES, abre_ajustes)
tocar("Caderninho de jogos")
ver("Português", 60)
foto("4-jogos")
sh("input keyevent HOME")
ver("Oi! Vamos brincar?")

# ---------- tempo ----------
rotulo = next(n.get("text") for n in nos() if n.get("text") in ("Contacts", "Contatos"))
tocar(rotulo)
na_frente(CONTATOS)
ajuste("--ei usadoSeg 3594")
ver("O tempo de hoje acabou")
foto("5-acabou")
na_frente(APP)
tentar_fugir(CONTATOS, abre_contatos)
tocar("Quero fazer contas")
contas(5)
ver("⏰ 10 min")
tocar(rotulo)
na_frente(CONTATOS)

# ---------- apagar a tela e reiniciar ----------
sh("input keyevent SLEEP"); time.sleep(2)
sh("input keyevent WAKEUP"); sh("wm dismiss-keyguard", ok=False)
ver("Responda para começar")
adb("reboot")
time.sleep(10)
adb("wait-for-device")
ate("o tablet ligou", lambda: sh("getprop sys.boot_completed", ok=False).strip() == "1", 180)
sh("input keyevent WAKEUP", ok=False); sh("wm dismiss-keyguard", ok=False)
ver("Responda para começar", 90)
ate("a tela está presa depois de reiniciar", presa)

# ---------- pais ----------
tocar("Área dos pais")
ver("Digite a senha")
numeros("9999")
ver("Senha errada")
numeros("1234")
tocar("Desligar o modo infantil")
ate("a tela está solta", lambda: not presa())
na_frente(NORMAL)
sh("input keyevent HOME"); time.sleep(2)
na_frente(NORMAL)

# ---------- reiniciar liga de novo, e a senha esquecida ----------
sh(f"am broadcast -n {APP}/.Recuperar")
ver("Crie a senha dos pais")
numeros("4321")
ver("Digite a senha de novo")
numeros("4321")
ver("Área dos pais")

# ---------- modo simples ----------
for _ in range(25):
    if achar("Remover o bloqueio firme") is not None:
        break
    sh("input swipe 600 1000 600 200 200")
tocar("Remover o bloqueio firme")
tocar("REMOVER" if achar("REMOVER") is not None else "Remover")
ate("o app não é mais dono do tablet", lambda: APP not in sh("dumpsys device_policy | grep -A3 'Device Owner'", ok=False))
sh(f"cmd package set-home-activity {APP}/.Inicio")
sh(f"appops set {APP} SYSTEM_ALERT_WINDOW allow"); sh(f"appops set {APP} GET_USAGE_STATS allow")
sh("input keyevent HOME"); time.sleep(2)
na_frente(NORMAL)
sh(f"am start -n {APP}/.Inicio")
ver("Digite a senha")
numeros("4321")
tocar("Ligar o modo infantil")
contas(1)
ver("Oi! Vamos brincar?")
sh(f"am start {abre_ajustes}")
time.sleep(6)
na_frente(APP)
adb("uninstall", APP)
print("Tudo certo.")
