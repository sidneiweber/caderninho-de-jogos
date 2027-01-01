/* Aventura das Palavras: o RPG do Caderninho. Mundo 1: a floresta. Mundo 2: o fundo do mar. Mundo 3: o castelo.
   Cada mundo tem três batalhas e um chefão. Cada acerto é um golpe de lápis no monstro.
   Recebe do index.html o "kit" com o banco de palavras, a voz, os sons etc.
   Os desenhos em pixel art são próprios e ficam aqui no código, sem imagens. */
window.criarRPG = (kit) => {
  "use strict";
  const { levelOf, wordOf, sylOf, base, rand, pick, shuffle, bump, store, drawWord, addStar, syllableOptions,
    letterSpots, letterOptions, SFX, Speech, ICON, CHEERS, showResult, hideResult, resultHTML, askConfirm } = kit;
  const $ = (id) => document.getElementById(id);

  /* ===================== Pixel art ===================== */
  // cada letra é uma cor; o ponto é transparente
  const COLORS = {
    k: "#1E2A4A", w: "#FFFDF7", o: "#FF7A3D", y: "#FFC53D", s: "#F4BC8C", h: "#6B3F2A",
    b: "#3B82E0", g: "#4CC36F", G: "#2C8A4B", r: "#E8504A", p: "#8B5CD6", P: "#5E3BA6",
    t: "#A8713F", T: "#77492A", c: "#F2E3C6", m: "#F497BD", M: "#C95B8E", a: "#C4CCDB", A: "#8E99B3",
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
    siri: [
      "................",
      ".kk.kk....kk.kk.",
      "kokkok....kokkok",
      "koookk....kkoook",
      "kook........kook",
      ".kokkkkkkkkkkok.",
      "..kooooooooook..",
      ".kokkooooookkok.",
      "koowwkooookwwook",
      "koowkkooookkwook",
      "kooooooooooooook",
      "koooookkkkoooook",
      ".kooooooooooook.",
      "..kkkkkkkkkkkk..",
      ".kok.kokkok.kok.",
      ".kk..kk..kk..kk.",
    ],
    baiacu: [
      "...k...kk...k...",
      "....k..kk..k....",
      ".k..kkkkkkkk..k.",
      "..kkyyyyyyyykk..",
      "..kyyyyyyyyyyk..",
      "k.kykyyyyyykyk.k",
      ".kyywkyyyykwyyk.",
      ".kyywkyyyykwyyk.",
      "kkyyyyyyyyyyyykk",
      "kokyyyyyyyyyykok",
      ".kcccckkkkcccck.",
      "k.kcccccccccck.k",
      "..kcccccccccck..",
      "...kcccccccck...",
      "..k.kkkkkkkk.k..",
      ".k...k....k...k.",
    ],
    agua: [ // a água-viva
      "................",
      ".....kkkkkk.....",
      "...kkmmmmmmkk...",
      "..kmmmmmmmmmmk..",
      ".kmwwmmmmmmwwmk.",
      ".kmwmmmmmmmmwmk.",
      "kmmmmmmmmmmmmmmk",
      "kmmmkkmmmmkkmmmk",
      "kmmmkkmmmmkkmmmk",
      "kmmmmmmmmmmmmmmk",
      "kMmmmmkkkkmmmmMk",
      ".kkkkkkkkkkkkkk.",
      "..km.km..mk.mk..",
      "..mk.mk..km.km..",
      "...m..m..m..m...",
      "..m..m....m..m..",
    ],
    polvo: [ // o chefão do mar: Rei Polvo
      ".....y..y..yy..y..y.....",
      ".....yy.yy.yy.yy.yy.....",
      ".....yyyyyyyyyyyyyy.....",
      ".....yryyybyybyyyry.....",
      "....kkkkkkkkkkkkkkkk....",
      "...kppppppppppppppppk...",
      "..kppwwppppppppppwwppk..",
      "..kpwwppppppppppppwwpk..",
      "..kppppppppppppppppppk..",
      "..kpkkkppppppppppkkkpk..",
      "..kppkkkppppppppkkkppk..",
      "..kppwwkppppppppkwwppk..",
      "..kppwwkppppppppkwwppk..",
      "..kppppppppppppppppppk..",
      "..kppppppkkkkkkppppppk..",
      "...kppppkwkwwkwkppppk...",
      "....kpppppkkkkpppppk....",
      ".kk..kppppppppppppk..kk.",
      "kppkkpppkppppppkpppkkppk",
      "kpppppkkpppkkpppkkpppppk",
      ".kkkkkkpppkkkkpppkkkkkk.",
      "....kpppkkppppkkpppk....",
      "....kkkk.kkkkkk.kkkk....",
    ],
    fantasma: [
      ".....kkkkkk.....",
      "...kkwwwwwwkk...",
      "..kwwwwwwwwwwk..",
      ".kwwwwwwwwwwwwk.",
      ".kwwkkwwwwkkwwk.",
      ".kwwkkwwwwkkwwk.",
      ".kwwkkwwwwkkwwk.",
      "kwmmwwwwwwwwmmwk",
      "kwwwwwwkkwwwwwwk",
      "kwwwwwkrrkwwwwwk",
      ".kwwwwwkkwwwwwk.",
      ".kwwwwwwwwwwwwk.",
      ".kwwwwwwwwwwwwk.",
      ".kwwwkwwwwkwwwk.",
      ".kwwk.kwwk.kwwk.",
      "..kk...kk...kk..",
    ],
    armadura: [ // anda sozinha: não tem ninguém dentro
      ".......rr.......",
      "......rrrr......",
      ".....kkkkkk.....",
      "....kaaaaaak....",
      "...kaawwaaaAk...",
      "...kkkkkkkkkk...",
      "...kkykkkkykk...",
      "...kAkAkkAkAk...",
      "..kkkAAAAAAkkk..",
      ".kaakkkkkkkkaAk.",
      ".kaakaawaaakaAk.",
      ".kkkkaayyaakkkk.",
      ".kaakaayyaAkaAk.",
      "..kkkaaaaAAkkk..",
      "....kaakkaAk....",
      "...kkkkkkkkkk...",
    ],
    bruxa: [
      ".......kkk......",
      "......kPPpk.....",
      ".....kPPpkk.....",
      ".....kPPpk......",
      "....kPPPppk.....",
      "....kyyyyyk.....",
      ".kkkkkkkkkkkkk..",
      "kPPPPPPPPPPPPPk.",
      ".kkkgggggggkkk..",
      "..okgkgggkgko...",
      "..okgggGgggko...",
      ".ookggkkkggkoo..",
      "..okkgggggkko...",
      "...kPPpppPPk....",
      "..kPPPpppPPPk...",
      "..kkkkkkkkkkk...",
    ],
    dragao: [ // o chefão do castelo: Rei Dragão
      "......y..y..y..y........",
      "......yyyyyyyyyy........",
      "......yrybbyryyy........",
      ".....kkkkkkkkkkkk.......",
      "k...kggggggggggggk...k..",
      "kk.kggwwggggggwwggk.kk..",
      "kok.kgwkkggggkkwgk.kok..",
      "kookkgwkkggggkkwgkkook..",
      "koookggggggggggggkoook..",
      "kooookggkggggkggkooook..",
      "koookggggggggggggkoook..",
      "kookkgkkkkkkkkkkgkkook..",
      "kok.kgkwkwkwkwkwgk.kok..",
      "kk...kgkrrrrrrkgk...kk..",
      "k...kgggkkkkkkgggk...k..",
      "...kggGcccccccccGggk....",
      "..kggkGcccccccccGkggk...",
      "..kggkGccGGGGGccGkggk.k.",
      "...kk.GcccccccccG.kk.kgk",
      ".....kGccGGGGGccGkkkkggk",
      ".....kggcccccccggggggGk.",
      "....kggggkkkkkggggkkkk..",
      "....kkkkkk...kkkkkk.....",
    ],
    escudo: [ // prêmio de quem salva o castelo
      "kkkkkkk",
      "kbbybbk",
      "kbyyybk",
      "kbbybbk",
      ".kbbbk.",
      "..kbk..",
      "...k...",
    ],
    capa: [ // prêmio de quem salva o mar
      "...krr",
      "..krrr",
      "..krrr",
      ".krrrr",
      ".krrrr",
      "krrrrr",
      ".kkkkk",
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
  function forest(ctx, boss) {
    rect(ctx, boss ? "#F6B98B" : "#BFE3F7", 0, 0, W, 62);
    rect(ctx, boss ? "#E8874F" : "#FFF1C9", 154, 10, 14, 14);
    rect(ctx, "#8FD19A", 0, 46, W, 20);
    for (let x = 4; x < W; x += 17) pine(ctx, x, 60 + ((x * 7) % 5), boss ? "#245F41" : "#2C8A4B");
    rect(ctx, "#63B65F", 0, 62, W, 46);
    for (let x = 3; x < W; x += 13) rect(ctx, "#7FCB72", x, 70 + ((x * 11) % 34), 3, 2);
  }
  // alga que balança de um lado para o outro
  function weed(ctx, x, y, h, c, sway) {
    for (let i = 0; i < h; i++) rect(ctx, c, x + ((i + sway) % 4 < 2 ? 0 : 2), y - i * 4, 3, 4);
  }
  function coral(ctx, x, y, c) {
    rect(ctx, c, x, y - 14, 3, 14);
    rect(ctx, c, x - 6, y - 8, 15, 3);
    rect(ctx, c, x - 6, y - 13, 3, 6);
    rect(ctx, c, x + 6, y - 16, 3, 9);
  }
  function sea(ctx, boss, now) {
    const t = still() ? 0 : now;
    const water = boss ? ["#3E6FB0", "#345F9E", "#2B4F8A"] : ["#A5E0F5", "#86CFEF", "#68BCE6"];
    water.forEach((c, i) => rect(ctx, c, 0, i * 20, W, 24));
    // raios de sol entrando na água
    for (let x = 20; x < W; x += 52) for (let j = 0; j < 6; j++) rect(ctx, "rgba(255,255,255,.14)", x - j * 4, j * 10, 12, 10);
    // pedras lá no fundo
    for (let x = -6; x < W; x += 30) {
      const h = 10 + ((x + 6) * 7) % 13, c = boss ? "#234273" : "#4E9FD0";
      rect(ctx, c, x + 4, 62 - h - 4, 16, 4);
      rect(ctx, c, x, 62 - h, 24, h);
    }
    for (let x = 12; x < W; x += 44) weed(ctx, x, 62, 5 + (x % 3), boss ? "#1F6B55" : "#2C8A6B", Math.floor(t / 500));
    for (let x = 34; x < W; x += 62) coral(ctx, x, 64, boss ? "#A8557F" : "#F0788C");
    // bolhas subindo
    for (let i = 0; i < 9; i++) {
      const y = 60 - ((t / (45 + i * 6) + i * 23) % 64), size = i % 3 ? 2 : 3;
      rect(ctx, "rgba(255,255,255,.7)", 8 + i * 21, Math.round(y), size, size);
    }
    rect(ctx, boss ? "#C9B27E" : "#F3E0AE", 0, 62, W, 46);
    for (let x = 3; x < W; x += 13) rect(ctx, boss ? "#AE965F" : "#DFC588", x, 68 + ((x * 11) % 36), 4, 2);
  }

  // salão de pedra, com janelas, bandeiras e tochas acesas
  function castle(ctx, boss, now) {
    const t = still() ? 0 : now;
    const [wall, line, floor, tile] = boss ? ["#5B4A6E", "#4A3B5C", "#7A5A52", "#694B45"] : ["#A9B3CC", "#96A1BD", "#C9B79C", "#B8A488"];
    rect(ctx, wall, 0, 0, W, 62);
    // pedras da parede, uma fileira desencontrada da outra
    for (let j = 0; j < 7; j++) {
      rect(ctx, line, 0, j * 9 + 8, W, 1);
      for (let x = j % 2 ? 0 : 12; x < W; x += 24) rect(ctx, line, x, j * 9, 1, 8);
    }
    for (let x = 22; x < W; x += 68) { // janelas em arco
      rect(ctx, "#1E2A4A", x - 1, 13, 18, 27);
      rect(ctx, "#1E2A4A", x + 2, 10, 12, 3);
      rect(ctx, boss ? "#E8874F" : "#BFE3F7", x + 1, 15, 14, 23);
      rect(ctx, boss ? "#E8874F" : "#BFE3F7", x + 4, 12, 8, 3);
      rect(ctx, "#1E2A4A", x + 7, 12, 2, 26);
      rect(ctx, "#1E2A4A", x + 1, 25, 14, 2);
    }
    for (let x = 58; x < W; x += 68) { // tochas
      const up = Math.floor(t / 180 + x) % 2;
      rect(ctx, "#77492A", x, 28, 4, 12);
      rect(ctx, "#FF7A3D", x - 2, 20 - up, 8, 8 + up);
      rect(ctx, "#FFC53D", x, 22 - up, 4, 5 + up);
    }
    for (let x = 6; x < W; x += 68) { // bandeiras
      const c = boss ? "#E8504A" : "#3B82E0";
      rect(ctx, c, x, 6, 9, 20);
      rect(ctx, c, x, 26, 3, 4);
      rect(ctx, c, x + 6, 26, 3, 4);
      rect(ctx, "#FFC53D", x + 3, 13, 3, 5);
    }
    rect(ctx, floor, 0, 62, W, 46);
    for (let j = 0; j < 4; j++) {
      rect(ctx, tile, 0, 62 + j * 12, W, 1);
      for (let x = j % 2 ? 8 : 24; x < W; x += 32) rect(ctx, tile, x, 62 + j * 12, 1, 12);
    }
  }

  /* ===================== Fases ===================== */
  // hits = quantos acertos derrotam o monstro, em cada nível; float = flutua em vez de pisar no chão
  const WORLDS = [
    {
      name: "Floresta", icon: "🌲", scenery: forest, trail: "#E3C58E", label: "Aventura na floresta",
      go: "Siga a trilha e salve a floresta!", saved: "A floresta está salva! Lute de novo quando quiser.",
      title: "Floresta salva!", prize: "a coroa", lost: "ainda está de pé",
      locks: "As batalhas deste nível voltam a ficar trancadas",
      stages: [
        { name: "Gosma Verde", art: "gosma", kinds: ["letra"], hits: { facil: 3, medio: 4, dificil: 4 }, x: 30, y: 86 },
        { name: "Cogumelo Bravo", art: "cogumelo", kinds: ["silaba"], hits: { facil: 3, medio: 4, dificil: 4 }, x: 70, y: 74 },
        { name: "Morcego Roxo", art: "morcego", kinds: ["letra", "silaba"], hits: { facil: 4, medio: 5, dificil: 5 }, x: 112, y: 88, float: true },
        { name: "Rei Toco", art: "toco", kinds: ["monte"], hits: { facil: 3, medio: 3, dificil: 4 }, x: 158, y: 74, boss: true },
      ],
    },
    {
      name: "Fundo do mar", icon: "🌊", scenery: sea, trail: "#B98A4E", label: "Aventura no fundo do mar", of: "as do mar",
      go: "Mergulhe na trilha e salve o mar!", saved: "O mar está salvo! Lute de novo quando quiser.",
      title: "Mar salvo!", prize: "a capa", lost: "ainda está no mar",
      locks: "As batalhas do mar voltam a ficar trancadas neste nível", keeps: "A floresta continua salva. ",
      stages: [
        { name: "Siri Zangado", art: "siri", kinds: ["palavra"], hits: { facil: 3, medio: 4, dificil: 5 }, x: 30, y: 86 },
        { name: "Baiacu Espinhudo", art: "baiacu", kinds: ["silaba", "palavra"], hits: { facil: 4, medio: 4, dificil: 5 }, x: 70, y: 74, float: true },
        { name: "Água-Viva", art: "agua", kinds: ["letra", "silaba", "palavra"], hits: { facil: 4, medio: 5, dificil: 5 }, x: 112, y: 88, float: true },
        { name: "Rei Polvo", art: "polvo", kinds: ["monte", "palavra"], hits: { facil: 4, medio: 4, dificil: 5 }, x: 158, y: 74, boss: true },
      ],
      // palavras do mar, no mesmo formato do BANK do index.html
      words: {
        facil: [
          ["ON·DA", "Vai e vem na beira do mar", "🌊"],
          ["FO·CA", "Bate palmas e nada no mar gelado", "🦭"],
          ["I·LHA", "Pedaço de terra cercado de água", "🏝️"],
          ["SI·RI", "Anda de lado e belisca com as garras", "🦀"],
          ["LU·LA", "Parente do polvo que solta tinta", "🦑"],
          ["POL·VO", "Tem oito braços e vive no mar", "🐙"],
          ["PEI·XE", "Vive na água e tem nadadeiras", "🐟"],
          ["BAR·CO", "Navega na água", "⛵"],
          ["CON·CHA", "Casquinha bonita que a gente acha na areia", "🐚"],
          ["BAL·DE", "A gente enche de areia na praia", "🪣"],
          ["MA·PA", "Mostra onde está o tesouro", "🗺️"],
          ["CO·CO", "Fruta dura com água dentro", "🥥"],
          ["GO·TA", "Um pinguinho de água", "💧"],
          ["GE·LO", "Água que ficou dura de tão fria", "🧊"],
          ["SOL", "Esquenta a areia da praia", "☀️"],
          ["LU·A", "Aparece no céu à noite", "🌙"],
        ],
        medio: [
          ["BA·LEI·A", "O maior animal do mar", "🐳"],
          ["LA·GOS·TA", "Tem garras grandes e antenas compridas", "🦞"],
          ["CA·MA·RÃO", "Bichinho do mar com muitas perninhas", "🦐"],
          ["CA·NO·A", "Barquinho que a gente move com remo", "🛶"],
          ["NA·VI·O", "Barco muito grande que leva muita gente", "🚢"],
          ["PI·RA·TA", "Tem tapa-olho e procura tesouro", "🏴‍☠️"],
          ["SE·REI·A", "Metade moça, metade peixe", "🧜‍♀️"],
          ["ÂN·CO·RA", "Peso que segura o barco no lugar", "⚓"],
          ["OS·TRA", "Mora na concha e pode ter uma pérola", "🦪"],
          ["MO·E·DA", "Tem muitas no baú do tesouro", "🪙"],
          ["PRAI·A", "Tem areia, sol e mar", "🏖️"],
          ["CHU·VA", "Água que cai das nuvens", "🌧️"],
          ["CHI·NE·LO", "A gente calça para andar na areia", "🩴"],
          ["MÁS·CA·RA", "Ajuda a enxergar debaixo da água", "🤿"],
          ["ES·TRE·LA", "No céu ela brilha, e no mar existe uma também", "⭐"],
        ],
        dificil: [
          ["TAR·TA·RU·GA", "Vive no mar e carrega um casco", "🐢"],
          ["CA·RAN·GUE·JO", "Anda de lado e mora num buraco na areia", "🦀"],
          ["MER·GU·LHA·DOR", "Pessoa que nada lá no fundo do mar", "🤿"],
          ["PES·CA·RI·A", "Passeio com vara, anzol e paciência", "🎣"],
          ["GOL·FI·NHO", "Animal esperto que salta no mar", "🐬"],
          ["TU·BA·RÃO", "Peixe grande com muitos dentes", "🦈"],
          ["BAI·A·CU", "Peixe que incha como um balão", "🐡"],
          ["CA·CHA·LO·TE", "Baleia de cabeça enorme que mergulha bem fundo", "🐋"],
          ["PA·PA·GAI·O", "Ave que mora no ombro do pirata", "🦜"],
          ["TEM·PES·TA·DE", "Chuva forte com raios e trovões", "⛈️"],
          ["AR·CO-Í·RIS", "Aparece colorido depois da chuva", "🌈"],
          ["CO·QUEI·RO", "Árvore da praia que dá coco", "🌴"],
          ["GUAR·DA-SOL", "Faz sombra na areia da praia", "⛱️"],
          ["VE·LEI·RO", "Barco empurrado pelo vento", "⛵"],
          ["BÚS·SO·LA", "Mostra o caminho para quem navega", "🧭"],
          ["NA·DA·DOR", "Atravessa a piscina batendo os braços", "🏊"],
          ["SUR·FIS·TA", "Fica em pé na prancha em cima da onda", "🏄"],
          ["PIN·GUIM", "Ave que não voa e mora no gelo", "🐧"],
        ],
      },
    },
    {
      name: "Castelo", icon: "🏰", scenery: castle, trail: "#F2D08A", label: "Aventura no castelo", of: "as do castelo",
      go: "Siga os corredores e salve o castelo!", saved: "O castelo está salvo! Lute de novo quando quiser.",
      title: "Castelo salvo!", prize: "o escudo", lost: "ainda está no castelo",
      locks: "As batalhas do castelo voltam a ficar trancadas neste nível", keeps: "A floresta e o mar continuam salvos. ",
      stages: [
        { name: "Fantasma Fujão", art: "fantasma", kinds: ["som"], hits: { facil: 3, medio: 4, dificil: 5 }, x: 30, y: 86, float: true },
        { name: "Armadura Vazia", art: "armadura", kinds: ["som", "palavra"], hits: { facil: 4, medio: 4, dificil: 5 }, x: 70, y: 74 },
        { name: "Bruxa Troca-Letras", art: "bruxa", kinds: ["som", "silaba"], hits: { facil: 4, medio: 5, dificil: 5 }, x: 112, y: 88 },
        { name: "Rei Dragão", art: "dragao", kinds: ["som", "silaba", "palavra", "letra", "monte"], hits: { facil: 5, medio: 5, dificil: 6 }, x: 158, y: 74, boss: true },
      ],
      // palavras do castelo. O quarto item são as letras que confundem: a primeira é a certa, e as outras
      // não podem formar outra palavra de verdade. A primeira vez que ela aparece na palavra é a que some.
      words: {
        facil: [
          ["CHA·VE", "Abre a porta do castelo", "🗝️", ["CH", "X"]],
          ["BRU·XA", "Voa na vassoura e faz poções", "🧙‍♀️", ["X", "CH"]],
          ["XÍ·CA·RA", "A rainha toma chá nela", "☕", ["X", "CH"]],
          ["CAI·XA", "Serve para guardar coisas", "📦", ["X", "CH"]],
          ["LI·XO", "A gente joga na lixeira", "🗑️", ["X", "CH"]],
          ["CHA·PÉU", "O mágico usa na cabeça", "🎩", ["CH", "X"]],
          ["CHU·VA", "Água que cai das nuvens", "🌧️", ["CH", "X"]],
          ["GÊ·NIO", "Mora na lâmpada e realiza desejos", "🧞", ["G", "J"]],
          ["GE·LO", "Água que ficou dura de tão fria", "🧊", ["G", "J"]],
          ["GI·RA·FA", "Tem o pescoço bem comprido", "🦒", ["G", "J"]],
          ["JOI·A", "Brilha na coroa da rainha", "💎", ["J", "G"]],
          ["SI·NO", "Toca blim-blom na torre", "🔔", ["S", "Ç"]],
          ["SA·PO", "Na história, ele vira príncipe", "🐸", ["S", "Ç"]],
          ["MA·ÇÃ", "A Branca de Neve mordeu uma", "🍎", ["Ç", "SS"]],
          ["RO·SA", "Flor cheirosa com espinhos", "🌹", ["S", "SS"]],
          ["RA·TO", "Mora num buraquinho da parede", "🐭"],
          ["FA·DA", "Tem asas e varinha mágica", "🧚"],
          ["VE·LA", "Ilumina o castelo de noite", "🕯️"],
        ],
        medio: [
          ["PRIN·CE·SA", "Filha do rei e da rainha", "👸", ["C", "S", "SS"]],
          ["TE·SOU·RO", "Fica bem guardado no baú", "💰", ["S", "Z", "SS"]],
          ["MÁ·GI·CO", "Tira um coelho da cartola", "🎩", ["G", "J"]],
          ["RE·LÓ·GIO", "Fica na torre e mostra as horas", "⏰", ["G", "J"]],
          ["CO·RU·JA", "Ave que fica acordada de noite", "🦉", ["J", "G"]],
          ["VAS·SOU·RA", "A bruxa voa nela", "🧹", ["SS", "Ç", "S"]],
          ["FLE·CHA", "O arqueiro atira com o arco", "🏹", ["CH", "X"]],
          ["MO·CHI·LA", "O aventureiro leva nas costas", "🎒", ["CH", "X"]],
          ["PA·LHA·ÇO", "Faz o rei dar risada", "🤡", ["Ç", "SS", "S"]],
          ["CO·RA·ÇÃO", "Bate dentro do peito", "❤️", ["Ç", "SS", "S"]],
          ["PÁS·SA·RO", "Tem penas e canta na janela", "🐦", ["SS", "Ç", "S"]],
          ["MEN·SA·GEM", "Chega dentro de uma carta", "💌", ["G", "J"]],
          ["CE·RE·JA", "Frutinha vermelha em cima do bolo", "🍒", ["C", "S", "SS"]],
          ["LA·GAR·TI·XA", "Sobe pela parede do castelo", "🦎", ["X", "CH"]],
          ["RA·PO·SA", "Bicho esperto de rabo peludo", "🦊", ["S", "Z", "SS"]],
          ["CAS·TE·LO", "Tem torres, e o rei mora nele", "🏰"],
          ["CO·RO·A", "O rei usa na cabeça", "👑"],
        ],
        dificil: [
          ["PRÍN·CI·PE", "Filho do rei e da rainha", "🤴", ["C", "S", "SS"]],
          ["FEI·TI·CEI·RO", "Faz mágica com a varinha", "🧙‍♂️", ["C", "SS", "S"]],
          ["PO·ÇÃO", "Bebida mágica da bruxa", "🧪", ["Ç", "SS", "S"]],
          ["A·LI·AN·ÇA", "Anel de quem se casou", "💍", ["Ç", "S", "SS"]],
          ["FAN·TAS·MA", "Aparece de lençol e faz buuu", "👻", ["S", "Z", "SS"]],
          ["GI·RAS·SOL", "Flor amarela que olha para o sol", "🌻", ["SS", "Ç", "S"]],
          ["DI·NOS·SAU·RO", "Viveu há muito, muito tempo", "🦕", ["SS", "Ç", "S"]],
          ["CA·CHOR·RO", "Amigo que late e guarda o castelo", "🐶", ["CH", "X"]],
          ["CHO·CO·LA·TE", "Doce marrom feito de cacau", "🍫", ["CH", "X"]],
          ["SAN·DU·Í·CHE", "Lanche com pão e recheio", "🥪", ["CH", "X"]],
          ["TI·GE·LA", "A sopa do rei é servida nela", "🥣", ["G", "J"]],
          ["GE·LA·TI·NA", "Sobremesa que treme", "🍮", ["G", "J"]],
          ["BE·RIN·JE·LA", "Legume roxo e comprido", "🍆", ["J", "G"]],
          ["BI·CI·CLE·TA", "Tem duas rodas e pedais", "🚲", ["C", "SS", "S"]],
          ["A·BÓ·BO·RA", "Vira carruagem na história da Cinderela", "🎃"],
          ["ES·CU·DO", "Protege o cavaleiro na luta", "🛡️"],
          ["ES·PA·DA", "O cavaleiro luta com ela", "⚔️"],
          ["DRA·GÃO", "Tem asas e solta fogo pela boca", "🐉"],
        ],
      },
    },
  ];
  // todas as batalhas em fila: o progresso salvo é só quantas já foram vencidas
  const STAGES = WORLDS.flatMap((w, world) => w.stages.map((s) => ({ ...s, world })));
  const firstOf = (w) => STAGES.findIndex((s) => s.world === w);
  const isOpen = (w) => done() >= firstOf(w);
  const isSaved = (w) => done() >= firstOf(w) + WORLDS[w].stages.length;
  const HEARTS = { facil: 5, medio: 4, dificil: 3 };

  const progress = () => store.get("rpg", {});
  const done = () => Math.min(STAGES.length, progress()[levelOf("rpg")] || 0);
  // o mundo em que a criança parou
  const worldNow = () => STAGES[Math.min(done(), STAGES.length - 1)].world;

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

  // no mar, o herói usa um capacete de bolha
  function bubble(ctx, x, y) {
    rect(ctx, "rgba(255,255,255,.22)", x + 4, y + 2, 20, 14);
    for (let a = 0; a < 40; a++) {
      const px = Math.round((13 + Math.cos(a * Math.PI / 20) * 12) / 2) * 2, py = Math.round((8 + Math.sin(a * Math.PI / 20) * 10) / 2) * 2;
      rect(ctx, "#FFFDF7", x + px, y + py, 2, 2);
    }
  }

  function hero(ctx, x, y, angle = 0) {
    x = Math.round(x); y = Math.round(y);
    if (isSaved(1)) draw(ctx, "capa", x - 4, y + 15);
    draw(ctx, "heroi", x, y);
    if (st.world === 1) bubble(ctx, x, y);
    ctx.save();
    ctx.translate(x + 24, y + 20);
    ctx.rotate(angle);
    draw(ctx, "lapis", -6, -16);
    ctx.restore();
    if (isSaved(2)) draw(ctx, "escudo", x + 2, y + 16);
    if (isSaved(0)) draw(ctx, "coroa", x + 6, y - 6);
  }

  function paintMap(ctx, now, bob) {
    const world = WORLDS[st.world], first = firstOf(st.world), here = STAGES.filter((s) => s.world === st.world);
    world.scenery(ctx, false, now);
    // a trilha: pontinhos de terra entre as fases
    for (let i = 0; i < here.length - 1; i++) {
      const a = here[i], b = here[i + 1];
      for (let k = 0; k <= 8; k++) rect(ctx, world.trail, Math.round(a.x + (b.x - a.x) * k / 8) - 2, Math.round(a.y + (b.y - a.y) * k / 8) - 1, 4, 3);
    }
    here.forEach((s, k) => {
      const i = first + k;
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
    WORLDS[s.world].scenery(ctx, s.boss, now);
    const lunge = attacking && !still() ? Math.sin((since / 450) * Math.PI) * 56 : 0;
    const size = s.boss ? 48 : 32;
    let mx = s.boss ? 126 : 136, my = 94 - size - (s.float ? 12 + bob * 4 : bob);
    if (hurt && !still()) mx -= Math.sin((since / 450) * Math.PI) * 40;
    if (attacking && since > 200) mx += (Math.floor(now / 50) % 2) * 4 - 2;
    rect(ctx, "rgba(30,42,74,.25)", 24, 92, 28, 4);
    rect(ctx, "rgba(30,42,74,.25)", mx + 2, 92, size - 4, 4);
    if (st.hp > 0) draw(ctx, s.art, mx, my, 2, attacking && since > 200 && Math.floor(now / 80) % 2 === 0);
    else if (since < 800 && Math.floor(now / 80) % 2 === 0) draw(ctx, s.art, mx, my + since / 40);
    if (!(hurt && Math.floor(now / 80) % 2 === 0)) hero(ctx, 22 + lunge, 62 - bob, attacking ? Math.PI / 2 : 0.25);
  }

  /* ===================== Mapa ===================== */
  function showMap(w = worldNow()) {
    clear();
    Speech.stop();
    const n = done(), world = WORLDS[w], first = firstOf(w), here = STAGES.filter((s) => s.world === w);
    const at = here[Math.max(0, Math.min(n - first, here.length) - 1)];
    st = { view: "map", world: w, level: levelOf("rpg"), pos: at, walk: null, over: false };
    hideResult();
    $("rpg-canvas").setAttribute("aria-label", world.label);
    $("rpg-area").innerHTML = `
      <div class="rpg-worlds" role="group" aria-label="Mundos">${WORLDS.map((m, i) => `
        <button type="button" data-world="${i}" aria-pressed="${i === w}" ${isOpen(i) ? "" : "disabled"}><span aria-hidden="true">${isOpen(i) ? m.icon : "🔒"}</span> ${m.name}</button>`).join("")}
      </div>
      <p class="prompt-text center-text">${isSaved(w) ? world.saved : world.go}</p>
      <div class="rpg-stages">${here.map((s, k) => {
        const i = first + k;
        return `
        <button type="button" class="btn ${i === n ? "" : "ghost"}" data-stage="${i}" ${i > n ? "disabled" : ""}>
          <span aria-hidden="true">${i < n ? "⭐" : i > n ? "🔒" : s.boss ? "👑" : "⚔️"}</span> ${k + 1}. ${s.name}
        </button>`;
      }).join("")}
      </div>
      <p class="kb-note">Toque em uma batalha ou aperte o número dela.</p>
      ${n > first ? `<div class="hint-row center"><button type="button" class="btn ghost" id="rpg-reset">${ICON.redo} Recomeçar a trilha</button></div>` : ""}`;
    if (n > first) $("rpg-reset").onclick = reset;
    loop();
  }

  // continua no mesmo mundo; ao trocar de nível, vai para onde a criança parou nele
  const next = () => showMap(st && st.level === levelOf("rpg") ? st.goWorld ?? st.world : worldNow());

  // apaga as fases deste mundo em diante, só no nível escolhido; as estrelas continuam
  function reset() {
    const level = levelOf("rpg"), w = st.world, first = firstOf(w);
    // os mundos seguintes em que a criança já venceu alguma batalha também voltam ao começo
    const after = WORLDS.filter((m, i) => i > w && done() > firstOf(i)).map((m) => m.of);
    const also = after.length ? `, e ${after.join(" e ")} também` : "";
    askConfirm("Recomeçar a trilha?", `${WORLDS[w].locks}${also}. ${WORLDS[w].keeps || ""}Suas estrelas continuam.`, "Sim, recomeçar", () => {
      const all = progress();
      if (first) all[level] = first; else delete all[level];
      store.set("rpg", all);
      showMap(w);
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
    st = { view: "battle", world: stage.world, level: lvl, index: i, stage, hp: max, max, hearts, maxHearts: hearts, q: null, turn: 0, busy: false, over: false, fx: { kind: "", at: -999 } };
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
    $("rpg-flee").onclick = next;
    loop();
    ask();
  }

  // sorteia uma palavra que sirva para a pergunta, sem repetir até acabar a lista
  const bags = {};
  let last = null;
  function draft(fits) {
    const lvl = levelOf("rpg"), { words } = WORLDS[st.world];
    if (!words) return drawWord("rpg", fits);
    const k = st.world + ":" + lvl; // cada mundo tem o próprio saco de palavras
    let i = (bags[k] || []).findIndex(fits);
    if (i < 0) {
      bags[k] = shuffle(words[lvl]);
      i = bags[k].findIndex((e) => e !== last && fits(e));
    }
    return (last = bags[k].splice(i, 1)[0]);
  }

  // o quanto duas palavras se parecem: começo, fim, tamanho e letras em comum
  function likeness(a, b) {
    const x = base(wordOf(a)), y = base(wordOf(b));
    return (x[0] === y[0] ? 3 : 0) + (x.slice(-2) === y.slice(-2) ? 2 : 0) + (x.length === y.length ? 1 : 0)
      + [...new Set(x)].filter((c) => y.includes(c)).length / 2;
  }

  // as perguntas: cada tipo monta o que precisa a partir do banco de palavras
  const MAKE = {
    // Fácil: letra do começo; Médio: letra do fim; Difícil: P/B, T/D ou F/V em qualquer lugar
    // (as mesmas regras do jogo "Qual é a letra?")
    letra() {
      const lvl = levelOf("rpg");
      const entry = draft((e) => letterSpots(e, lvl).length > 0);
      const chars = [...wordOf(entry)], hide = pick(letterSpots(entry, lvl)), right = chars[hide];
      const ask = { facil: "Com que letra começa?", medio: "Com que letra termina?", dificil: "Qual letra está faltando?" }[lvl];
      return { type: "choice", entry, chars, hide, right, ask, opts: letterOptions(right, lvl), wrong: new Set() };
    },
    silaba() {
      const entry = draft((e) => e[0].includes("·") && !e[0].includes("-"));
      const syls = sylOf(entry), hide = rand(0, syls.length - 1);
      return { type: "choice", entry, chars: syls, hide, right: syls[hide], ask: "Qual sílaba está faltando?",
        opts: syllableOptions(syls[hide], levelOf("rpg") === "dificil" ? 4 : 3), wrong: new Set() };
    },
    // letras que têm o mesmo som (CH e X, G e J, S, SS e Ç): só nas palavras que trazem essas opções
    som() {
      const entry = draft((e) => !!e[3]), word = wordOf(entry), [right] = entry[3];
      const at = word.indexOf(right), chars = [word.slice(0, at), right, word.slice(at + right.length)].filter(Boolean);
      return { type: "choice", entry, chars, hide: at ? 1 : 0, right, ask: "O que falta na palavra?", opts: shuffle(entry[3]), wrong: new Set() };
    },
    // ler a palavra inteira. Fácil: 3 opções quaisquer; Médio: 3 parecidas; Difícil: 4 parecidas
    palavra() {
      const lvl = levelOf("rpg"), entry = draft(() => true);
      const others = shuffle(WORLDS[st.world].words[lvl].filter((e) => e !== entry));
      if (lvl !== "facil") others.sort((a, b) => likeness(entry, b) - likeness(entry, a));
      const right = wordOf(entry), wrong = others.slice(0, lvl === "dificil" ? 3 : 2).map(wordOf);
      return { type: "choice", entry, chars: [], hide: -1, right, ask: "Qual é a palavra certa?", opts: shuffle([right, ...wrong]), wrong: new Set() };
    },
    // Fácil: junta as sílabas; Médio: junta as letras; Difícil: letras com duas sobrando
    monte() {
      const lvl = levelOf("rpg");
      const entry = draft((e) => e[0].includes("·") && !e[0].includes("-") && [...wordOf(e)].length <= 9);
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
      body = `${word && `<div class="rpg-word">${word}</div>`}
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
    $("rpg-msg").textContent = heals ? `O ${st.stage.name} recuperou um pouco de vida!` : "Ai! Tente de novo.";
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
    const all = progress(), { stage } = st, world = WORLDS[stage.world], open = st.index + 1 < STAGES.length;
    const first = stage.boss && !isSaved(stage.world);
    all[st.level] = Math.max(done(), st.index + 1);
    store.set("rpg", all);
    addStar("rpg");
    // venceu o chefão pela primeira vez: o próximo mapa já é o do mundo novo
    const ahead = WORLDS[stage.world + 1];
    if (first && open) st.goWorld = stage.world + 1;
    showResult(true, stage.boss ? world.title : pick(CHEERS),
      !stage.boss ? `Você venceu: ${stage.name}!`
        : !first ? `O ${stage.name} foi vencido de novo!`
        : `Você venceu o ${stage.name} e ganhou ${world.prize} dele!` + (open ? ` Agora o mundo ${stage.world + 2} abriu: ${ahead.name}!` : ""));
  }

  function lose() {
    st.over = true;
    showResult(false, "Hora de descansar", `${st.stage.name} ${WORLDS[st.stage.world].lost}. Vamos tentar de novo?`);
  }

  /* ===================== Ligação com o Caderninho ===================== */
  function mount(el) {
    root = el;
    root.innerHTML = `<div class="sheet one rpg">
      <canvas class="rpg-canvas" id="rpg-canvas" width="${W}" height="${H}" role="img" ></canvas>
      <div class="rpg-area" id="rpg-area"></div>
      ${resultHTML()}
    </div>`;
    $("rpg-area").addEventListener("click", (e) => {
      const stage = e.target.closest("[data-stage]");
      if (stage) return goTo(+stage.dataset.stage);
      const world = e.target.closest("[data-world]");
      if (world) { // troca de mapa sem perder o foco de quem usa o teclado
        showMap(+world.dataset.world);
        return $("rpg-area").querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
      }
      const b = e.target.closest("[data-i]");
      if (b && !b.disabled) answer(+b.dataset.i);
    });
    $("next-btn").onclick = next;
    showMap();
  }

  function key(e) {
    const num = /^[1-9]$/.test(e.key) ? +e.key - 1 : -1;
    if (st.view === "map") {
      if (num >= 0) { if (num < WORLDS[st.world].stages.length) goTo(firstOf(st.world) + num); return true; }
      const side = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (side) { const w = st.world + side; if (WORLDS[w] && isOpen(w) && !st.walk) showMap(w); return true; }
      // Enter num botão em foco continua valendo como clique
      if (e.key === "Enter" && !(e.target.closest && e.target.closest("button"))) { goTo(Math.min(done(), firstOf(st.world) + WORLDS[st.world].stages.length - 1)); return true; }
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
    next,
    over: () => !!st && st.over,
    leave: () => { clear(); Speech.stop(); },
  };
};
