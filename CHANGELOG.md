# Changelog

## v1.2.0 (2026-12-26)
- Adicionada autenticação segura (`nick + senha`) e sincronização automática na nuvem entre celular e PC usando **Cloudflare D1** diretamente no `worker.js`.
- Segurança no servidor: hash `PBKDF2-SHA256` (100.000 iterações + salt aleatório), cookie de sessão `HttpOnly; Secure; SameSite=Lax` assinado com `HMAC-SHA256`, proteção contra força bruta (limite de 5 tentativas/15 min) e código de recuperação único `UESC-XXXX-XXXX`.
- Migração e merge automático do histórico e do Codex locais ao criar conta ou entrar em outro dispositivo, sem perder progresso.
- Tela **Conta // Cloud Sync** na estética Marathon acessível direto da barra superior e bypass de cache para `/api/*` no Service Worker (`v1.2.0`).

## v1.1.0 (2026-12-26)
- Redesign completo na estética **Marathon (Graphic Realism)** com 4 paletas (`UESC Volt`, `Shell Cobalt`, `Runner Signal`, `Archive Mono`) e dado D20 3D atualizado.
- Substituição do Modo Teste por **Rolagem diária** (1x/dia) e **Modo livre** (somente número).
- Aba Faces transformada em **Codex** com frases desbloqueadas e bloqueadas borradas com cadeado.

## v1.0.1 (2026-12-25)
- Dado 3D para exatamente no ponto final do trajeto lendo a face natural voltada para a câmera.

## v1.0.0 (2026-12-25)
- Lançamento inicial do **D20 do Dia** com D20 3D, física de quique e 400 frases únicas.
