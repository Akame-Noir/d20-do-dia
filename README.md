# D20 do Dia

Aplicativo web mobile-first (PWA) minimalista hospedado no **Cloudflare Workers**. A proposta é um ritual rápido e diário: abrir no celular, lançar um **D20 3D fosco** (arrastando, sacudindo para ganhar força e quicando nas bordas) e receber uma mensagem sorteada para o dia.

## Recursos principais
- **Dado D20 3D real (Three.js):** 20 faces numeradas ao vivo, visual fosco minimalista e física com quique nas 4 bordas da arena. O dado para exatamente onde termina o trajeto, mantendo a face natural voltada para a tela.
- **Mecânica de força limitada:** quanto mais você sacode antes de soltar, mais forte o lançamento — com teto rígido em `100%` para evitar quebras na física.
- **400 frases únicas com RNG:** banco com 20 frases exclusivas para cada número (`1` a `20`) e sorteio anti-repetição.
- **Trava de 1 rolagem por dia:** ativa por padrão, com contagem regressiva até a meia-noite e botão temporário de teste (`Liberar rolagem de teste`) para validação antes da versão final.
- **4 temas foscos:** `Grafite`, `Ardósia`, `Areia` e `Papel` (modo claro), histórico filtrado por faixa, coleção das 20 faces e gerador de card PNG.

## Estrutura do projeto
```text
d20-do-dia/
├── README.md
├── CHANGELOG.md
├── wrangler.jsonc
├── worker.js
└── public/
    ├── index.html
    ├── manifest.json
    ├── sw.js
    ├── icon.svg
    ├── css/
    │   └── 01-main.css
    └── js/
        ├── 01-messages.js
        ├── 02-dice3d.js
        └── 03-app.js
```

## Deploy no Cloudflare Workers (via GitHub)
1. Suba o conteúdo da pasta `d20-do-dia/` para um repositório no GitHub.
2. No painel do Cloudflare, acesse **Workers & Pages → Create → Import a repository**.
3. Selecione o repositório, mantenha **Build command** vazio e **Deploy command** como `npx wrangler deploy`.
4. Abra o endereço `.workers.dev` no celular e use **Adicionar à tela inicial** para instalar como PWA em tela cheia.

## Histórico de versões
Consulte o arquivo [CHANGELOG.md](./CHANGELOG.md).
