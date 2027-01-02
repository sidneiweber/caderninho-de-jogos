# Caderninho de Jogos

Jogos educativos em português para crianças em fase de alfabetização: forca, monte a palavra, complete a sílaba, ditado falado, contas divertidas, palavras cruzadas, jogo da memória, caça-palavras, qual é a letra?, monte a frase, rima com quê?, mercadinho (compras com dinheiro de real), leia e descubra, que horas são?, qual é o certo?, trenzinho do alfabeto, conte as sílabas, monte o número, quem é maior?, que número falta?, que forma é essa?, grupos iguais (tabuada), leve o bichinho até a casa (primeiros passos em programação), complete o padrão, trem da memória, espelho, apague as luzes, sudoku de figuras, toque a música (teclado que ensina cantigas) e Aventura das Palavras (um RPG com três mundos, batalhas e chefões). São 30 jogos, separados por assunto na tela inicial (Aventura, Português, Matemática, Lógica e Música), e todos têm níveis Fácil, Médio e Difícil. Há também o Tocar livre, um teclado de teclas grandes para os menores, sem certo nem errado. As estrelas ganhas em qualquer jogo abrem figurinhas no álbum.

**No ar:** https://caderninho-de-jogos.vercel.app

Funciona no navegador do computador, do tablet e do celular. Pode ser instalado como app e roda sem internet.

## Rodar localmente

Não precisa instalar nada. Abra o `index.html` no navegador.

Para testar o modo app (PWA/offline), sirva a pasta por HTTP:

```sh
python3 -m http.server 8000
# abra http://localhost:8000
```

## Testes

Os testes jogam todos os jogos, nos três níveis. Rodam sozinhos no GitHub a cada mudança. No computador (precisa do Node 22 ou mais novo):

```sh
cd testes
npm install
npm test
```

## Publicar na Vercel

O site é estático e não precisa de build.

- **Pelo site:** em vercel.com → *Add New → Project*, importe este repositório do GitHub. Framework: *Other*. Deixe o comando de build vazio. A cada `git push` sai um deploy novo.
- **Pela linha de comando:** `npx vercel` (faz login na primeira vez) e depois `npx vercel --prod`.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `index.html` | O menu e todos os jogos menos o RPG (HTML, CSS e JS num arquivo só) |
| `rpg.js` | O RPG Aventura das Palavras, carregado pelo `index.html` |
| `manifest.webmanifest` | Nome, cores e ícones do app instalável |
| `sw.js` | Service worker, que faz o app funcionar offline |
| `icons/` | Ícones do app (os `.svg` são a fonte; os `.png` são gerados a partir deles) |
| `vercel.json` | Cabeçalhos de cache e segurança na Vercel |
| `CLAUDE.md` | Guia do código e das convenções do projeto |
| `testes/` | Testes automáticos (não vão para o site) |
