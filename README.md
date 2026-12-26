# D20 do Dia

Aplicativo web mobile-first (PWA) com estética **Graphic Realism (Marathon)** hospedado no **Cloudflare Workers**. Combine um ritual diário de rolagem de D20 em 3D com um **Codex** colecionável de 400 frases e um **Modo Livre** para rolar o dado sempre que quiser.

## Recursos principais
- **Estética Marathon (Graphic Realism):** tipografia condensada industrial (`Barlow Condensed` + `JetBrains Mono`), grid técnico, bordas secas e 4 paletas (`UESC Volt`, `Shell Cobalt`, `Runner Signal` e `Archive Mono`) aplicadas na interface e no dado 3D.
- **Dois modos de jogo:**
  - **Rolagem diária:** 1 rolagem por dia com contagem regressiva, frase sorteada via RNG e desbloqueio permanente no Codex.
  - **Modo livre:** rolagens ilimitadas do D20 3D exibindo apenas o número sorteado (sem frases e sem afetar o Codex).
- **Codex de 400 frases (20 por face):** ao tocar em qualquer face (`1` a `20`), as frases já conquistadas aparecem desbloqueadas enquanto as não obtidas permanecem borradas com cadeado.
- **Dado D20 3D com física real:** arraste, sacuda para carregar impulso (teto 100%), quique nas 4 bordas e parada natural exatamente onde o trajeto termina.

## Deploy no Cloudflare Workers (via GitHub)
1. Suba os arquivos da raiz deste projeto para um repositório no GitHub.
2. No Cloudflare, vá em **Workers & Pages → Create → Import a repository**.
3. Mantenha **Build command** vazio e **Deploy command** como `npx wrangler deploy`.
4. Abra a URL `.workers.dev` no celular e toque em **Adicionar à tela inicial**.

Veja o histórico de versões em [CHANGELOG.md](./CHANGELOG.md).
