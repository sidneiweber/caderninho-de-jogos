# Caderninho de Jogos

Jogos educativos em português para crianças em fase de alfabetização: forca, monte a palavra, complete a sílaba, ditado falado, contas divertidas, palavras cruzadas, jogo da memória e caça-palavras. Todos têm níveis Fácil, Médio e Difícil.

**No ar:** https://caderninho-de-jogos.vercel.app

Funciona no navegador do computador, do tablet e do celular. Pode ser instalado como app e roda sem internet.

## Rodar localmente

Não precisa instalar nada. Abra o `index.html` no navegador.

Para testar o modo app (PWA/offline), sirva a pasta por HTTP:

```sh
python3 -m http.server 8000
# abra http://localhost:8000
```

## Publicar na Vercel

O site é estático e não precisa de build.

- **Pelo site:** em vercel.com → *Add New → Project*, importe este repositório do GitHub. Framework: *Other*. Deixe o comando de build vazio. A cada `git push` sai um deploy novo.
- **Pela linha de comando:** `npx vercel` (faz login na primeira vez) e depois `npx vercel --prod`.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `index.html` | Todos os jogos (HTML, CSS e JS num arquivo só) |
| `manifest.webmanifest` | Nome, cores e ícones do app instalável |
| `sw.js` | Service worker, que faz o app funcionar offline |
| `icons/` | Ícones do app (o `.svg` é a fonte; os `.png` são gerados a partir dele) |
| `vercel.json` | Cabeçalhos de cache e segurança na Vercel |
