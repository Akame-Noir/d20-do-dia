# Changelog

## v1.1.0 (2026-12-26)
- Redesign completo na estética **Marathon (Graphic Realism)**: tipografia condensada (`Barlow Condensed` + `JetBrains Mono`), HUD técnico e 4 paletas (`UESC Volt`, `Shell Cobalt`, `Runner Signal`, `Archive Mono`) integradas também ao dado D20 3D e ao card de compartilhamento.
- Remoção do Modo Teste e do botão temporário de teste, substituídos pelo seletor **Rolagem diária** (1x/dia com frase e Codex) e **Modo livre** (rolagens livres exibindo somente o número).
- Transformação da aba Faces em **Codex**: removido o sorteio manual de frases; agora cada face exibe as frases já conquistadas por RNG e mantém as bloqueadas borradas com ícone de cadeado, migrando automaticamente o progresso salvo anteriormente.
- Bump de cache do Service Worker para `d20-do-dia-v1.1.0`.

## v1.0.1 (2026-12-25)
- Dado 3D passa a parar exatamente no ponto final do trajeto, lendo a face natural voltada para a câmera sem trocar o número no final.
- Trava diária real (1 rolagem por dia) ativada por padrão com botão temporário de teste.

## v1.0.0 (2026-12-25)
- Lançamento inicial do **D20 do Dia** com dado 3D em Three.js, física de quique nas bordas, 400 frases únicas e estrutura PWA para Cloudflare Workers.
