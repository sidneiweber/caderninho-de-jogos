/* O que fica em volta dos jogos: menu, voltar, estrelas, álbum, progresso da Aventura, cores e uso sem internet. */
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { abrir, abrirJogo, ler, palavraDe, NIVEIS, RAIZ } from "./caderninho.js";
import { JOGADORES, respostaDoSudoku } from "./jogadores.js";
import { IDS } from "./todo-jogo.js";

const ganhar = (c) => { JOGADORES[c.id].vencer(c); assert.ok(c.ganhou()); };
// o histórico do jsdom anda no tempo de verdade
const ate = async (ok, msg) => { for (let n = 0; n < 100 && !ok(); n++) await new Promise((r) => setTimeout(r, 10)); assert.ok(ok(), msg); };

describe("Menu", () => {
  test("todo jogo tem nome, descrição, desenho e um assunto que existe", () => {
    const c = abrir();
    for (const [id, g] of Object.entries(c.GAMES)) {
      for (const k of ["name", "desc", "art", "color"]) assert.ok(g[k], `${id} está sem ${k}.`);
      assert.ok(c.TEMAS[g.tema], `${id} tem um tema que não existe: ${g.tema}.`);
      for (const k of ["mount", "next", "key", "over"]) assert.equal(typeof g.impl[k], "function", `${id} não devolve ${k}().`);
    }
  });

  test("os cartões levam a todos os jogos e às telas extras dos assuntos", () => {
    const c = abrir(), achados = [];
    for (const tema of c.$$("#screen .cards [data-go]").map((b) => b.dataset.go)) {
      c.tocar(`#card-${tema}`);
      if (c.GAMES[tema]) achados.push(tema); else achados.push(...c.$$("#screen [data-go]").map((b) => b.dataset.go));
      c.teclar("Escape");
      c.window.location.hash = "";
      assert.equal(c.S.current, null);
    }
    const extras = Object.keys(c.EXTRAS).filter((id) => c.EXTRAS[id].tema);
    assert.deepEqual(achados.sort(), [...IDS, ...extras].sort());
  });

  test("Voltar e Esc sobem uma tela por vez", async () => {
    const c = abrir();
    c.tocar("#card-portugues");
    c.tocar("#card-forca");
    c.tocar("#back");
    assert.equal(c.S.current, "portugues");
    await ate(() => c.window.location.hash === "#portugues", "O endereço não voltou junto.");
    c.teclar("Escape");
    assert.equal(c.S.current, null);
    await ate(() => c.window.location.hash === "", "O endereço não voltou junto.");
    c.semErros();
  });

  test("quem entra pelo endereço do jogo também consegue voltar", () => {
    const c = abrir({ hash: "forca" });
    c.tocar("#back");
    assert.equal(c.S.current, "portugues");
    c.tocar("#back");
    assert.equal(c.S.current, null);
  });

  test("endereço que não existe abre o menu", () => assert.equal(abrir({ hash: "nao-existe" }).S.current, null));

  test("música e som ligam, desligam e ficam salvos", () => {
    const c = abrir();
    for (const id of ["music", "sound"]) {
      c.tocar("#" + id); assert.equal(c.guardado(id), false);
      c.tocar("#" + id); assert.equal(c.guardado(id), true);
    }
    c.esperar(3000); // deixa a música tocar um pouco
  });
});

describe("Estrelas e álbum", () => {
  test("zerar os acertos pergunta antes e não mexe no álbum", () => {
    const c = abrirJogo("forca", "facil", { memoria: { stars: { forca: 4, contas: 2 }, album: { won: 6, seen: 2 } } });
    c.tocar("#stars");
    c.tocar("#ask-no");
    assert.equal(c.estrelas(), 4);
    c.tocar("#stars");
    c.tocar("#ask-yes");
    assert.deepEqual(c.guardado("stars"), { contas: 2 });
    assert.equal(c.guardado("album").won, 6);
  });

  test("zerar pelo menu apaga os acertos de todos os jogos", () => {
    const c = abrir({ memoria: { stars: { forca: 4, contas: 2 } } });
    c.tocar("#stars");
    c.tocar("#ask-yes");
    assert.deepEqual(c.guardado("stars"), {});
  });

  test("as estrelas abrem figurinhas, com aviso na vitória", () => {
    const c = abrirJogo("contas");
    const avisos = [];
    for (let n = 1; n <= c.PAGES[0].cost; n++) { ganhar(c); avisos.push(c.visivel(c.$("#result-sticker"))); c.tocar("#next-btn"); }
    assert.deepEqual(avisos, [false, false, true]);
    const album = abrir({ hash: "album", memoria: { album: c.guardado("album") } });
    assert.equal(album.$$(".sticker[data-s]").length, 1);
    album.tocar(".sticker[data-s]");
  });

  test("o álbum completo abre sem erro", () => {
    const c = abrir({ hash: "album", memoria: { album: { won: 99999, seen: 0 } } });
    assert.equal(c.$$(".sticker.locked").length, 0);
    assert.equal(c.$$(".sticker").length, c.PAGES.reduce((n, p) => n + p.pics.split("|").length, 0));
  });
});

