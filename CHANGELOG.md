# Changelog

## v1.0.1 (2026-12-25)
- Dado 3D agora permanece exatamente no ponto onde termina o trajeto do lançamento, sem ser puxado de volta ao centro da tela.
- Resultado passa a ler diretamente a face natural voltada para a câmera ao parar, eliminando qualquer troca de número no final da animação.
- Trava diária real (1 rolagem por dia) ativada por padrão, mantendo o botão temporário `Liberar rolagem de teste` para validação antes da remoção na versão final.
- Atualização do `README.md` com documentação completa para o repositório no GitHub e bump de cache do Service Worker (`v1.0.1`).

## v1.0.0 (2026-12-25)
- Lançamento inicial do **D20 do Dia** com visual fosco minimalista e 4 temas (`Grafite`, `Ardósia`, `Areia`, `Papel`).
- Dado D20 3D em Three.js com 20 faces numeradas ao vivo, mecânica de arrastar/sacudir com limite de força (cap 100%) e física de quique nas bordas da arena.
- Banco com 400 frases únicas (20 por número de 1 a 20) com sorteio RNG anti-repetição.
- Histórico com filtro por faixa, coleção das 20 faces, card PNG para compartilhar e estrutura pronta para PWA no Cloudflare Workers.
