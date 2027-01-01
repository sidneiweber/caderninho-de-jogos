/* Testes que valem para todos os jogos registrados em GAMES, nos três níveis. Jogo novo entra sozinho.
   Os arquivos jogos-1 a jogos-4.test.js dividem os jogos entre si, para rodarem ao mesmo tempo. */
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { abrir, abrirJogo, NIVEIS, SEMENTE } from "./caderninho.js";
import { JOGADORES } from "./jogadores.js";

const site = abrir();
const JOGOS = Object.entries(site.GAMES).map(([id, g]) => ({ id, nome: g.name }));
site.fechar();

export const IDS = JOGOS.map((j) => j.id);

// uma rodada completa, conferindo o que todo jogo promete
function rodada(c, fim) {
  const jogador = JOGADORES[c.id], antes = c.estrelas();
  assert.ok(!c.acabou(), "A rodada já começou com o aviso de fim na tela.");
  const ok = jogador[fim](c);
  if (ok === false) return false;
  assert.ok(c.acabou(), "A rodada não terminou.");
  assert.equal(c.ganhou(), fim === "vencer", `O aviso diz "${c.$("#result-title").textContent}: ${c.$("#result-text").textContent}"`);
  assert.equal(c.estrelas(), antes + (fim === "vencer" ? 1 : 0), "Estrelas erradas no fim da rodada.");
  assert.equal(c.guardado("stars")?.[c.id] || 0, c.estrelas(), "As estrelas não foram salvas.");
  // próxima rodada, pelo botão ou pelo Enter
  if (c.modo === "teclado") c.teclar("Enter"); else c.tocar("#next-btn");
  assert.ok(!c.acabou(), "A próxima rodada não começou.");
}

// diz qual era a rodada quando algo dá errado
function comContexto(c, n, fn) {
  const item = JSON.stringify(c.sorteado()?.f || c.sorteado());
  try { return fn(); } catch (e) { e.message = `[${c.id}, ${c.nivel}, ${c.modo}, rodada ${n}${item ? ", " + item : ""}] ${e.message}`; throw e; }
}

export function testarJogos(parte, partes) {
  console.log(`Semente do sorteio: ${SEMENTE}`);
  for (const { id, nome } of JOGOS.filter((_, i) => i % partes === parte - 1)) {
    describe(nome, () => {
      test("tem um jogador em testes/jogadores.js", () => {
        assert.ok(JOGADORES[id]?.vencer, `O jogo "${id}" é novo? Ensine os testes a ganhar dele em testes/jogadores.js (o começo do arquivo explica como).`);
      });

      for (const nivel of NIVEIS) {
        test(`${nivel}: abre pelo cartão e troca de nível`, () => {
          const c = abrir();
          const tema = c.GAMES[id].tema;
          c.tocar(c.$(`#card-${id}`) || `#card-${tema}`);
          if (c.S.current === tema) c.tocar(`#card-${id}`);
          assert.equal(c.S.current, id);
          assert.equal(c.$("#top h1").textContent, nome);
          c.tocar(`#lvl-${nivel}`);
          assert.equal(c.$(`#lvl-${nivel}`).getAttribute("aria-pressed"), "true");
          assert.equal(c.guardado("levels")[id], nivel);
          assert.ok(c.$("#screen").textContent.trim(), "A tela do jogo está vazia.");
          c.fechar();
        });

        // aperta de tudo, sem pensar, como uma criança pequena: nada pode quebrar
        test(`${nivel}: aguenta toques e teclas à toa`, () => {
          const c = abrirJogo(id, nivel), sortear = (a) => a[Math.floor(c.window.Math.random() * a.length)];
          const TECLAS = [..."abcdefghijklmnopqrstuvwxyzçã0123456789 -", "Enter", "Backspace", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab", "Shift", "Dead"];
          const feito = [];
          try {
            for (let n = 0; n < 250; n++) {
              const alvos = c.$$("#screen button, .ws-cell").filter((b) => c.visivel(b) && !b.disabled);
              if (alvos.length && n % 3) { const b = sortear(alvos); feito.push(b.id || b.textContent.trim()); c.tocar(b); }
              else { const k = sortear(TECLAS); feito.push(k); c.teclar(k); }
              if (n % 10 === 0) c.esperar(1300);
              assert.equal(c.S.current, id, "Saiu do jogo sozinho.");
              const ids = c.$$("[id]").map((x) => x.id);
              assert.equal(new Set(ids).size, ids.length, "Há dois elementos com o mesmo id na tela.");
            }
          } catch (e) { e.message += `\nÚltimas ações: ${feito.slice(-8).join(" | ")}`; throw e; }
          c.fechar();
        });

        const jogador = JOGADORES[id];
        if (!jogador) continue;

        for (const modo of jogador.modos || ["toque", "teclado"]) {
          test(`${nivel}: dá para ganhar (${modo})`, () => {
            const c = abrirJogo(id, nivel);
            c.modo = modo;
            // joga cada palavra, frase ou historinha da lista pelo menos uma vez
            const total = jogador.rodadas || c.lista.length;
            assert.ok(total > 1, "O jogo não sorteia com drawWord/drawFrom: diga quantas rodadas jogar (rodadas) em jogadores.js.");
            for (let n = 1; n <= total; n++) comContexto(c, n, () => rodada(c, "vencer"));
            assert.equal(c.estrelas(), total);
            c.fechar();
          });
        }

        if (jogador.perder && !jogador.semDerrota?.includes(nivel)) {
          test(`${nivel}: dá para perder e tentar de novo`, () => {
            const c = abrirJogo(id, nivel);
            let perdeu = 0;
            for (let n = 1; n <= 10 && perdeu < 3; n++) comContexto(c, n, () => { rodada(c, "perder") === false ? rodada(c, "vencer") : perdeu++; });
            assert.equal(perdeu, 3);
            c.fechar();
          });
        }
      }
    });
  }
}
