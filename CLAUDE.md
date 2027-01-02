# Caderninho de Jogos

Jogos educativos em português (pt-BR) para crianças em alfabetização. Fica em `index.html` (HTML + CSS + JS puro, sem build e sem dependências), mais o RPG em `rpg.js`. Para rodar, basta abrir o arquivo no navegador. É um PWA (`manifest.webmanifest` + `sw.js`, ícones em `icons/`) hospedado como site estático na Vercel (`vercel.json`), sem build.

- Produção: https://caderninho-de-jogos.vercel.app (cada push na `main` publica sozinho)
- Repositório: https://github.com/sidneiweber/caderninho-de-jogos (privado)

## Estrutura do `index.html`
- **CSS**: tokens de cor no `:root`, com tema escuro em `@media (prefers-color-scheme: dark)` e em `:root[data-theme="dark"]`. Cada jogo tem uma cor `--c-<id>` e a cor do texto sobre ela `--c-<id>-ink` (Tinta ou Papel), e as duas devem ser definidas nos **3** blocos. Visual de "folha de caderno" (`.sheet`, `.sheet.cols`, `.sheet.one`, `.sheet.squares` para matemática).
- **Marca** (kit em `~/Caderninho de Jogos - Kit de Marca.dc.html`): Laranja Caderno `#FF7A3D`, Tinta `#1E2A4A`, Papel `#FFFDF7`, Amarelo `#FFC53D` só para estrelas e conquistas. Fontes: Fredoka (títulos e botões) e Andika (letras dos jogos). Botões em "massinha": cantos redondos e sombra por dentro embaixo (`--puff`), sem contorno. O nome no logo é sempre em minúsculas.
- **`BANK`**: banco de palavras por nível (`facil`, `medio`, `dificil`). Formato: `["SÍ·LA·BAS", "dica", "emoji"]`. O `·` separa as sílabas e o hífen faz parte da palavra (ex.: GUARDA-CHUVA). Os jogos de palavras usam esse banco (menos `frase`, `rima`, `leia` e `certo`).
- **Utilidades**: `base()` tira acentos, `wordOf()`, `sylOf()`, `shuffle()`, `pick()`, `drawWord()` (sorteia sem repetir), `store` (localStorage com prefixo `forca:`), `SFX`, `Music` (música 8 bits de fundo gerada pelo Web Audio, com botão ♪ no topo; ligada por padrão (toca a partir do primeiro toque/tecla) e salva em `store` como `music`), `Speech` (voz pt-BR), `confetti()`, `showResult()`, `addStar(id)` e `askReset(id)` (zera os acertos do jogo, ou de todos no menu, depois de perguntar).
- **Jogos**: cada um é um módulo IIFE que retorna `{ mount(root), next(), key(e) → bool, over(), leave?() }`. Para registrar um jogo, ele entra em `GAMES` (nome, impl, tema, cor, desc, art do cartão do menu). O `tema` é uma das chaves de `TEMAS` (aventura, portugues, matematica, logica, musica) e decide em que assunto ele aparece: a tela inicial mostra os cards dos assuntos, e cada um abre os seus jogos (assunto com um jogo só abre o jogo direto). O nível, as estrelas, o menu e o roteamento por `#hash` são automáticos.
  - `forca`, `monte`, `silaba`, `ditado`, `contas`, `cruzadas` (palavras cruzadas), `memoria` (jogo da memória), `caca` (caça-palavras), `letra` (qual é a letra?), `frase` (monte a frase), `rima` (rima com quê?), `mercado` (mercadinho, com dinheiro), `leia` (leia e descubra), `hora` (que horas são?), `certo` (qual é o certo?), `trem` (trenzinho do alfabeto), `palmas` (conte as sílabas), `numero` (monte o número), `maior` (quem é maior?), `falta` (que número falta?), `formas` (que forma é essa?), `vezes` (grupos iguais), `casinha` (leve o bichinho até a casa), `padrao` (complete o padrão), `vagoes` (trem da memória), `espelho`, `luzes` (apague as luzes), `sudoku` (sudoku de figuras) e `teclado` (toque a música).
  - `frase`, `rima` e `mercado` têm listas próprias dentro do módulo e sorteiam com `drawFrom(id, lista)`. Cada frase deve ter uma única ordem possível e no máximo 9 palavras. Nas rimas, a vogal forte precisa ter o mesmo som (ê e é não rimam). No mercadinho, os valores são em centavos.
  - `leia` e `certo` também têm listas próprias. Em `leia`, a primeira resposta é a certa e `d` é a frase que dá a resposta. Em `certo` (e nas palavras do castelo, em `rpg.js`), o jeito errado nunca pode ser outra palavra de verdade (ex.: CARO e CARRO).
  - `maior`, `falta`, `formas`, `vezes` e `padrao` são feitos com `escolha(id, gen)`: o jogo só escreve `gen(nível)`, que devolve a pergunta, as opções, a dica e a frase do fim. Jogo novo de escolher a resposta pode usar a mesma função.
  - Em `formas`, todo quadrado também é retângulo e losango, e todo cubo é bloco retangular: `ALSO` evita que apareçam duas respostas certas.
  - Lógica: as figuras vêm de `FIGS` e as grades de botões usam `walkGrid()` para andar com as setas. Todo sorteio precisa ter solução, e uma só em `padrao` e `sudoku` (que só tira figuras enquanto dá para resolver sem chutar). Em `espelho`, `ART` guarda metade de cada desenho; no Difícil o reflexo é para baixo. As ideias vieram do GCompris, mas código, desenhos e textos são próprios: não copie material dele.
  - Música: `teclado` ensina músicas nota por nota (Fácil: a tecla certa fica acesa; Médio: fichas com o nome da nota; Difícil: pauta) e nunca termina em derrota. `tocar` (Tocar livre) é uma tela de `EXTRAS` com `tema`, para os menores, sem nível nem acertos. `quiet: true` desliga a música de fundo na tela. Cada nota tem uma cor fixa (`.n-do` a `.n-si`).
  - Música nova entra em `SONGS`, e só se melodia **e** letra estiverem em domínio público (a letra brasileira de "Parabéns" não está, por isso só a melodia). Precisa caber nas 8 teclas brancas de Dó a Dó ou de Sol a Sol e ter no máximo 9 notas por pedaço. Ao mudar a quantidade, ajuste `rodadas` em `jogadores.js` e o número no teste "Música".
  - Álbum de figurinhas (`album` e `PAGES`): tela extra em `EXTRAS`, sem nível nem acertos. `addStar()` conta as estrelas em `store` (`album.won`), que não zera junto com os acertos. As figurinhas abrem em ordem, então página nova entra sempre no fim.
  - `rpg` (Aventura das Palavras) fica em `rpg.js`: `window.criarRPG(kit)` recebe as utilidades do `index.html`. Mapa em trilha, batalhas e chefão em pixel art desenhado no código (`ART`), mundos em `WORLDS` (floresta, fundo do mar e castelo; cada um com cenário, textos, fases e, se quiser, palavras próprias em `words`), progresso por nível em `store` (`rpg`): um número só, com quantas batalhas já foram vencidas somando os mundos em ordem. Por isso, mundo novo entra sempre no fim da lista. Evite emojis mais novos que o Unicode 13, que não aparecem em celulares antigos. As letras e opções das perguntas vêm de `letra.spots`/`letra.options`, que não juntam letras de som parecido no Fácil e no Médio.