describe("Aventura das Palavras", () => {
  for (const nivel of NIVEIS) {
    test(`${nivel}: salva o progresso e dá para vencer o último chefão`, () => {
      const c = abrirJogo("rpg", nivel);
      let batalhas = 0;
      for (; batalhas < 100; batalhas++) {
        const antes = c.guardado("rpg")?.[nivel] || 0;
        ganhar(c);
        c.tocar("#next-btn");
        if ((c.guardado("rpg")[nivel]) === antes) break; // repetiu uma batalha já vencida: a trilha acabou
      }
      const mundos = c.$$("[data-world]");
      assert.ok(mundos.length >= 3);
      assert.ok(mundos.every((b) => !b.disabled), "Sobrou mundo trancado no fim da trilha.");
      assert.equal(c.$$("[data-stage]:disabled").length, 0);
      // continua igual ao abrir de novo
      const outra = abrirJogo("rpg", nivel, { memoria: { rpg: c.guardado("rpg") } });
      assert.equal(outra.$$("[data-world]:disabled").length, 0);
    });
  }

  test("perder a batalha não abre a próxima", () => {
    const c = abrirJogo("rpg");
    JOGADORES.rpg.perder(c);
    assert.ok(c.acabou() && !c.ganhou());
    c.tocar("#next-btn");
    assert.equal(c.$$("[data-stage]:not(:disabled)").length, 1);
  });

  test("funciona com menos animação", () => {
    const c = abrirJogo("rpg", "facil", { movimento: false });
    ganhar(c);
  });
});

describe("Lógica", () => {
  test("o bichinho avisa quando bate, e a seta marcada pode ser trocada", () => {
    const c = abrirJogo("casinha");
    for (let n = 0; n < 4; n++) c.tocar('[data-dir="ArrowUp"]'); // quatro para cima sempre batem ou saem do gramado
    c.tocar("#run");
    c.esperar(10000);
    if (c.acabou()) return;
    assert.match(c.$("#msg").textContent, /Troque a seta marcada/);
    assert.equal(c.$$(".step.sel").length, 1);
    c.tocar('[data-dir="ArrowDown"]');
    assert.equal(c.$$(".step").length, 4);
    assert.equal(c.$$('[aria-label$="para baixo"].step').length, 1);
  });

  test("sair do jogo com o bichinho andando ou o trem na tela não quebra nada", () => {
    for (const id of ["casinha", "vagoes"]) {
      const c = abrirJogo(id);
      if (id === "casinha") { c.tocar('[data-dir="ArrowUp"]'); c.tocar("#run"); }
      c.tocar("#back");
      c.esperar(20000);
      assert.equal(c.S.current, "logica");
    }
  });

  test("o sudoku não aceita figura repetida e diz por quê", () => {
    const c = abrirJogo("sudoku");
    const casas = c.$$("#board button"), linha = (i) => casas.slice(i - (i % 4), i - (i % 4) + 4);
    const vazia = casas.findIndex((b, i) => !b.textContent && linha(i).some((x) => x.textContent));
    const vizinha = linha(vazia).find((b) => b.textContent).textContent;
    c.tocar(casas[vazia]);
    c.tocar(c.$$("#tiles .tile").find((b) => b.textContent.endsWith(vizinha)));
    assert.equal(casas[vazia].textContent, "");
    assert.match(c.$("#msg").textContent, /^Já tem .+ nesta linha\.$/);
  });

  test("a dica do sudoku e a do espelho levam até o fim", () => {
    const s = abrirJogo("sudoku", "dificil");
    const resposta = respostaDoSudoku(s);
    for (let n = 0; n < 40 && !s.acabou(); n++) {
      s.tocar("#hint-btn");
      const marcada = s.$(".sq.sel");
      assert.equal(marcada.textContent, "", "A dica devia marcar uma casa vazia.");
      s.tocar(s.$$("#tiles .tile")[resposta[marcada.dataset.i]]);
    }
    assert.ok(s.ganhou());
    const e = abrirJogo("espelho");
    for (let n = 0; n < 40 && !e.acabou(); n++) { e.tocar("#hint-btn"); e.tocar(".px.glow"); }
    assert.ok(e.ganhou());
  });
});

