# D20 do Dia

Aplicativo web mobile-first (PWA) com estética **Graphic Realism (Marathon)** hospedado no **Cloudflare Workers + Cloudflare D1**. Combine uma rolagem diária de D20 em 3D, um **Codex** colecionável de 400 frases, **Modo Livre** e sincronização segura na nuvem entre celular e PC.

## Recursos principais
- **Estética Marathon (Graphic Realism):** tipografia condensada industrial (`Barlow Condensed` + `JetBrains Mono`), 4 paletas (`UESC Volt`, `Shell Cobalt`, `Runner Signal`, `Archive Mono`) integradas ao dado 3D e ao card PNG.
- **Rolagem diária + Modo livre:** 1 rolagem por dia com RNG no Codex ou rolagens livres exibindo apenas o número.
- **Codex de 400 frases (20 por face):** frases conquistadas visíveis e bloqueadas borradas com cadeado.
- **Conta segura (`nick + senha`) + Cloud Sync (Cloudflare D1):** senhas com hash `PBKDF2-SHA256` (100k iterações + salt único), sessão em cookie `HttpOnly; Secure` assinado via `HMAC-SHA256`, proteção anti força bruta (rate limit) e código de recuperação único `UESC-XXXX-XXXX`.

## Configuração do Cloudflare D1 (Sincronização na Nuvem)
1. No painel do Cloudflare, vá em **Storage & Databases → D1 SQL database → Create Database**, crie `d20-do-dia-db` e copie o **Database ID**.
2. Em `wrangler.jsonc`, descomente o bloco `d1_databases` e cole seu `database_id` (o `worker.js` cria as tabelas SQL automaticamente no primeiro acesso).
3. No Worker `d20-do-dia`, abra **Settings → Variables and Secrets → Add**, selecione **Secret**, nome `SESSION_SECRET` e defina uma chave longa aleatória (mín. 16 caracteres).

Veja o histórico de versões em [CHANGELOG.md](./CHANGELOG.md).
