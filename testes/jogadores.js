/* Um jogador para cada jogo: ele olha a tela e joga uma rodada inteira.

   PARA INCLUIR UM JOGO NOVO, acrescente aqui uma entrada com o mesmo id usado em GAMES:

     meujogo: {
       vencer(c) { ... },    // joga até ganhar
       perder(c) { ... },    // joga até perder (tire se não dá para perder nesse jogo)
       semDerrota: ["facil"], // só se em algum nível não dá para perder
       modos: ["toque"],     // só se não for o normal: ["toque", "teclado"]
       rodadas: 12,          // só se o jogo não sorteia com drawWord/drawFrom; senão ele joga a lista toda
     },

   O resto (abrir, trocar de nível, ganhar estrela, próxima rodada, mexer em tudo) já é testado sozinho.
   O "c" vem de abrirJogo(), em caderninho.js. Os mais usados:
     c.sorteado()           o item sorteado nesta rodada
     c.usar(botão, tecla)   toca no botão ou aperta a tecla, conforme o modo
     c.escolher(botão)      o mesmo, para opções numeradas
     c.$(css), c.$$(css)    procuram na tela;  texto(botão) lê o que está escrito nele
     c.esperar(ms)          deixa o tempo passar
   Em "perder", devolva false se esta rodada não tem como ser perdida: o teste ganha e tenta na próxima. */
import assert from "node:assert/strict";
import { semAcento, palavraDe, texto } from "./caderninho.js";

const LETRAS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const ehLetra = (ch) => /^[A-Z]$/.test(semAcento(ch));

// múltipla escolha: certa(c) diz qual é a resposta; lerOpcao diz o que cada opção vale (o normal é o texto dela)
const multiplaEscolha = (certa, lerOpcao = texto) => ({
  vencer(c) {
    const quer = String(certa(c)), iguais = c.opcoes().filter((b) => lerOpcao(b) === quer);
    assert.equal(iguais.length, 1, `Esperava uma opção "${quer}" e achei ${iguais.length}, entre: ${c.opcoes().map(lerOpcao).join(", ")}`);
    c.escolher(iguais[0]);
  },
  perder(c) {
    const quer = String(certa(c));
    while (!c.acabou()) {
      const b = c.opcoes().find((x) => lerOpcao(x) !== quer && !x.disabled);
      assert.ok(b, "Acabaram as opções erradas e a rodada não terminou.");
      c.escolher(b);
    }
  },
});

const faltando = (c, seletor, classe) => {
  const i = c.$$(seletor).findIndex((x) => x.classList.contains(classe));
  assert.ok(i >= 0, "Nenhum espaço vazio na palavra.");
  return i;
};
const centavos = (t) => Number(t.replace(/\D/g, ""));

// peças que precisam ser tocadas na ordem certa; tecla(peça, i) diz qual tecla vale por ela
const montar = (c, ordem, tecla, igual = (a, b) => a === b) => {
  for (const quer of ordem) {
    const b = c.$$("#tiles .tile").find((x) => !x.disabled && igual(texto(x), quer));
    assert.ok(b, `Não achei a peça "${quer}".`);
    c.usar(b, tecla(b, quer));
  }
};
const numero = (b) => String(Number(b.dataset.i) + 1);

