# Protocolo D20

Aplicativo web mobile-first (PWA) com estética **Graphic Realism (Marathon)** hospedado no **Cloudflare Workers + Cloudflare D1**. Combina um dado D20 3D físico interativo, **2 rolagens diárias de 12 em 12 horas**, um **Codex** colecionável de 400 frases táticas para a vida real, **Modo Livre**, trilha sonora ambiente sintetizada e sincronização segura na nuvem entre celular e PC.

## Recursos principais
- **Skins 3D do D20 desbloqueáveis pelo Codex (Carbono Tático, Cristal Criogênico, Obsidiana & Ouro e Singularidade Glitch) + Estética Marathon (Graphic Realism) com 8 paletas:** tipografia industrial (`Barlow Condensed` + `JetBrains Mono`), efeitos de glitch reativos à cor do tema, scanlines sutis, decodificação de texto no resultado e 8 temas sincronizados com a UI, o dado 3D e o card PNG (`UESC Volt`, `Shell Cobalt`, `Runner Signal`, `Archive Mono`, `Tau Ceti Cyan`, `Glitch Magenta`, `MIDA Amber` e `UESC Lab`).
- **Dado D20 3D com física real:** arraste, sacuda para carregar impulso (com teto de força) e arremesse nas bordas da arena com quiques reais e leitura natural da face final.
- **Ciclo diário de 12h (2x/dia) + Modo Livre:** resets fixos às **00:00** e **12:00** com cronômetro ao vivo e liberação automática; além de um **Modo Livre** para rolagens ilimitadas exibindo apenas o número.
- **Codex de 400 frases (20 por face) com RNG sem repetição:** frases reescritas na estética Marathon aplicadas ao dia a dia; cada face sorteia apenas frases inéditas até completar `20/20`, mantendo as ainda não coletadas borradas com cadeado.
- **Áudio cibernético + trilha ambiente nativa:** efeitos sintetizados via Web Audio API para carga, arremesso, impacto cerâmico, chiado discreto nos menus e travamento (com assinaturas distintas para crítico 20 e falha 1), além de trilha ambiente Marathon contínua com fade-in suave de 3,5s, controle de volume e botão de mute em **CONFIG**.
- **Conta segura (`nick + senha`) + Cloud Sync (Cloudflare D1):** senhas com hash `PBKDF2-SHA256` (100k iterações + salt único), sessão em cookie `HttpOnly; Secure` assinado via `HMAC-SHA256`, rate limit anti força bruta e código de recuperação único `UESC-XXXX-XXXX`.

- **Painel ADM + Anti-Cheat no servidor:** controle de rolagens por relógio do servidor (`UTC-3`), bloqueio de injeção no `localStorage`, ranking geral de jogadores (`X/400`), auditoria de alertas suspeitos, remoção de frases específicas, reset de Codex e exclusão de contas via `/admin` ou botão **ADM**.

## Configuração do Cloudflare D1 (Sincronização na Nuvem)
1. No painel do Cloudflare, vá em **Storage & Databases → D1 SQL database → Create Database**, crie `d20-do-dia-db` e copie o **Database ID**.
2. Em `wrangler.jsonc`, verifique o bloco `d1_databases` com `binding: "DB"` e o seu `database_id` (o `worker.js` cria as tabelas SQL automaticamente no primeiro acesso).
3. No Worker `d20-do-dia`, abra **Settings → Variables and Secrets → Add**, adicione:
   - **Secret** `SESSION_SECRET`: chave longa aleatória (mín. 16 caracteres).
   - **Text/Secret** `ADMIN_NICKS`: seu nick de administrador (ex.: `Akame`) para liberar o botão **ADM** e a rota `/admin`.
   - Clique em **Deploy**.

## Estrutura do projeto
- `worker.js` — backend Cloudflare Workers (rotas `/api/auth/*`, `/api/sync` e entrega de assets estáticos).
- `wrangler.jsonc` — configuração do Worker e binding do banco Cloudflare D1 (`DB`).
- `public/index.html`, `public/manifest.json`, `public/sw.js`, `public/icon.svg` — shell PWA e Service Worker.
- `public/css/01-main.css` — temas Marathon (8 paletas), layout mobile-first e efeitos de glitch/animações.
- `public/js/01-messages.js` — banco com 400 frases táticas (20 por face).
- `public/js/02-dice3d.js` — motor 3D em Three.js com física de sacudida e quique nas bordas.
- `public/js/03-app.js` — lógica do ciclo 12h, RNG sem repetição, Codex, áudio Web Audio API, trilha ambiente e sync em nuvem.

Veja o histórico completo de versões em [CHANGELOG.md](./CHANGELOG.md).