describe("Música", () => {
  const cur = (c) => Number(c.$("#notes .cur").dataset.k);
  const acesa = (c) => c.$$("#piano .pkey").findIndex((b) => b.classList.contains("glow"));

  test("todas as músicas têm notas que existem no teclado, e as 8 são tocadas em sequência", () => {
    const c = abrirJogo("teclado"), nomes = new Set();
    for (let n = 0; n < 8; n++) {
      nomes.add(c.guardado("teclado").song);
      assert.ok(cur(c) >= 0);
      ganhar(c);
      c.tocar("#next-btn");
    }
    assert.equal(nomes.size, 8);
    assert.equal(c.guardado("teclado").done.facil.length, 8);
    c.tocar("#songs-btn");
    assert.equal(c.$$('#songs [aria-label="já tocada"]').length, 8);
  });

  test("a tecla certa fica acesa no Fácil e só depois de errar nos outros níveis", () => {
    for (const [nivel, erros] of [["facil", 0], ["medio", 2], ["dificil", 3]]) {
      const c = abrirJogo("teclado", nivel);
      for (let n = 0; n < erros; n++) { assert.equal(acesa(c), -1); c.tocar(c.$$("#piano .pkey")[(cur(c) + 1) % 8]); }
      assert.equal(acesa(c), cur(c), nivel);
      assert.ok(!c.acabou());
    }
  });

  test("um toque vale uma nota só, mesmo com o clique que vem depois dele", () => {
    const c = abrirJogo("teclado"); // as duas primeiras notas são iguais
    c.tocar(c.$$("#piano .pkey")[cur(c)]);
    assert.equal(c.$$("#notes .ok").length, 1);
    c.$$("#piano .pkey")[cur(c)].focus();
    c.teclar("Enter"); // tecla em foco, pelo teclado
    assert.equal(c.$$("#notes .ok").length, 2);
  });

  test("ouvir toca a música e devolve a vez no mesmo lugar", () => {
    const c = abrirJogo("teclado", "medio");
    c.tocar(c.$$("#piano .pkey")[cur(c)]);
    for (const b of ["#listen", "#listen-all"]) {
      c.tocar(b);
      c.esperar(500);
      assert.match(c.$(b).textContent, /Parar/);
      c.esperar(60000);
      assert.equal(c.$$("#notes .ok").length, 1);
      assert.match(c.$("#msg").textContent, /sua vez/);
    }
    c.tocar("#listen-all");
    c.tocar("#back");
    c.esperar(60000);
    assert.equal(c.S.current, "musica");
  });

  test("trocar de nível continua na mesma música", () => {
    const c = abrirJogo("teclado");
    c.tocar("#songs-btn");
    c.tocar('#songs [data-song="4"]');
    c.tocar("#lvl-dificil");
    assert.match(c.$("#part").textContent, /Ciranda/);
  });

  test("tocar livre aguenta tudo, não dá estrela e volta para o assunto", () => {
    const c = abrir({ hash: "tocar" });
    for (const b of [...c.$$("#piano .pkey"), ...c.$$("#voices button")]) c.tocar(b);
    for (const k of [..."asdf 18ç", "Enter", "Shift", "Tab"]) c.teclar(k);
    const [a, b] = c.$$("#piano .pkey");
    c.ponteiro("pointerdown", a);
    c.ponteiro("pointermove", b); // escorregar o dedo
    assert.ok(b.classList.contains("on"));
    c.esperar(1000);
    assert.equal(c.$$(".pkey.on").length, 0);
    assert.equal(c.guardado("stars"), null);
    c.tocar("#sound");
    assert.ok(c.visivel(c.$("#mute-note")));
    c.teclar("Escape");
    assert.equal(c.S.current, "musica");
  });
});

