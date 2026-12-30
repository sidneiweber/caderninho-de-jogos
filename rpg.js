/* Aventura das Palavras: o RPG do Caderninho. Mundo 1: a floresta.
   Três batalhas e um chefão. Cada acerto é um golpe de lápis no monstro.
   Recebe do index.html o "kit" com o banco de palavras, a voz, os sons etc.
   Os desenhos em pixel art são próprios e ficam aqui no código, sem imagens. */
window.criarRPG = (kit) => {
  "use strict";
  const { levelOf, wordOf, sylOf, base, rand, pick, shuffle, bump, store, drawWord, addStar, syllableOptions,
    SFX, Speech, ICON, CHEERS, showResult, hideResult, resultHTML, askConfirm } = kit;
  const $ = (id) => document.getElementById(id);

  /* ===================== Pixel art ===================== */
  // cada letra é uma cor; o ponto é transparente
  const COLORS = {
    k: "#1E2A4A", w: "#FFFDF7", o: "#FF7A3D", y: "#FFC53D", s: "#F4BC8C", h: "#6B3F2A",
    b: "#3B82E0", g: "#4CC36F", G: "#2C8A4B", r: "#E8504A", p: "#8B5CD6", P: "#5E3BA6",
    t: "#A8713F", T: "#77492A", c: "#F2E3C6",
  };
  const ART = {
    heroi: [
      ".....kkkkk......",
      "....koooook.....",
      "...koooooookk...",
      "...khhhhhhk.....",
      "...khsssssk.....",
      "...kssksksk.....",
      "...kssssssk.....",
      "....ksssrk......",
      "...kbbbbbbk.....",
      "..kbbbyybbbkk...",
      "..ksbbyybbbssk..",
      "..kkbbbbbbbkk...",
      "....kbbbbbk.....",
      "....khhkhhk.....",
      "....khk.khk.....",
      "...kkkk.kkkk....",
    ],
    lapis: [ // o lápis é a espada do herói
      "...kk",
      "..kck",
      "..kyk",
      "..kyk",
      "..kyk",
      "..kyk",
      "..kyk",
      "..krk",
      "..kkk",
    ],
    coroa: [
      "y..y..y",
      "yy.y.yy",
      "yyyyyyy",
      "yryyyry",
    ],
    gosma: [
      "................",
      "................",
      "................",
      "................",
      "......kkkk......",
      "....kkggggkk....",
      "...kggwwggggk...",
      "..kggwwgggggGk..",
      "..kgwgggggggGk..",
      ".kgggkkggkkggGk.",
      ".kgggkkggkkggGk.",
      ".kggggggggggGGk.",
      "kgggggkkkkgggGGk",
      "kggggggggggggGGk",
      "kGGGGGGGGGGGGGGk",
      ".kkkkkkkkkkkkkk.",
    ],
    cogumelo: [
      "................",
      ".....kkkkkk.....",
      "...kkrrrrrrkk...",
      "..krrwwrrrrrrk..",
      ".krrwwwrrrwwrrk.",
      ".krrrwrrrrwwrrk.",
      "krrrrrrrrrrrrrrk",
      "krwwrrrrrrrrwwrk",
      "kkkkkkkkkkkkkkkk",
      "...kccccccccck..",
      "...kckkcckkcck..",
      "...kcckcckccck..",
      "...kccccccccck..",
      "...kccckkkccck..",
      "....kccccccck...",
      ".....kkkkkkk....",
    ],
    morcego: [
      "................",
      "................",
      "...k........k...",
      "...kk......kk...",
      "...kPkkkkkkPk...",
      "k..kppppppppk..k",
      "kk.kpyyppyypk.kk",
      "kPkkpykppkypkkPk",
      "kPPkppppppppkPPk",
      "kPPPpkwppwkpPPPk",
      "kPPPppkkkkppPPPk",
      "kPkPkppppppkPkPk",
      "kk.k.kppppk.k.kk",
      "......kkkk......",
      "......k..k......",
      "................",
    ],
    toco: [ // o chefão: Rei Toco
      "....y...y...y...y.......",
      "....yy.yyy.yyy.yy.......",
      "....yyyyyyyyyyyyy.......",
      "....yryyyybyyyyry.......",
      "..kkkkkkkkkkkkkkkkkk....",
      "..kccccTTccccccTTcck....",
      "..kcTTccccTTTTccccck....",
      "..kkkkkkkkkkkkkkkkkk....",
      "..kttTtttttttttttTtk....",
      "..ktkkkkttttttkkkktk....",
      "..ktttkkkkttkkkktttk....",
      "g.kttwwkktttttkkwwtk..g.",
      "gGkttwkktttttttkkwtk.gG.",
      ".GkttttttTTTTttttttkkG..",
      "..ktTttttttttttttTtttk..",
      "kkktttkkkkkkkkkkkttkkk..",
      "kttttkwkwkwkwkwkktttk...",
      ".kkttkkkkkkkkkkkkttk....",
      "..kttttttTttttttttTk....",
      "..ktTttttttttTtttttk....",
      ".kttttTtttttttttTtttk...",
      "kttkkttttkkkkttttkkttk..",
      "kkk..kkkk....kkkk..kkk..",
    ],
  };

  function draw(ctx, art, x, y, scale = 2, white = false) {
    ART[art].forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = COLORS[row[i]];
        if (!c) continue;
        ctx.fillStyle = white ? "#FFFFFF" : c;
        ctx.fillRect(Math.round(x) + i * scale, Math.round(y) + j * scale, scale, scale);
      }
    });
  }

  const W = 192, H = 108;
  const rect = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  function pine(ctx, x, y, c) {
    rect(ctx, "#77492A", x - 1, y - 3, 3, 4);
    for (let i = 0; i < 4; i++) rect(ctx, c, x - 8 + i * 2, y - 7 - i * 4, 17 - i * 4, 4);
  }
  function scenery(ctx, boss) {
    rect(ctx, boss ? "#F6B98B" : "#BFE3F7", 0, 0, W, 62);
    rect(ctx, boss ? "#E8874F" : "#FFF1C9", 154, 10, 14, 14);
    rect(ctx, "#8FD19A", 0, 46, W, 20);
    for (let x = 4; x < W; x += 17) pine(ctx, x, 60 + ((x * 7) % 5), boss ? "#245F41" : "#2C8A4B");
    rect(ctx, "#63B65F", 0, 62, W, 46);
    for (let x = 3; x < W; x += 13) rect(ctx, "#7FCB72", x, 70 + ((x * 11) % 34), 3, 2);
  }

  /* ===================== Fases ===================== */
  // hits = quantos acertos derrotam o monstro, em cada nível
  const STAGES = [
    { name: "Gosma Verde", art: "gosma", kinds: ["letra"], hits: { facil: 3, medio: 4, dificil: 4 }, x: 30, y: 86 },
    { name: "Cogumelo Bravo", art: "cogumelo", kinds: ["silaba"], hits: { facil: 3, medio: 4, dificil: 4 }, x: 70, y: 74 },
    { name: "Morcego Roxo", art: "morcego", kinds: ["letra", "silaba"], hits: { facil: 4, medio: 5, dificil: 5 }, x: 112, y: 88 },
    { name: "Rei Toco", art: "toco", kinds: ["monte"], hits: { facil: 3, medio: 3, dificil: 4 }, x: 158, y: 74, boss: true },
  ];
  const HEARTS = { facil: 5, medio: 4, dificil: 3 };

  const progress = () => store.get("rpg", {});
  const done = () => Math.min(STAGES.length, progress()[levelOf("rpg")] || 0);

  /* ===================== Estado ===================== */
  let st = null, root = null, raf = 0, timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clear = () => { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); raf = 0; };
  const still = () => !!window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function loop() {
    const c = $("rpg-canvas"), ctx = c && c.getContext && c.getContext("2d");
    if (!ctx) return;
    const frame = (now) => {
      if (!c.isConnected) return;
      const bob = still() ? 0 : Math.floor(now / 400) % 2;
      st.view === "map" ? paintMap(ctx, now, bob) : paintBattle(ctx, now, bob);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }

  function hero(ctx, x, y, angle = 0) {
    draw(ctx, "heroi", x, y);
    ctx.save();
    ctx.translate(Math.round(x) + 24, Math.round(y) + 20);
    ctx.rotate(angle);
    draw(ctx, "lapis", -6, -16);
    ctx.restore();
    if (done() >= STAGES.length) draw(ctx, "coroa", x + 6, y - 6);
  }

  function paintMap(ctx, now, bob) {
    scenery(ctx, false);
    // a trilha: pontinhos de terra entre as fases
    for (let i = 0; i < STAGES.length - 1; i++) {
      const a = STAGES[i], b = STAGES[i + 1];
      for (let k = 0; k <= 8; k++) rect(ctx, "#E3C58E", Math.round(a.x + (b.x - a.x) * k / 8) - 2, Math.round(a.y + (b.y - a.y) * k / 8) - 1, 4, 3);
    }
    STAGES.forEach((s, i) => {
      const beat = i < done();
      rect(ctx, "#1E2A4A", s.x - 8, s.y - 4, 16, 9);
      rect(ctx, beat ? "#FFC53D" : i === done() ? "#FF7A3D" : "#A3A9B8", s.x - 6, s.y - 2, 12, 5);
      if (!beat) draw(ctx, s.art, s.x - (s.boss ? 10 : 8), s.y - (s.boss ? 28 : 20) - (i === done() ? bob : 0), 1);
    });
    let { x, y } = st.pos;
    if (st.walk) {
      const t = Math.min(1, (now - st.walk.start) / st.walk.ms);
      x = st.walk.from.x + (st.walk.to.x - st.walk.from.x) * t;
      y = st.walk.from.y + (st.walk.to.y - st.walk.from.y) * t;
    }
    hero(ctx, x - 30, y - 30 - (st.walk ? Math.floor(now / 120) % 2 * 2 : bob));
  }

  function paintBattle(ctx, now, bob) {
    const s = st.stage, since = now - st.fx.at;
    const attacking = st.fx.kind === "hit" && since < 450, hurt = st.fx.kind === "hurt" && since < 450;
    scenery(ctx, s.boss);
    const lunge = attacking && !still() ? Math.sin((since / 450) * Math.PI) * 56 : 0;
    const size = s.boss ? 48 : 32;
    let mx = s.boss ? 126 : 136, my = 94 - size - (s.art === "morcego" ? 12 + bob * 4 : bob);
    if (hurt && !still()) mx -= Math.sin((since / 450) * Math.PI) * 40;
    if (attacking && since > 200) mx += (Math.floor(now / 50) % 2) * 4 - 2;
    rect(ctx, "rgba(30,42,74,.25)", 24, 92, 28, 4);
    rect(ctx, "rgba(30,42,74,.25)", mx + 2, 92, size - 4, 4);
    if (st.hp > 0) draw(ctx, s.art, mx, my, 2, attacking && since > 200 && Math.floor(now / 80) % 2 === 0);
    else if (since < 800 && Math.floor(now / 80) % 2 === 0) draw(ctx, s.art, mx, my + since / 40);
    if (!(hurt && Math.floor(now / 80) % 2 === 0)) hero(ctx, 22 + lunge, 62 - bob, attacking ? Math.PI / 2 : 0.25);
  }

  /* ===================== Mapa ===================== */
  function showMap() {
    clear();
    Speech.stop();
    const n = done(), at = STAGES[Math.max(0, n - 1)];
    st = { view: "map", pos: at, walk: null, over: false };
    hideResult();
    $("rpg-area").innerHTML = `
      <p class="prompt-text center-text">${n >= STAGES.length ? "A floresta está salva! Lute de novo quando quiser." : "Siga a trilha e salve a floresta!"}</p>
      <div class="rpg-stages">${STAGES.map((s, i) => `
        <button type="button" class="btn ${i === n ? "" : "ghost"}" data-stage="${i}" ${i > n ? "disabled" : ""}>
          <span aria-hidden="true">${i < n ? "⭐" : i > n ? "🔒" : s.boss ? "👑" : "⚔️"}</span> ${i + 1}. ${s.name}
        </button>`).join("")}
      </div>
      <p class="kb-note">Toque em uma batalha ou aperte o número dela.</p>
      ${n ? `<div class="hint-row center"><button type="button" class="btn ghost" id="rpg-reset">${ICON.redo} Recomeçar a trilha</button></div>` : ""}`;
    if (n) $("rpg-reset").onclick = reset;
    loop();
  }

  // apaga só as fases do nível escolhido; as estrelas continuam
  function reset() {
    const level = levelOf("rpg");
    askConfirm("Recomeçar a trilha?", "As batalhas deste nível voltam a ficar trancadas. Suas estrelas continuam.", "Sim, recomeçar", () => {
      const all = progress();
      delete all[level];
      store.set("rpg", all);
      showMap();
    });
  }

  function goTo(i) {
    if (st.view !== "map" || st.walk || !STAGES[i] || i > done()) return;
    const to = STAGES[i], ms = st.pos === to || still() ? 0 : 900;
    st.walk = { from: st.pos, to, start: performance.now(), ms: ms || 1 };
    later(() => battle(i), ms);
  }

  /* ===================== Batalha ===================== */
  function battle(i) {
    clear();
    const stage = STAGES[i], lvl = levelOf("rpg");
    const max = stage.hits[lvl], hearts = HEARTS[lvl];
    st = { view: "battle", index: i, stage, hp: max, max, hearts, maxHearts: hearts, q: null, turn: 0, busy: false, over: false, fx: { kind: "", at: -999 } };
    $("rpg-area").innerHTML = `
      <div class="rpg-bars">
        <span class="rpg-hearts" id="rpg-hearts"></span>
        <span class="rpg-foe">${stage.name} <span class="rpg-hp" id="rpg-hp"></span></span>
      </div>
      <div class="rpg-question" id="rpg-question"></div>
      <p class="msg" id="rpg-msg" aria-live="polite"></p>
      <div class="hint-row center">
        ${Speech.ok ? `<button type="button" class="btn ghost" id="rpg-listen">${ICON.speaker} Ouvir</button>` : ""}
        <button type="button" class="btn ghost" id="hint-btn">${ICON.bulb} Ajuda</button>
        <button type="button" class="btn ghost" id="rpg-flee">Voltar à trilha</button>
      </div>`;
    if ($("rpg-listen")) $("rpg-listen").onclick = say;
    $("hint-btn").onclick = help;
    $("rpg-flee").onclick = showMap;
    loop();
    ask();
  }

  // as perguntas: cada tipo monta o que precisa a partir do banco de palavras
  const MAKE = {
    // Fácil: letra do começo; Médio: letra do fim; Difícil: letra do meio
    letra() {
      const lvl = levelOf("rpg");
      const spots = (e) => {
        const c = [...wordOf(e)];
        const at = lvl === "facil" ? [0] : lvl === "medio" ? [c.length - 1] : c.map((_, i) => i).slice(1, -1);
        return at.filter((i) => /^[A-Z]$/.test(c[i]));
      };
      const entry = drawWord("rpg", (e) => spots(e).length > 0);
      const chars = [...wordOf(entry)], hide = pick(spots(entry)), right = chars[hide];
      const others = shuffle([..."ABCDEFGILMNOPRSTUV"].filter((c) => c !== right)).slice(0, lvl === "facil" ? 2 : 3);
      const ask = { facil: "Com que letra começa?", medio: "Com que letra termina?", dificil: "Qual letra está faltando?" }[lvl];
      return { type: "choice", entry, chars, hide, right, ask, opts: shuffle([right, ...others]), wrong: new Set() };
    },
    silaba() {
      const entry = drawWord("rpg", (e) => e[0].includes("·") && !e[0].includes("-"));
      const syls = sylOf(entry), hide = rand(0, syls.length - 1);
      return { type: "choice", entry, chars: syls, hide, right: syls[hide], ask: "Qual sílaba está faltando?",
        opts: syllableOptions(syls[hide], levelOf("rpg") === "dificil" ? 4 : 3), wrong: new Set() };
    },
    // Fácil: junta as sílabas; Médio: junta as letras; Difícil: letras com duas sobrando
    monte() {
      const lvl = levelOf("rpg");
      const entry = drawWord("rpg", (e) => e[0].includes("·") && !e[0].includes("-") && [...wordOf(e)].length <= 9);
      const parts = lvl === "facil" ? sylOf(entry) : [...wordOf(entry)];
      const extra = lvl === "dificil"
        ? shuffle([..."ABCDEFGILMNOPRSTUVZ"].filter((c) => !parts.some((p) => base(p) === c))).slice(0, 2) : [];
      const pool = parts.concat(extra);
      let order = shuffle(pool);
      for (let n = 0; n < 8 && order.join("") === pool.join(""); n++) order = shuffle(pool);
      return { type: "build", entry, parts, pos: 0, slips: 0, ask: "Monte a palavra!", tiles: order.map((t) => ({ t, used: false })) };
    },
  };

  function ask() {
    const kinds = st.stage.kinds;
    st.q = MAKE[kinds[st.turn++ % kinds.length]]();
    st.busy = false;
    $("rpg-msg").textContent = "";
    $("hint-btn").disabled = false;
    render();
    say();
  }

  const say = () => Speech.say(`${st.q.ask} ${wordOf(st.q.entry)}.`);

  function render() {
    const q = st.q;
    $("rpg-hearts").textContent = "❤️".repeat(st.hearts) + "🤍".repeat(st.maxHearts - st.hearts);
    $("rpg-hearts").setAttribute("aria-label", `${st.hearts} de ${st.maxHearts} corações`);
    $("rpg-hp").innerHTML = Array.from({ length: st.max }, (_, i) => `<i class="${i < st.hp ? "on" : ""}"></i>`).join("");
    $("rpg-hp").setAttribute("aria-label", `vida: ${st.hp} de ${st.max}`);

    let body;
    if (q.type === "choice") {
      const word = q.chars.map((c, i) => `<span class="rpg-part${i !== q.hide ? "" : q.solved ? " good" : " blank"}">${i === q.hide && !q.solved ? "?" : c}</span>`).join("");
      body = `<div class="rpg-word">${word}</div>
        <div class="options">${q.opts.map((o, i) => `<button type="button" class="opt ${q.wrong.has(i) ? "bad" : q.solved && o === q.right ? "good" : ""}" data-i="${i}" ${q.wrong.has(i) || st.busy ? "disabled" : ""}><span class="num" aria-hidden="true">${i + 1}</span>${o}</button>`).join("")}</div>`;
    } else {
      const word = q.parts.map((p, i) => `<span class="rpg-part${i < q.pos ? " good" : " blank"}">${i < q.pos ? p : ""}</span>`).join("");
      body = `<div class="rpg-word">${word}</div>
        <div class="tiles">${q.tiles.map((t, i) => `<button type="button" class="tile text${t.used ? " used" : ""}${q.glow && !t.used && t.t === q.parts[q.pos] ? " glow" : ""}" data-i="${i}" ${t.used || st.busy ? "disabled" : ""}>${t.t}</button>`).join("")}</div>`;
    }
    $("rpg-question").innerHTML = `<div class="prompt"><span class="big-pic" aria-hidden="true">${q.entry[2]}</span><p class="prompt-text">${q.ask}</p></div>${body}`;
  }

  // ajuda: nas escolhas tira uma resposta errada; na montagem faz a próxima peça brilhar
  function help() {
    if (st.view !== "battle" || st.busy) return;
    const q = st.q;
    if (q.type === "choice") {
      const bad = q.opts.map((o, i) => i).filter((i) => q.opts[i] !== q.right && !q.wrong.has(i));
      if (bad.length) q.wrong.add(pick(bad));
    } else q.glow = true;
    $("hint-btn").disabled = true;
    $("rpg-msg").textContent = q.entry[1];
    render();
    Speech.say(`${q.entry[1]}. ${wordOf(q.entry)}.`);
  }

  function answer(i) {
    if (st.view !== "battle" || st.busy) return;
    const q = st.q;
    if (q.type === "choice") {
      if (!q.opts[i] || q.wrong.has(i)) return;
      if (q.opts[i] === q.right) { q.solved = true; return hit(); }
      q.wrong.add(i);
      miss();
    } else {
      const t = q.tiles[i];
      if (!t || t.used) return;
      if (base(t.t) === base(q.parts[q.pos])) {
        t.used = true;
        q.pos++;
        if (q.pos === q.parts.length) return hit();
        SFX.good();
        render();
      } else {
        SFX.bad();
        bump($("rpg-question"));
        // na montagem, só perde coração a cada dois erros
        if (++q.slips % 2 === 0) miss(true);
        else $("rpg-msg").textContent = "Essa não. Tente outra!";
      }
    }
  }

  function hit() {
    st.busy = true;
    st.hp--;
    st.fx = { kind: "hit", at: performance.now() };
    SFX.good();
    $("rpg-msg").textContent = "";
    render();
    if (st.q.type === "build") Speech.say(wordOf(st.q.entry));
    later(st.hp > 0 ? ask : win, 1100);
  }

  function miss(silent) {
    st.hearts--;
    st.fx = { kind: "hurt", at: performance.now() };
    if (!silent) SFX.bad();
    // o chefão recupera um pouco de vida (menos no Fácil)
    const heals = st.stage.boss && levelOf("rpg") !== "facil" && st.hp < st.max;
    if (heals) st.hp++;
    $("rpg-msg").textContent = heals ? "O Rei Toco recuperou um pouco de vida!" : "Ai! Tente de novo.";
    render();
    bump($("rpg-question"));
    if (st.hearts <= 0) {
      st.busy = true;
      render();
      later(lose, 700);
    }
  }

  function win() {
    st.over = true;
    const all = progress(), lvl = levelOf("rpg"), first = st.index === STAGES.length - 1 && done() < STAGES.length;
    all[lvl] = Math.max(done(), st.index + 1);
    store.set("rpg", all);
    addStar("rpg");
    showResult(true, st.stage.boss ? "Floresta salva!" : pick(CHEERS),
      st.stage.boss
        ? (first ? "Você venceu o Rei Toco e ganhou a coroa dele!" : "O Rei Toco foi vencido de novo!")
        : `Você venceu: ${st.stage.name}!`);
  }

  function lose() {
    st.over = true;
    showResult(false, "Hora de descansar", `${st.stage.name} ainda está de pé. Vamos tentar de novo?`);
  }

  /* ===================== Ligação com o Caderninho ===================== */
  function mount(el) {
    root = el;
    root.innerHTML = `<div class="sheet one rpg">
      <canvas class="rpg-canvas" id="rpg-canvas" width="${W}" height="${H}" role="img" aria-label="Aventura na floresta"></canvas>
      <div class="rpg-area" id="rpg-area"></div>
      ${resultHTML()}
    </div>`;
    $("rpg-area").addEventListener("click", (e) => {
      const stage = e.target.closest("[data-stage]");
      if (stage) return goTo(+stage.dataset.stage);
      const b = e.target.closest("[data-i]");
      if (b && !b.disabled) answer(+b.dataset.i);
    });
    $("next-btn").onclick = showMap;
    showMap();
  }

  function key(e) {
    const num = /^[1-9]$/.test(e.key) ? +e.key - 1 : -1;
    if (st.view === "map") {
      if (num >= 0) { goTo(num); return true; }
      // Enter num botão em foco continua valendo como clique
      if (e.key === "Enter" && !(e.target.closest && e.target.closest("button"))) { goTo(Math.min(done(), STAGES.length - 1)); return true; }
      return false;
    }
    if (e.key === " " && Speech.ok) { say(); return true; }
    if (st.q.type === "choice") {
      if (num >= 0) { answer(num); return true; }
      const i = st.q.opts.indexOf(e.key.toUpperCase());
      if (i >= 0) { answer(i); return true; }
      return false;
    }
    if (e.key.length !== 1 || !/^[A-Z]$/.test(base(e.key))) return false;
    // digitando: escolhe a peça que começa com essa letra, de preferência a certa
    const L = base(e.key), q = st.q;
    let i = q.tiles.findIndex((t) => !t.used && t.t === q.parts[q.pos] && base(t.t)[0] === L);
    if (i < 0) i = q.tiles.findIndex((t) => !t.used && base(t.t)[0] === L);
    if (i >= 0) answer(i);
    return true;
  }

  return {
    mount, key,
    next: showMap,
    over: () => !!st && st.over,
    leave: () => { clear(); Speech.stop(); },
  };
};