export const JOGADORES = {
  forca: {
    vencer(c) {
      for (const L of new Set([...palavraDe(c.sorteado())].filter(ehLetra).map(semAcento))) c.usar(`.key[data-key="${L}"]`, L.toLowerCase());
    },
    perder(c) {
      const tem = semAcento(palavraDe(c.sorteado()));
      for (const L of LETRAS.filter((x) => !tem.includes(x)).slice(0, 6)) c.usar(`.key[data-key="${L}"]`, L.toLowerCase());
    },
  },

  monte: {
    // aqui E e Ê valem um pelo outro
    vencer: (c) => montar(c, [...palavraDe(c.sorteado())].filter(ehLetra), (b, L) => semAcento(L).toLowerCase(), (a, b) => semAcento(a) === semAcento(b)),
  },

  silaba: multiplaEscolha((c) => c.sorteado()[0].split("·")[faltando(c, "#syls .syl", "missing")]),

  ditado: {
    vencer(c) {
      for (const L of [...palavraDe(c.sorteado())].filter(ehLetra)) c.usar(`.key[data-key="${L}"]`, L.toLowerCase());
      c.usar('.key[data-key="Enter"]', "Enter");
      assert.equal(c.$("#result-title").textContent, "Perfeito!");
    },
    perder(c) {
      for (const L of [...palavraDe(c.sorteado())].filter(ehLetra)) { const x = semAcento(L) === "X" ? "Z" : "X"; c.usar(`.key[data-key="${x}"]`, x); }
      c.usar('.key[data-key="Enter"]', "Enter");
    },
  },

  contas: {
    rodadas: 25,
    vencer: (c) => digitarConta(c, (certo) => certo),
    perder(c) { for (let n = 1; n <= 2; n++) digitarConta(c, (certo) => certo + n); },
  },

  cruzadas: {
    rodadas: 10,
    vencer(c) {
      const resposta = (dica, letras) => {
        const achadas = c.BANK[c.nivel].filter((e) => e[1] === dica && palavraDe(e).length === letras);
        assert.equal(achadas.length, 1, `A dica "${dica}" precisa levar a uma palavra só.`);
        return semAcento(palavraDe(achadas[0]));
      };
      for (let n = c.$$(".cw-clue").length; n > 0 && !c.acabou(); n--) {
        // no toque a criança escolhe a dica; no teclado o jogo já pula para a próxima palavra
        if (c.modo === "toque") c.tocar(c.$$(".cw-clue").find((b) => !b.classList.contains("done")));
        const [, dica, letras] = c.$("#cw-current .txt").textContent.match(/^(.*) \((\d+) letras\)$/);
        for (const L of resposta(dica, Number(letras))) if (!c.acabou()) c.usar(`.key[data-key="${L}"]`, L.toLowerCase());
      }
    },
  },

  memoria: {
    rodadas: 8,
    modos: ["toque"],
    vencer(c) {
      const cartas = c.$$(".mem-card");
      // figura e palavra da mesma carta viram o mesmo item do banco
      const par = (b) => {
        const t = b.querySelector(".mem-front").textContent;
        return b.querySelector(".wd") ? c.BANK[c.nivel].find((e) => palavraDe(e) === t)[2] : t;
      };
      const diferente = cartas.find((b) => par(b) !== par(cartas[0]));
      c.tocar(cartas[0]); c.tocar(diferente);
      c.esperar(1200);
      assert.equal(c.$$(".mem-card.up").length, 0, "As cartas diferentes deviam ter virado de volta.");
      while (!c.acabou()) {
        const a = cartas.find((b) => !b.disabled), b = cartas.find((x) => x !== a && !x.disabled && par(x) === par(a));
        assert.ok(a && b, "Sobrou uma carta sem par.");
        c.tocar(a); c.tocar(b);
      }
    },
  },

  caca: {
    rodadas: 10,
    modos: ["toque", "dois toques"],
    vencer(c) {
      const casa = (r, k) => c.$(`.ws-cell[data-r="${r}"][data-c="${k}"]`);
      const lado = Math.sqrt(c.$$(".ws-cell").length);
      const achar = (w) => {
        for (let r = 0; r < lado; r++) for (let k = 0; k < lado; k++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [-1, 1]]) {
          if ([...w].every((L, i) => casa(r + dr * i, k + dc * i)?.textContent === L)) return [casa(r, k), casa(r + dr * (w.length - 1), k + dc * (w.length - 1))];
        }
        assert.fail(`A palavra ${w} não está na grade.`);
      };
      const palavras = c.$$("#ws-list .t").map((t) => {
        if (t.classList.contains("word")) return semAcento(t.textContent);
        const [, dica, letras] = t.textContent.match(/^(.*) \((\d+) letras\)$/);
        return semAcento(palavraDe(c.BANK[c.nivel].find((e) => e[1] === dica && palavraDe(e).length === Number(letras))));
      });
      for (const w of palavras) {
        const [a, b] = achar(w);
        if (c.modo === "dois toques") { c.tocar(a); c.tocar(b); } else c.arrastar(a, b);
      }
    },
  },

  letra: (() => {
    const certa = (c) => [...palavraDe(c.sorteado())][faltando(c, "#word .slot", "cur")];
    const tecla = (c, b) => c.usar(b, texto(b).toLowerCase()); // neste jogo a tecla é a própria letra
    return {
      vencer: (c) => { const L = certa(c); tecla(c, c.opcoes().find((b) => texto(b) === L)); },
      perder(c) { const L = certa(c); for (const b of c.opcoes().filter((x) => texto(x) !== L).slice(0, 2)) tecla(c, c.opcoes().find((x) => texto(x) === texto(b))); },
    };
  })(),

  frase: { vencer: (c) => montar(c, c.sorteado()[0].split(" "), numero) },

  rima: multiplaEscolha((c) => {
    const alvo = c.sorteado(), lista = c.lista;
    const rimam = c.opcoes().map(texto).filter((w) => lista.find((x) => x.w === w).end === alvo.end);
    assert.equal(rimam.length, 1, `Só uma opção pode rimar com ${alvo.w}, e achei: ${rimam.join(", ") || "nenhuma"}.`);
    return rimam[0];
  }),

  mercado: {
    vencer(c) {
      let falta = centavos(c.$("#price").textContent);
      const carteira = () => c.$$("#wallet .money");
      const valores = carteira().map((b) => Number(b.className.match(/\bm(\d+)\b/)[1]));
      for (let i = valores.length - 1; i >= 0; i--) {
        for (let n = 0; n < 20 && falta >= valores[i]; n++) { c.usar(carteira()[i], String(i + 1)); falta -= valores[i]; }
      }
      assert.equal(falta, 0, "Não dá para pagar o preço certinho com o dinheiro da carteira.");
      c.usar("#pay", "Enter");
    },
  },

  leia: multiplaEscolha((c) => c.sorteado().o[0].replace(/^\S+ /, "")),

  hora: {
    rodadas: 30,
    vencer(c) {
      const minutos = (t) => { const [h, m] = t.split(":").map(Number); return (h % 12) * 60 + m; };
      if (c.visivel(c.$("#options"))) {
        const t = ponteiros(c);
        return c.escolher(c.opcoes().find((b) => minutos(texto(b)) === t));
      }
      const quer = minutos(c.$("#ask-time .time").textContent);
      for (let n = 0; n < 12 && ponteiros(c) % 60 !== quer % 60; n++) c.usar('[data-min="1"]', "ArrowRight");
      for (let n = 0; n < 12 && ponteiros(c) !== quer; n++) c.usar('[data-add="60"]', "ArrowUp");
      c.usar("#done", "Enter");
    },
    perder(c) {
      if (!c.visivel(c.$("#options"))) return false; // acertar os ponteiros não tem como perder
      const [h, m] = [Math.floor(ponteiros(c) / 60) || 12, ponteiros(c) % 60];
      multiplaEscolha(() => `${h}:${String(m).padStart(2, "0")}`).perder(c);
    },
  },

  certo: multiplaEscolha((c) => c.sorteado()[0]),

  trem: {
    rodadas: 15,
    vencer(c) {
      const ordem = c.$$("#tiles .tile").map(texto).sort((a, b) => (semAcento(a) < semAcento(b) ? -1 : 1));
      montar(c, ordem, numero);
    },
  },

  palmas: {
    vencer: (c) => baterPalmas(c, c.sorteado()[0].split(/[·-]/).length),
    perder(c) { const n = c.sorteado()[0].split(/[·-]/).length; baterPalmas(c, n + 1); baterPalmas(c, n + 1); },
  },

  numero: {
    rodadas: 25,
    vencer(c) {
      const alvo = c.$("#target").textContent.trim(), n = Number(alvo) || porExtenso(alvo);
      const casas = c.nivel === "facil" ? [[1, "u", n]] : [[100, "c", Math.floor(n / 100)], [10, "d", Math.floor(n / 10) % 10], [1, "u", n % 10]];
      for (const [valor, tecla, vezes] of casas) for (let i = 0; i < vezes; i++) c.usar(`[data-add="${valor}"]`, tecla);
      c.usar("#done", "Enter");
    },
  },

  maior: {
    rodadas: 25,
    semDerrota: ["facil"], // são só duas opções: depois de um erro, sobra a certa
    ...multiplaEscolha((c) => {
      if (c.nivel === "dificil") {
        const [a, b] = [...c.$("#show .compare").children].filter((x) => !x.classList.contains("answer")).map((x) => somar(x.textContent));
        return a > b ? "é maior que" : a < b ? "é menor que" : "é igual a";
      }
      const numeros = c.opcoes().map((b) => Number(lerNumero(b)));
      return /mais|maior/.test(c.$("#ask-math").textContent) ? Math.max(...numeros) : Math.min(...numeros);
    }, (b) => (b.querySelector("small") ? b.getAttribute("aria-label") : lerNumero(b))),
  },

  falta: {
    rodadas: 25,
    ...multiplaEscolha((c) => {
      const fila = c.$$("#show .seq span").map((x) => x.textContent), vazio = fila.indexOf("?");
      const [i, j] = [0, 1, 2].filter((k) => k !== vazio);
      const passo = (fila[j] - fila[i]) / (j - i);
      return Number(fila[i]) + passo * (vazio - i);
    }),
  },

  formas: {
    rodadas: 30,
    ...multiplaEscolha((c) => {
      const pergunta = c.$("#ask-math").textContent, desenho = c.$("#show").getAttribute("aria-label") || "";
      if (pergunta.startsWith("Toque no")) return pergunta.match(/^Toque no (.*)\.$/)[1];
      if (pergunta.startsWith("Quantos lados")) return { triângulo: 3, pentágono: 5, hexágono: 6 }[desenho.replace("Desenho: ", "")] || 4;
      const coisa = pergunta.match(/^(.*) se parece com qual forma/);
      const forma = coisa ? Object.keys(COISAS).find((f) => COISAS[f].test(coisa[1])) : formaDe(desenho);
      assert.ok(forma, `Forma ou objeto novo? Inclua em FORMAS ou COISAS: ${pergunta} ${desenho}`);
      return forma;
    }, (b) => (b.hasAttribute("aria-label") ? formaDe(b.getAttribute("aria-label")) : texto(b))),
  },

  vezes: {
    rodadas: 25,
    ...multiplaEscolha((c) => c.$("#ask-math").textContent.match(/\d+/g).reduce((a, b) => a * b, 1)),
  },

  // uma rodada é uma batalha; 12 seguidas passam pelos três mundos
  rpg: {
    rodadas: 12,
    vencer(c) {
      entrarNaBatalha(c);
      for (let n = 0; n < 20 && !c.acabou(); n++) { responderMonstro(c, true); c.esperar(1200); }
    },
    perder(c) {
      entrarNaBatalha(c);
      for (let n = 0; n < 40 && !c.acabou(); n++) { responderMonstro(c, false); c.esperar(1200); }
    },
  },
};

