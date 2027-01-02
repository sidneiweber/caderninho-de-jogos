/* Abre o Caderninho dentro do jsdom (um navegador de mentira, sem tela) e oferece as mãos da criança:
   tocar, teclar, arrastar e esperar. Nada aqui muda os arquivos do site. */
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { JSDOM, VirtualConsole } from "jsdom";

export const RAIZ = path.resolve(import.meta.dirname, "..");
export const ler = (arquivo) => fs.readFileSync(path.join(RAIZ, arquivo), "utf8");
export const NIVEIS = ["facil", "medio", "dificil"];

// O sorteio é sempre o mesmo, para um erro poder ser repetido. Para variar: SEMENTE=123 npm test
export const SEMENTE = Number(process.env.SEMENTE) || 1;
function sorteio(semente) { // mulberry32
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Os testes precisam ver o que o index.html guarda dentro da função dele. A "janela" entra só na cópia aberta no teste.
const ANCORA = "function start(saved) {";
const JANELA = "window.__teste = { S, GAMES, TEMAS, EXTRAS, PAGES, BANK };\n  ";

// os <script src> do próprio site vão para dentro da página, assim arquivo novo também é testado
function pagina() {
  const html = ler("index.html");
  assert.equal(html.split(ANCORA).length, 2, `Não achei "${ANCORA}" uma única vez no index.html. Se o código mudou, atualize ANCORA em testes/caderninho.js.`);
  return html
    .replace(ANCORA, () => JANELA + ANCORA)
    .replace(/<script src="([^":]+)"><\/script>/g, (_, src) => `<script>${ler(src)}\n//# sourceURL=${src}\n</script>`);
}

// relógio de mentira: o tempo só anda quando o teste chama esperar()
function criarRelogio() {
  let agora = 0, id = 0;
  const fila = new Map();
  const agendar = (fn, ms, cada) => { fila.set(++id, { fn, em: agora + Math.max(ms || 0, 1), cada }); return id; };
  return {
    agora: () => agora,
    agendar,
    cancelar: (n) => fila.delete(n),
    andar(ms) {
      const fim = agora + ms;
      for (;;) {
        let n = null;
        for (const [k, t] of fila) if (t.em <= fim && (n === null || t.em < fila.get(n).em)) n = k;
        if (n === null) break;
        const t = fila.get(n);
        agora = Math.max(agora, t.em);
        if (t.cada) t.em = agora + t.cada; else fila.delete(n);
        t.fn(agora);
      }
      agora = fim;
    },
  };
}

// o que o jsdom não tem: desenho, som, voz e janela de pergunta
function completar(window, relogio, falas, { memoria, movimento, app }) {
  for (const [k, v] of Object.entries(memoria)) window.localStorage.setItem("forca:" + k, JSON.stringify(v));
  window.Math.random = sorteio(SEMENTE);
  window.setTimeout = (fn, ms) => relogio.agendar(fn, ms);
  window.setInterval = (fn, ms) => relogio.agendar(fn, ms, Math.max(ms || 0, 1));
  window.requestAnimationFrame = (fn) => relogio.agendar(fn, 16);
  window.clearTimeout = window.clearInterval = window.cancelAnimationFrame = relogio.cancelar;
  Object.defineProperty(window.performance, "now", { value: relogio.agora });
  window.matchMedia = (q) => ({ matches: !movimento && q.includes("reduce"), addEventListener() {}, removeEventListener() {} });
  window.scrollTo = () => {};

  const nada = () => {};
  const metodos = (nomes) => Object.fromEntries(nomes.split(" ").map((n) => [n, nada]));
  const caneta = metodos("setTransform clearRect save restore translate rotate scale fillRect strokeRect beginPath closePath moveTo lineTo arc rect fill stroke drawImage fillText");
  window.HTMLCanvasElement.prototype.getContext = () => caneta;

  const param = () => ({ value: 0, ...metodos("setValueAtTime exponentialRampToValueAtTime linearRampToValueAtTime setTargetAtTime") });
  const no = () => ({ ...metodos("start stop disconnect"), connect: (x) => x, frequency: param(), gain: param() });
  window.AudioContext = class {
    state = "running"; sampleRate = 8000; destination = no();
    get currentTime() { return relogio.agora() / 1000; }
    resume() {}
    createOscillator() { return no(); }
    createGain() { return no(); }
    createBufferSource() { return no(); }
    createBiquadFilter() { return no(); }
    createBuffer(_, n) { const d = new Float32Array(n); return { getChannelData: () => d }; }
  };

  if (app) window.CaderninhoVoz = { falar: (t) => falas.push(t), parar: nada };
  else window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  if (!app) window.speechSynthesis = {
    getVoices: () => [{ lang: "pt-BR", name: "Voz de teste" }],
    speak: (u) => falas.push(u.text), cancel: nada, addEventListener: nada,
  };

  window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  window.HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
}