- O teclado é global: `Esc` volta uma tela (do jogo para o assunto, e dele para o início; `go()` e `goBack()` cuidam do histórico do navegador), `Enter` vai para a próxima rodada quando o jogo acabou, e o resto é repassado para `impl.key(e)`.

## Convenções
- Todo o texto da interface e os comentários são em português, com linguagem simples para crianças.
- Para esconder elementos, use o atributo `hidden`. A regra `[hidden] { display: none !important; }` no **fim** do CSS garante que ele vença classes com `display: flex`/`grid`. Não remova essa regra nem a mova para cima.
- Todo jogo precisa de níveis Fácil/Médio/Difícil, funcionar no toque (teclado na tela) e no teclado físico, e caber em telas de celular (~360px).
- Palavras cruzadas: a grade é gerada a partir do `BANK` (`layout()`/`build()`). Os cruzamentos exigem letra idêntica (com acento). A criança digita sem acento e os acentos aparecem quando a palavra fica certa.
- Caça-palavras: a grade usa letras sem acento. A seleção é por arrasto (pointer events, com `touch-action: none` na grade) ou por dois toques (primeira e última letra). As marcações são linhas num SVG por baixo das letras.

## PWA / offline
- `sw.js`: a página e os `.js` são buscados na rede primeiro (as atualizações chegam sozinhas) e o resto vem primeiro do cache. Ao adicionar arquivos novos (imagens, sons, JS separado), inclua-os em `FILES` e aumente `VERSION`.
- Ícones: edite `icons/icon.svg` / `icons/icon-maskable.svg` e gere os PNGs com `magick -background none -density 300 icons/icon.svg -resize 512x512 icons/icon-512.png` (e o mesmo para 192, maskable 512 e apple-touch 180).

## App Android (`android/`)
App "Caderninho Infantil", só para uso em casa: vira a tela inicial do tablet, abre só os apps e sites liberados, limita o tempo e pede contas. Não faz parte do site (`.vercelignore`). Java puro, sem bibliotecas; instalação e uso em `android/README.md`.
- `Regras.java` não depende do Android (contas, tempo, endereços, senha) e tem testes em `src/test`. `Tablet.java` cuida das travas: no modo firme o app é dono do aparelho (lock task); no simples, a `Vigia` traz a criança de volta.
- O navegador de dentro do app não tem `speechSynthesis`: o app oferece `window.CaderninhoVoz` (`falar(texto, ritmo)`, `parar()`) e o `Speech` do `index.html` usa essa voz.
- A chave que assina o app **nunca** entra no repositório, que é público. Toda versão nova precisa da mesma chave e de `versionCode` maior.
- `.github/workflows/android.yml` compila e roda `android/testes/tablet.py` num tablet simulado.

## Testes
Ficam em `testes/` (Node + jsdom) e não fazem parte do site (`.vercelignore`). Para rodar: `cd testes && npm install && npm test`. O GitHub também roda em cada pull request e em cada push na `main` (`.github/workflows/testes.yml`).

- `todo-jogo.js`: o que vale para todo jogo de `GAMES`, nos três níveis (abrir, toques e teclas à toa, ganhar no toque e no teclado, perder, estrela, próxima rodada). Jogo novo entra sozinho.
- `jogadores.js`: ensina os testes a jogar. **Todo jogo novo precisa de uma entrada aqui** (o começo do arquivo explica); sem ela, o teste do jogo falha e avisa.
- `site.test.js`: menu, voltar, álbum, progresso da Aventura, regras das listas de palavras, cores nos 3 blocos e arquivos do `sw.js`.
- `caderninho.js`: abre o `index.html` com relógio, som e voz de mentira. O sorteio é sempre o mesmo; `SEMENTE=123 npm test` muda.
- O jsdom não desenha a tela: tamanho, cores e se cabe no celular ainda precisam ser conferidos no navegador.