// "duzentos e trinta e um" → 231
function porExtenso(t) {
  const NOMES = [
    [1, "um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove"],
    [10, "dez vinte trinta quarenta cinquenta sessenta setenta oitenta noventa"],
    [100, "cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos"],
  ];
  const valor = (w) => {
    if (w === "cem") return 100;
    for (const [vezes, nomes] of NOMES) { const i = nomes.split(" ").indexOf(w); if (i >= 0) return (i + 1) * vezes; }
    return assert.fail(`Número escrito de um jeito estranho: ${t}`);
  };
  return t.toLowerCase().split(" e ").map(valor).reduce((a, b) => a + b);
}
const somar = (t) => t.split("+").reduce((a, x) => a + Number(x), 0);
const lerNumero = (b) => (b.getAttribute("aria-label") || texto(b)).replace(/\D/g, "");

// o que a descrição de cada desenho precisa dizer, e a forma dos objetos do dia a dia
const FORMAS = {
  círculo: /não tem pontas/, triângulo: /3 lados e 3 pontas/, quadrado: /4 lados do mesmo tamanho/, retângulo: /dois compridos/,
  losango: /pipa/, pentágono: /5 lados/, hexágono: /favo de mel/, cubo: /6 lados quadrados/, "bloco retangular": /caixa de sapatos/,
  esfera: /rola para/, cilindro: /em cima e outro embaixo/, cone: /uma ponta só/, pirâmide: /lados de triângulo/,
};
const COISAS = {
  cubo: /dado|cubo de gelo/, "bloco retangular": /tijolo|livro/, esfera: /bola|planeta|laranja/,
  cilindro: /lata|pilha|tambor/, cone: /casquinha|chapéu/,
};
const formaDe = (descricao) => Object.keys(FORMAS).find((f) => FORMAS[f].test(descricao));

