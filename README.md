# Protocolo D20 — v4.3.0

PWA mobile-first e desktop-responsive de rolagem D20 3D + campanha Roguelike de 30 setores inspirada em *Marathon*, rodando em **Cloudflare Workers + Cloudflare D1**.

## Destaques da v4.3.0
- **Banner de Desafio de Durandal na Tela Inicial** (`Diário` e `Livre`) com sprite oficial de Durandal e status ao vivo do prêmio único.
- **Título Exclusivo World First (`//:DEICIDA`)** com trava atômica no D1 (`world_first_claims`) garantindo apenas 1 portador permanente.
- **Anúncio do Campeão ao Vivo** via `GET /api/world-first`, exibindo `@NICK` na tela inicial assim que Durandal Fase 2 for derrotado pela primeira vez.
- **Durandal 2 Fases ("Ascensão Rampante")**, trilha sonora dinâmica Web Audio (Fase 1 e Fase 2), SFX dedicados por ataque e animação exclusiva do **Colapso Rampante**.

## Deploy
Conectado via GitHub (`Akame-Noir/d20-do-dia`, branch `main`) ao Worker `d20-do-dia` e banco D1 `d20-do-dia-db` (`wrangler.jsonc` com `keep_vars: true`).
