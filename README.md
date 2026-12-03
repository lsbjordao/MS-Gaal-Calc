# AGLA Calculator · Calculadora GAAL

PWA de Geometria Analítica e Álgebra Linear, sem dependências, preparado para a Microsoft Store.
Cópia enxuta de `calculadora-gaal`, sem o seletor de exercícios e com interface em português e inglês.

## Acesso online

A calculadora está disponível em <https://lsbjordao.github.io/MS-Gaal-Calc/>.
Cada atualização enviada à branch `main` é publicada automaticamente pelo GitHub Pages.

## Idioma

- Seletor **PT · EN** no canto superior direito. A escolha fica salva em `localStorage` (`gaal-lang-v1`). Ao trocar, a página recarrega e mantém o modo, a operação e os dados digitados.
- Sem escolha salva, o app usa português quando o sistema está em português e inglês nos demais casos.
- Nome exibido: **AGLA Calculator** (EN) e **Calculadora GAAL** (PT). O `manifest.webmanifest` usa o nome em inglês.
- Os motores de cálculo (`src/*.js`) continuam escrevendo em português. A tradução acontece só na apresentação: `src/i18n.js` passa cada texto exibido por `tr()`, que consulta `src/i18n-en.js` (frases exatas e modelos com lacunas `{0}`, `{1}`…).
- **Ao criar ou alterar uma mensagem em português**, acrescente a frase correspondente em `src/i18n-en.js`. Sem ela, o texto aparece em português também na interface em inglês. `tests/i18n.test.mjs` verifica as lacunas e os rótulos dos modos.

## Busca

A busca (Ctrl+K) aceita termos em PT e EN. As palavras-chave dos exercícios removidos foram mantidas em `src/operation-search.js` (`exerciseTerms`), sem enunciados nem números de questão, para que continuem levando às operações certas.

## Desenvolvimento

```bash
npm start   # http://localhost:8000
npm test
```

Ao publicar uma nova versão, troque o nome do cache em `sw.js` (`agla-shell-vX.Y.Z`) e inclua nele qualquer arquivo novo.

`?mode=<modo>` abre o app direto num modo (por exemplo `?mode=matrices`). Os `shortcuts` do manifest usam esse parâmetro. As capturas do manifest ficam em `assets/screenshots/` (wide 1280×800, narrow 540×960, interface em inglês). Se a interface mudar, refaça as capturas.

## Publicação na Microsoft Store

1. Publique o site em HTTPS, por exemplo no GitHub Pages (`.nojekyll` já está incluído).
2. A URL da política de privacidade é `<site>/privacy.html`.
3. Em <https://www.pwabuilder.com>, informe a URL, confira o relatório do manifest e gere o pacote **Windows**. Use o Package ID, o Publisher e o Publisher display name do Partner Center.
4. No Partner Center, reserve o nome **AGLA Calculator**. Opcionalmente, crie a listagem em pt-BR como "Calculadora GAAL". Depois envie o `.msixbundle` gerado, com capturas de tela, descrição e categoria Educação.