function digitarConta(c, resposta) {
  const [a, sinal, b] = c.$$("#eq span").map((x) => x.textContent);
  const certo = sinal === "+" ? Number(a) + Number(b) : Number(a) - Number(b);
  for (const d of String(resposta(certo))) c.usar(`.key[data-key="${d}"]`, d);
  c.usar('.key[data-key="Enter"]', "Enter");
}

// lê o relógio pela descrição dos leitores de tela; devolve os minutos desde 12:00
function ponteiros(c) {
  const [, h, m] = c.$("#clock").getAttribute("aria-label").match(/pequeno \D+(\d+), ponteiro grande no (\d+)/);
  return (Number(h) % 12) * 60 + (Number(m) % 12) * 5;
}

function baterPalmas(c, n) {
  for (let i = 0; i < n; i++) c.usar("#clap", " ");
  c.usar("#done", "Enter");
}

function entrarNaBatalha(c) {
  const abertas = c.$$("[data-stage]").filter((b) => !b.disabled);
  assert.ok(abertas.length, "Nenhuma batalha aberta no mapa.");
  const b = abertas.at(-1);
  c.usar(b, String(c.$$("[data-stage]").indexOf(b) + 1));
  c.esperar(1000);
  assert.ok(c.$("#rpg-question"), "A batalha não abriu.");
}