describe("Palavras", () => {
  const { BANK } = abrir();
  for (const nivel of NIVEIS) {
    test(`${nivel}: o banco está no formato certo`, () => {
      const vistas = new Set();
      for (const e of BANK[nivel]) {
        const [silabas, dica, figura] = e, p = palavraDe(e);
        assert.match(silabas, /^[A-ZÇÁÀÂÃÉÊÍÓÔÕÚ]+([·-][A-ZÇÁÀÂÃÉÊÍÓÔÕÚ]+)*$/, `Escrita estranha: ${silabas}`);
        for (const s of silabas.split(/[·-]/)) assert.match(s, /[AEIOUÁÀÂÃÉÊÍÓÔÕÚ]/, `Sílaba sem vogal em ${silabas}`);
        assert.ok(dica && figura, `${p} está sem dica ou sem figura.`);
        assert.ok(!vistas.has(p), `${p} aparece duas vezes.`);
        vistas.add(p);
      }
    });

    test(`${nivel}: listas próprias dos jogos seguem as regras`, () => {
      for (const [frase] of abrirJogo("frase", nivel).lista) {
        assert.ok(frase.split(" ").length <= 9, `Frase com mais de 9 palavras: ${frase}`);
        assert.match(frase, /^\p{Lu}.*\.$/u, `A frase precisa de maiúscula no começo e ponto no fim: ${frase}`);
      }
      const rimas = abrirJogo("rima", nivel).lista;
      for (const { w, end } of rimas) {
        assert.ok(w.endsWith(end), `${w} não termina com ${end}.`);
        assert.ok(rimas.some((x) => x.end === end && x.w !== w), `${w} não tem par para rimar.`);
      }
      for (const { f, q, o, d } of abrirJogo("leia", nivel).lista) {
        assert.ok(f[d], `A dica (d) aponta para uma frase que não existe: ${q}`);
        assert.equal(new Set(o).size, o.length, `Resposta repetida: ${q}`);
      }
      for (const [nome, desenho] of abrirJogo("espelho", nivel).lista) {
        const linhas = desenho.split(" ");
        assert.equal(new Set(linhas.map((l) => l.length)).size, 1, `${nome} tem linhas de tamanhos diferentes.`);
        assert.match(desenho, /^[rybgpm. ]+$/, `${nome} tem uma cor que não existe.`);
      }
      for (const [certa, erradas, , regra] of abrirJogo("certo", nivel).lista) {
        const todas = [certa, ...erradas.split(" ")];
        assert.equal(new Set(todas).size, todas.length, `Opção repetida: ${todas}`);
        assert.ok(regra, `${certa} está sem a regra.`);
        const banco = Object.values(BANK).flat().map(palavraDe);
        for (const x of todas.slice(1)) assert.ok(!banco.includes(x), `${x} é uma palavra de verdade.`);
      }
    });
  }
});

describe("Cores e estilo", () => {
  const css = ler("index.html").match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, "");

  test("toda cor de jogo e de assunto existe nos 3 blocos (claro, escuro automático e escuro escolhido)", () => {
    const blocos = [":root", ':root:not([data-theme="light"])', ':root[data-theme="dark"]'].map((s) => {
      const at = css.indexOf(s + " {");
      assert.ok(at >= 0, `Não achei o bloco ${s}.`);
      return css.slice(at, css.indexOf("}", at));
    });
    const c = abrir();
    for (const { name, color } of [...Object.values(c.GAMES), ...Object.values(c.TEMAS), ...Object.values(c.EXTRAS), ...c.PAGES]) {
      for (const cor of [color, color + "-ink"]) blocos.forEach((b, i) => assert.ok(b.includes(cor + ":"), `${name}: falta ${cor} no bloco ${i + 1}.`));
    }
  });

  test("a regra do hidden continua no fim do CSS", () => assert.match(css, /\[hidden\] \{ display: none !important; \}\s*$/));
});

describe("Instalado e sem internet", () => {
  const sw = ler("sw.js");
  const FILES = vm.runInNewContext(sw.match(/const FILES = (\[[\s\S]*?\]);/)[1]);
  const existe = (f) => fs.existsSync(path.join(RAIZ, f));

  test("sw.js não tem erro de escrita e só guarda arquivos que existem", () => {
    new vm.Script(sw);
    assert.deepEqual([...FILES].filter((f) => f !== "./" && !existe(f)), []);
  });

  test("todo arquivo usado pela página existe e é guardado pelo sw.js", () => {
    const usados = [...ler("index.html").matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)="([^":$]+)"/g)].map((m) => m[1]);
    assert.ok(usados.includes("rpg.js"));
    const icones = JSON.parse(ler("manifest.webmanifest")).icons.map((i) => i.src.replace(/^\.?\//, ""));
    for (const f of [...usados, ...icones]) {
      assert.ok(existe(f), `${f} não existe.`);
      assert.ok(FILES.includes(f), `${f} não está em FILES, no sw.js: sem internet ele vai faltar.`);
    }
  });
});

describe("App Android", () => {
  test("dentro do app, quem fala é o app", () => {
    const c = abrir({ hash: "ditado", app: true });
    c.esperar(1000);
    assert.equal(c.falas.length, 1);
    assert.ok(!c.visivel(c.$("#voice-note")));
  });
});