/* Abre o site. hash = tela em que ele começa; memoria = o que já estava salvo (sem o prefixo "forca:");
   movimento: false = aparelho que pede menos animação; app: true = dentro do app Android, que tem voz própria. */
export function abrir({ hash = "", memoria = {}, movimento = true, app = false } = {}) {
  const erros = [], falas = [], relogio = criarRelogio();
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (e) => erros.push(e.detail || e.cause || e));
  virtualConsole.on("error", (...m) => erros.push(new Error(m.join(" "))));
  const dom = new JSDOM(pagina(), {
    url: "https://caderninho.test/" + (hash && "#" + hash),
    runScripts: "dangerously",
    virtualConsole,
    beforeParse: (window) => completar(window, relogio, falas, { memoria, movimento, app }),
  });
  const { window } = dom, { document } = window;

  const semErros = () => { if (erros.length) throw erros[0]; };
  semErros();
  assert.ok(window.__teste, "O index.html não terminou de carregar.");

  const c = {
    window, document, ...window.__teste, falas, semErros,
    $: (seletor) => document.querySelector(seletor),
    $$: (seletor) => [...document.querySelectorAll(seletor)],
    fechar: () => window.close(),
    guardado: (k) => JSON.parse(window.localStorage.getItem("forca:" + k)),

    visivel: (el) => !!el && el.isConnected && !el.closest("[hidden]"),

    // toca como a criança: o botão precisa existir, estar à vista e estar ligado
    tocar(alvo) {
      const el = typeof alvo === "string" ? c.$(alvo) : alvo;
      assert.ok(el, `Não achei ${alvo} na tela.`);
      assert.ok(c.visivel(el), `${nomeDe(el)} está escondido.`);
      assert.ok(!el.disabled, `${nomeDe(el)} está desligado.`);
      c.ponteiro("pointerdown", el);
      c.ponteiro("pointerup", el);
      el.focus();
      el.click();
      semErros();
    },

    ponteiro(tipo, el) {
      document.elementFromPoint = () => el; // sem tela não há posição: o dedo está sempre em cima de el
      el.dispatchEvent(new window.PointerEvent(tipo, { bubbles: true, cancelable: true, pointerId: 1, button: 0 }));
      semErros();
    },

    arrastar(de, ate) {
      c.ponteiro("pointerdown", de);
      c.ponteiro("pointermove", ate);
      c.ponteiro("pointerup", ate);
    },

    // tecla do teclado de verdade; Enter e Espaço também apertam o botão em foco, como no navegador
    teclar(key) {
      const em = document.activeElement || document.body;
      const livre = em.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      if (livre && (key === "Enter" || key === " ") && em.tagName === "BUTTON" && !em.disabled) em.click();
      semErros();
    },

    esperar(ms) { relogio.andar(ms); semErros(); },
  };
  return c;
}

const nomeDe = (el) => `O botão "${(el.getAttribute("aria-label") || el.textContent).trim().replace(/\s+/g, " ") || el.id || el.className}"`;

// o texto que a criança lê num botão, sem o número da tecla nem os enfeites
export function texto(el) {
  const copia = el.cloneNode(true);
  copia.querySelectorAll('.num, [aria-hidden="true"]').forEach((x) => x.remove());
  return copia.textContent.trim();
}
export const semAcento = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
export const palavraDe = (item) => item[0].replace(/·/g, "");

/* Abre um jogo num nível. Além do que abrir() oferece, traz o que os jogadores (jogadores.js) usam. */
export function abrirJogo(id, nivel = "facil", opcoes = {}) {
  const { memoria, ...resto } = opcoes;
  const c = abrir({ hash: id, memoria: { levels: { [id]: nivel }, ...memoria }, ...resto });
  // na primeira rodada, o que saiu mais o que ficou no saco é a lista inteira do nível
  const lista = [...new Set([...(c.S.bags[`${id}:${nivel}`] || []), c.S.last[id]].filter(Boolean))];
  return Object.assign(c, {
    id, nivel, lista, modo: "toque",
    sorteado: () => c.S.last[id],                       // o que o jogo sorteou com drawWord/drawFrom
    estrelas: () => c.S.stars[id] || 0,
    acabou: () => c.visivel(c.$("#result")),
    ganhou: () => c.acabou() && c.$("#result-card").classList.contains("win"),
    // joga do jeito pedido: toca no botão ou aperta a tecla
    usar: (alvo, tecla) => (c.modo === "teclado" ? c.teclar(tecla) : c.tocar(alvo)),
    // respostas de múltipla escolha: toca na opção ou aperta o número dela
    opcoes: (seletor = "#options .opt") => c.$$(seletor),
    escolher(el, seletor) {
      const i = c.opcoes(seletor).indexOf(el);
      assert.ok(i >= 0, "Não achei a resposta certa entre as opções.");
      c.usar(el, String(i + 1));
    },
  });
}