function responderMonstro(c, certo) {
  // a voz lê a pergunta e a palavra: "Qual sílaba está faltando? gato."
  const pergunta = c.$("#rpg-question .prompt-text").textContent;
  const fala = c.falas.findLast((f) => f.startsWith(pergunta.toLowerCase()));
  const palavra = fala.slice(pergunta.length).trim().replace(/\.$/, "").toUpperCase();

  const pecas = c.$$("#rpg-question .tile");
  if (pecas.length) {
    const ordem = encaixar(palavra, pecas.map(texto), c.$$(".rpg-part").length);
    assert.ok(ordem, `As peças não montam ${palavra}.`);
    if (!certo) { // duas peças erradas custam um coração
      const ruim = pecas.findIndex((p) => semAcento(texto(p)) !== semAcento(ordem[0]));
      for (let k = 0; k < 2; k++) c.tocar(c.$$("#rpg-question .tile")[ruim]);
      return;
    }
    for (const quer of ordem) {
      const b = c.$$("#rpg-question .tile").find((x) => !x.disabled && texto(x) === quer);
      c.usar(b, semAcento(quer)[0].toLowerCase());
    }
    return;
  }

  const partes = c.$$(".rpg-part").map((x) => x.textContent), i = partes.indexOf("?");
  const resposta = i < 0 ? palavra : palavra.slice(partes.slice(0, i).join("").length, palavra.length - partes.slice(i + 1).join("").length);
  const seletor = "#rpg-question .opt";
  const escolhas = c.opcoes(seletor).filter((b) => !b.disabled && (texto(b) === resposta) === certo);
  // sem opção errada sobrando, acerta e espera a próxima pergunta
  const b = escolhas[0] || c.opcoes(seletor).find((x) => texto(x) === resposta);
  assert.ok(b, `A resposta ${resposta} (${palavra}) não está nas opções: ${c.opcoes(seletor).map(texto).join(", ")}`);
  c.escolher(b, seletor);
}

// acha em que ordem n peças formam a palavra
function encaixar(palavra, pecas, n) {
  if (!n) return palavra ? null : [];
  for (let i = 0; i < pecas.length; i++) {
    if (!palavra.startsWith(pecas[i])) continue;
    const resto = encaixar(palavra.slice(pecas[i].length), pecas.toSpliced(i, 1), n - 1);
    if (resto) return [pecas[i], ...resto];
  }
  return null;
}
