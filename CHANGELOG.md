## v5.3.1
- **Título `INFINITO +1` Restrito ao Modo Infinito:** Criado contador exclusivo `infinitySupremeKills` (front-end + Worker D1) para que os 100 chefes supremos (Durandal, Tycho ou W'rkncacnter) só contem depois que o jogador entrar no Modo Infinito (pós-W'rkncacnter).
- **Artes Dinâmicas do Painel Lateral por Chefe & Fase:** Substituída a arte fixa do Durandal no card tático lateral por artes SVG exclusivas, paletas, telemetria e citações corretas para cada chefe e fase (**Tycho F1/F2**, **W'rkncacnter F1/F2/F3 Vulto Preto**, **Eco de Durandal**, **Durandal Ômega**, **Durandal F1/F2** e **Super Chefes**), além de corrigir o contador visual `WIPE FINAL: X/2` vs `X/3`.

## v5.3.0
- **14 Novas Cartas para Todos os Modos (78 cartas no total):** 6 novas cartas de draft/VOID (`Recoil Quântico`, `Quebrador de Égide`, `Surto Abissal`, `Overdrive Neon`, `Escudo Cronal`, `Catalisador de Caos`), 4 novas Relíquias de Chefe (`Núcleo Inquisitorial`, `Coração do VOID`, `Protocolo Ômega`, `Manto do Vulto`) e 4 novas Prismáticas D100/Infinito (`Quebrador do Infinito`, `Motor do Eclipse`, `Bastião Eterno`, `Cataclismo do VOID`).
- **Escalada Real dos Chefes no Modo Infinito (`∞ CAOS NV. X`):** Cada chefe derrotado no Infinito eleva exponencialmente o HP, soma +1 carga extra de Armadura Invulnerável a cada 3 níveis, aumenta o dano dos golpes (`+1V` a cada 2 níveis), ativa Regeneração do Infinito (`+2%` a `+8%` HP sem Crítico 18+/D100) e aperta gradualmente o teto de dano por turno.
- **Título `INFINITO +1` Atualizado para 100 Chefes Supremos:** Requisito atualizado de 50 para **100 chefes supremos** (Durandal verdadeiro, Tycho ou W'rkncacnter) no Cloudflare Worker, no Perfil e na descrição da skin `D20 INFINITO +1`.

## v5.2.4
- **Aviso de Notificação Restrito a Diário e Livre:** Banner do VOID/Durandal agora força ocultação (`.is-hidden`) ao entrar nas abas Roguelike e Perfil.
- **Skins de Dados Centralizadas no Perfil:** Movidas todas as skins do D20 (Codex + Loja de Créditos) e adicionadas 4 skins exclusivas desbloqueadas por Títulos (`//:DEICIDA`, `CRYO RUNNER`, `ARAUTO/PRIMOGÊNITO DO VOID`, `INFINITO +1`) diretamente na aba **Perfil** com renderização 3D própria.
- **Loja de Créditos Recalibrada (2×):** Todos os 16 itens da loja tiveram o custo em Créditos UESC dobrado no front-end e no Cloudflare Worker.

## v5.2.1
- **Ecos de Durandal a cada 10 rodadas:** Intervalo de aparição dos Ecos no VOID (200+) ajustado de a cada 6 para a cada 10 rodadas, dando mais respiro estratégico na caça ao W'rkncacnter.
- **Novo Título `INFINITO +1`:** Desbloqueado ao derrotar **50 chefes supremos** (Durandal verdadeiro, Tycho ou W'rkncacnter), exibido no Perfil e no Top 10 com badge prismática dourada/violeta.
- **Correção de Equipar Títulos (Worker):** Garantido suporte completo a `PrimogenitoVoid` e `InfinitoMaisUm` na rota `/api/roguelike/shop/equip`.

## v5.2.0
- **World First `[PRIMOGÊNITO DO VOID]`:** Título exclusivo no servidor (`void_entity_first_kill` no D1) para o 1º Runner a derrotar W'rkncacnter, exibido logo abaixo do aviso do VOID no menu.
- **Defesa Invulnerável (0 Dano até Quebrar):** **Tycho** (`Firewall Inquisitorial`), **Durandal Ômega R300** (`Égide Rampante`) e **W'rkncacnter** (`Véu do Horizonte`) bloqueiam 100% do dano de HP até a armadura ser quebrada com Críticos, Parry, Faces Invertidas ou D100.
- **Animações Únicas de Ataques & Reequilíbrio:** Cada ataque de chefe agora dispara um efeito cinematográfico próprio na arena; HP escala progressivamente com a build e a rodada.
- **Pós-W'rkncacnter — Batalha Infinita & Dados Sem Cap:** Salva a run e abre escolha entre **Encerrar com Honra** ou **Batalha Infinita** (remove 100% do cap de dados na mesa + chefes em ordem aleatória em puro caos crescente).

## v5.1.0
- **Músicas Temas Dinâmicas por Fase:** Trilha Web Audio API exclusiva para **Tycho** (Fase 1 `132 BPM` · Fase 2 `152 BPM`) e **W'rkncacnter** (Fase 1 `118 BPM` · Fase 2 `144 BPM` · Fase 3 Vulto Preto `170 BPM` apocalíptico), mudando em tempo real a cada transformação.
- **Tycho // IA Inquisidora (2 Fases):** Fase 2 (*Sobrecarga Inquisitorial*) com nova sprite agressiva (`tycho-phase2.png`), +65% HP, Sentença de Inquisição `-30%`, corrosão de escudo e ataque exclusivo **Feixe Inquisitorial**.
- **W'rkncacnter // Entidade do VOID (3 Fases + Vulto Preto):** Fase 2 (*Fenda de Antimatéria*, `wrkncacnter-phase2.png`) com Horizonte permanente, Dreno Cósmico e Singularidade Abissal; Fase 3 (**Vulto Preto**, `wrkncacnter-phase3.png`) reunindo **todas as habilidades do jogo** (cap de dano 20%/turno, Barreira Turno 1, Regeneração +6%, Sentença de Inquisição, Horizonte de Eventos, Dreno Abissal e **Eclipse Onipotente**).
- **Animações Avançadas de Sprites:** Levitação, varredura, sobrecarga, tempestade cósmica e efeito glitch/eclipse abissal para o Vulto Preto.

## v4.3.0 (2026-12-30)

## v5.0.0
- **2 Novos Bosses de Marathon + Artes Oficiais:** **TYCHO // IA INQUISIDORA** (Setor 33 / Rodada 198, Sentença de Inquisição, abre o VOID) e **W'RKNCACNTER // ENTIDADE DO VOID** (Rodada 360+, 2 Fases, Horizonte de Eventos invertido, desbloqueia **`ARAUTO DO VOID`**).
- **6 Biomas com Arena Dinâmica:** `PERIMETER`, `DIRE MARSH`, `OUTPOST ORBITAL`, `CRYO ARCHIVE`, `NÚCLEO TYCHO` e **`THE VOID`**, exibindo `SETOR XX // NOME DA ÁREA` no topo e transformando cores, bordas e aura da arena.
- **10 Novas Cartas:** Eco Binário, Pacto da Singularidade, Vampirismo de Código, Escudo Reativo, Fenda Temporal, Sobrecarga Controlada, Fragmento de Tycho, Protocolo Espelho, Âncora Gravitacional e Colapso Controlado.
- **Nova UX Mobile + Aviso do VOID no Menu:** Botões suspensos rápidos (`⚡ D100`, `🛡 PARRY`, `🩸 SANGUE`) na base da arena e transmissão sombria no menu alertando sobre a entidade que aguarda na infinidade do VOID.

## v4.6.0
- **Fix crítico de Créditos e Loja:** Corrigido `getSession is not defined` nas 4 rotas de economia do `worker.js` e o erro `res.economy` em `equipTitle` (`04-roguelike.js`).
- **Contador de Durandals derrotados + 4 novos títulos:** `EXTERMINADOR DE IA` (5 Durandals), `ARQUITETO DO CAOS` (100B pts), `ALÉM DO ABISMO` (Rodada 300) e `SANGUE FRIO` (Setor 25 sem comprar escudo na loja).
- **Modo Infinito Pós-Durandal:** Derrotar Durandal agora libera a continuação da run. Na **Rodada 200+**, **Eco de Durandal** (sprite de código verde flutuante, 1 fase, drop `+120 ₵` & `+2 ◈`, **não** conta para `EXTERMINADOR DE IA`) aparece a cada 6 rodadas. Na **Rodada 300**, **Durandal // Ômega Rampante** (2 fases ultra agressivas) desperta!
- **9 novos itens na loja (preços calibrados):** Skins `D20 Neon Abismo` e `D20 Ouro Deicida`, upgrades permanentes `Núcleo de Vidas`, `Overclock Créditos`, `Slot de Parry`, `Bolsa de Relíquias`, e consumíveis `Cartucho Revive`, `Chave Portátil` e `Recarga D100 Full`.

## v4.5.3
- **Vitória definitiva ao derrotar Durandal:** Matar Durandal no Setor 30 agora encerra a run imediatamente em vitória (`victory_durandal`) para qualquer jogador, exibindo o card dourado/lima de Protocolo Concluído e sincronizando score, créditos, fragmentos e títulos no D1.
- **Morte garantida contra Durandal:** `WIPE FINAL` do Durandal agora ignora cargas de Revive (`emergencyCharges = 0`), impede dano póstumo no mesmo turno e encerra a run imediatamente (`dead_boss`), assim como zerar vidas nos demais ataques do Durandal (`dead_lives`).

## v4.5.2
- **Fix definitivo do World First (`//:DEICIDA`) e `CryoRunner`:** Registro atômico no D1 agora dispara no exato instante em que Durandal cai (mesmo mid-run, sem depender de morrer depois) e sincroniza imediatamente o banner da Home, o Perfil e o Top 10.
- **Retroativo automático para quem já derrotou Durandal:** Migração segura em `worker.js` credita automaticamente o 1º jogador com `rogue_best_round >= 181` (`@Lulcas`) em `world_first_claims`, desbloqueando e equipando `//:DEICIDA` + `CryoRunner` assim que o deploy subir.
- **Títulos visíveis no Top 10:** Layout flex-wrap em `.rlb-nick` garante que `//:DEICIDA` e `CRYO RUNNER` nunca sejam cortados ao lado do `@nick` no placar mobile.

## v4.5.1
- **Sprites exclusivas por chefe:** Super Chefes agora usam a nova sprite dourada/carmesim com lâminas de energia do Laboratório, enquanto o Compilador mantém suas 3 skins oficiais S'pht (Estágios 1, 2 e 3 Apex).
- **Fix de aninhamento do Durandal:** `#rogueDurandalUnit` movido para irmão direto de `#rogueCompilerUnit`, garantindo exibição, hit-shake e pop-up de dano limpos em todos os chefes.

## v4.5.0 — Blindagem Anti-One-Shot em Todos os Chefes, Fix 0/UNDEFINED, Perfil Logado & Cartas D100
- **Blindagem Anti-One-Shot + HP Adaptativo em Todos os Chefes:** Compilador (cap de `45%` / `50%` com D100 ou Execução Orbital), Super Chefes (HP adaptativo `3.5×` a `5.5×` DPS no spawn + cap de `38%` / `48%` por turno) e Durandal (cap de `32%` / `42%` por turno nas duas fases) agora nunca morrem com 1 tapa, exigindo múltiplas rodadas táticas.
- **Correção `TURNO 0/UNDEFINED` nos Super Chefes:** Badge superior agora exibe corretamente `WIPE 0/3` (Super Chefes) ou `WIPE 0/2` (Durandal), mantendo `TURNO X/Y` apenas para o Compilador.
- **Correção da Aba Perfil (Conta Logada):** Corrigida a leitura do `@nick` via `bridge.getNick()` para exibir corretamente a conta conectada e sincronizar títulos desbloqueados.
- **Modal de Cartas D100 Compactado:** Cartas Prismáticas e de Draft ajustadas com tipografia compacta e scroll fluido (`max-height: 92vh`) para mostrar 100% da descrição de todas as 3 cartas sem corte.

## v4.4.0 — Nova Aba Perfil (Vitrine de Títulos) & Correções de Combate/Ranking
- **Nova Aba `Perfil` na Navegação de Modos:** Adicionada fora do Roguelike (`Diário | Livre | Roguelike | Perfil`) para desafogar o menu do Roguelike, exibindo o `@nick`, título equipado atual e todos os títulos disponíveis até o momento (`//:DEICIDA` e `CryoRunner`) com estado bloqueado/desbloqueado e botões de equipar/desequipar.
- **Correção no Equipamento de `//:DEICIDA` (`worker.js`):** A rota `POST /api/roguelike/shop/equip` agora permite equipar e desequipar tanto `//:DEICIDA` quanto `CryoRunner` (antes aceitava apenas `CryoRunner`).
- **Correção no Ranking Top 10 & Banner:** Badge exclusivo `//:DEICIDA` agora aparece ao lado do `@nick` no Top 10, o banner do Durandal preserva o layout CSS Grid sem sobrescrita `flex`, e a animação de Wipe Final teve a chamada duplicada de laser removida com contador dinâmico `0/2`.

## v4.3.4 — World First Contest Hardcore (Fase 1 Mais Letal & Wipe Final Constante)
- **Fase 1 Mais Exigente:** HP de Durandal Fase 1 elevado (`6.8×` DPS base), dano aumentado (`-6` no Duplo D20, `-5` em Parry Orbital/Ataque Direto), e perfuração leve da Chave de Contenção (`-2 vidas`) já na Fase 1.
- **Wipe Final Constante nas 2 Fases:** `wipeMax = 2` desde a Fase 1, maior frequência de `wipe_charge` na Fase 1 e Fase 2, interrupção de carga de Wipe no Durandal restrita a **Crítico 20 natural ou D100**, e `+1 carga` imediata de Wipe quando o jogador perde para **Colapso Rampante** ou **Duplo D20 Hostil (Fase 2)**.

## v4.3.3 — Calibragem Contest World First da Fase 2 de Durandal
- **Transição Mais Tensa:** Cura ao derrotar a Fase 1 reduzida de `+20 vidas` para `+10 vidas` (mantendo `+1 escudo`).
- **Durandal Fase 2 Mais Robusto:** HP da Fase 2 ampliado de `+45%` para `+85%` sobre o HP da Fase 1.
- **Pressão Real do Wipe Final:** A Fase 2 já desperta com `1/2` carga de Wipe Final e maior frequência de `wipe_charge` na roleta de ataques.

## v4.3.2 — Modo Contest World First (Durandal Fase 2 Perfura Chave de Contenção)
- **Colapso Rampante Imparável pela Chave de Contenção:** Na Fase 2 de Durandal (*Ascensão Rampante*), o ataque **☄ Colapso Rampante** ignora totalmente a relíquia **Chave de Contenção**, aplicando integralmente `-7 vidas` e `-1 escudo` se não for bloqueado com D20/Parry/D100.
- **Perfuração Parcial nos Demais Ataques da Fase 2:** Duplo D20 (`-4 vidas`), Parry Orbital (`-3 vidas`) e Ataque Direto (`-3 vidas`) de Durandal Fase 2 agora perfuram parcialmente a Chave de Contenção, evitando imunidade total na corrida pelo título único `//:DEICIDA`.

## v4.3.1 — Destaque Ampliado do Durandal & Texto Limpo no Banner
- **Retrato Maior de Durandal:** Layout em grid responsivo no banner inicial com retrato ampliado (`112×134px` no mobile / `124×142px` no desktop) e aura verde-lima/carmesim mais intensa.
- **Texto Direto e Sem Spoiler:** Removida a frase `"VENHA ATÉ MIM."` do título e removida a menção às 2 fases no subtítulo, preservando a surpresa da Fase 2.
- **Aviso Limpo do Título Único:** Texto simplificado para *"O primeiro jogador a derrotar Durandal conquista o título exclusivo e único //:DEICIDA"* em largura total no mobile.

- **Título Único World First `//:DEICIDA` (Trava Atômica no D1):** tabela `world_first_claims` com chave primária única (`durandal_first_kill`) via `INSERT OR IGNORE` no Cloudflare D1, garantindo que **estritamente o 1º jogador** a derrotar as 2 fases do Durandal no Setor 30 conquiste o título exclusivo `//:DEICIDA` (jogadores seguintes continuam recebendo `CryoRunner`).
- **Banner Inicial de Desafio do Durandal + Anúncio do Campeão:** o alerta nas abas Diário e Livre agora exibe o sprite do **Durandal** desafiando o jogador e consulta `/api/world-first` ao vivo para avisar da vaga única — e assim que alguém vencer primeiro, passa a anunciar automaticamente **`👑 //:DEICIDA CONQUISTADO POR @NICK`**.

## v4.2.1 (2026-12-30)
- **SFX Exclusivos por Ataque do Durandal (`playDurandalSfx`):** cada ação agora tem efeito sonoro próprio (corte metálico de lança, lock-on + impacto do Duplo D20, deflexão cristalina do Parry Orbital, zumbido da Barreira, turbina da Carga de Wipe, despertar da Fase 2, rasgo sísmico do Colapso Rampante e BWAAAM orbital do Wipe Final).
- **Animação Exclusiva para `☄ Colapso Rampante`:** visual próprio com cortes duplos diagonais em X (carmesim/ácido) + ondas de choque sísmicas e tremor da arena, totalmente distinto do feixe orbital do Wipe Final (*Escape Will Make Me God*).
- **Trilhas Fase 1 (140 BPM) e Fase 2 (156 BPM) Mais Sombrias:** mesmo ritmo e gênero, porém transpostas para registros mais graves e ameaçadores (sub-grave profundo, coral dissonante com 2ª menor/trítono e filtro mais fechado).

## v4.2.0 (2026-12-30)
- **DURANDAL FASE 2 — ASCENSÃO RAMPANTE:** ao zerar o HP da Fase 1 do Durandal no Setor 30, o jogador é curado em **+20 Vidas** (+1 Escudo) e o Durandal executa uma animação de despertar, restaurando o HP por completo com **+45% de vida máxima** e assumindo o novo sprite agressivo com asas energéticas carmesim/ácido (`public/assets/durandal-phase2.png`).
- **Novos Ataques & Ritmo da Fase 2:** ataque exclusivo **☄ Colapso Rampante** (`-7 vidas` e `-1 escudo` se perder o Duplo D20), dano amplificado em todos os golpes (`-6` a `-7 vidas`) e carga de **Wipe Final acelerada (`0/2 → 2/2`)**.
- **Nova Trilha Frenética Exclusiva da Fase 2 (`durandal_p2`):** crossfade automático para tema speed-industrial agressivo em **156 BPM** (subindo para **164 BPM** no Wipe Overdrive).

## v4.1.2 (2026-12-30)
- **Sprite Fiel do DURANDAL (Fundo Transparente):** substituído o SVG provisório por sprite de alta definição fiel à estética Marathon (silhueta cibernética esguia e angular, capa/cabos esfarrapados, lança energética verde-ácido, cabeça losango flutuante e coroa de 7 segmentos), descendo sobre a mesa 3D.
- **Compilador S'pht Original com 3 Evoluções:** preservado integralmente o sprite detalhado original do Compilador com evolução visual de Estágio 1 (Base), Estágio 2 (Asas + Orbes) e Estágio 3 (Apex) no jogo e no Laboratório 3D.

## v4.1.1 (2026-12-30)
- **Descida Física na Arena 3D para Compilador, Super Chefes e DURANDAL:** corrigido o gatilho do overlay da arena para que todos os Super Chefes e o **Durandal** (com unidade exclusiva Marathon halftone + halo giratório de 7 segmentos) desçam visualmente sobre a mesa de dados 3D com barra de HP, contador `WIPE X/3` e feixe orbital de laser nas animações de Wipe.

## v4.1.0 (2026-12-30)
- **Trilha Sonora Dinâmica Nativa (1B + 2B + 3A) com Crossfade Automático:**
  - **Roguelike Base (`1B` — Evolução por Zona do Marathon, 112 BPM):** muda automaticamente de textura conforme o setor atual (*Perimeter* S1–S6, *Dire Marsh* S7–S15, *Outpost* S16–S24 e *Cryo Archive* S25–S30).
  - **Combate contra Chefes e Super Chefes (`2B` — Duelo S'pht, 128 BPM):** crossfade automático para tema agressivo em escala menor frígia quando qualquer boss desce na arena, voltando ao tema da zona ao derrotá-lo.
  - **Tema Exclusivo do DURANDAL (`3A` — "Escape Will Make Me God", 140 BPM):** coral sintético sombrio + arpejo ácido veloz em 16 avos; quando o **Wipe Final** chega em `2/3` ou `3/3`, ativa automaticamente o modo **Overdrive** (150 BPM + batida dobrada).
- **Banner do Durandal na Tela Inicial:** exibido exclusivamente nos modos Diário e Livre, ocultando automaticamente ao entrar no Roguelike.

## v4.0.3 (2026-12-30)
- **HP dos Super Chefes e Durandal equilibrado pelo poder real do jogador (`calcSuperBossHp`):** combina o DPS esperado dos dados/cartas/multiplicador da build (60%) com a mediana recente de dano (40%, blindada contra picos isolados de D100), escalando suavemente de ~2,6 turnos no Setor 3 até ~4,4 turnos no Setor 27 e ~5,5 turnos no Durandal (Setor 30).
- **Aviso de Durandal na Tela Inicial:** banner tático estilo Marathon no topo da tela inicial avisando os jogadores que **Durandal aguarda no Setor 30 (Cryo Archive)** para a batalha final, com botão de acesso rápido ao Modo Roguelike.

## v4.0.2 (2026-12-30)
- **Campanha 30 Setores Rebalanceada (`SECTOR_ROUNDS = 6`):** agora cada setor dura 6 rodadas (Setor 30 começa na Rodada 175 e Durandal surge na Rodada 180, com Super Chefes a cada 18 rodadas), tornando a chegada ao Boss Final desafiadora e alcançável.
- **Curva de Custo por Setor com Teto (`1` a `10` vidas):** custo base passa a subir `+1` vida a cada 3 setores (`1 + floor((setor-1)/3)`), chegando a 10 vidas no Setor 30 (6 com redução máxima `-4`), sem forçar acúmulo artificial de vidas.
- **Punição Anti-Acúmulo em 4 Níveis:** `16–20` vidas (`+1` dreno), `21–25` (`+3` dreno, Wipe `+1` face, `-15%` pts), `26–30` (`+5` dreno, Wipe `+2` faces, `-30%` pts) e `31+` (`+8` dreno, Wipe `+3` faces, `-50%` pts e bloqueio de ganho de Escudo).
- **Backend sincronizado (`worker.js`):** cálculo de setor nas recompensas de Créditos/Fragmentos e desbloqueio de `CryoRunner` atualizado para `6 rodadas/setor`.

# Changelog

## [4.0.1] - 2026-12-30
### Polimento Visual 3D, Ícones da Loja UESC & Animação Wipe Final do Durandal
- **Dados 3D Mais Brilhantes (Menos Foscos):** Iluminação especular aprimorada (`keyLight`, `rimLight`, `topGlintLight`) e materiais de alto brilho (`shininess` 115–175) com reflexo metálico/cristalino em todos os dados e nas skins *Durandal* e *Cryo Archive*.
- **Loja UESC com Ícones Táticos SVG:** Cada item da loja agora exibe arte vetorial dedicada estilo *Marathon* em moldura iluminada.
- **Estética Aprimorada do Durandal & Animação de Wipe Final:** Arte detalhada do cavaleiro/halftone + halo 7-segmentos animado e sequência cinematográfica de Wipe Final (`"ESCAPE WILL MAKE ME GOD"`) com raios 3D, feixes orbitais e estilhaçamento do dado (ou bloqueio ciano-dourado quando interceptado).


## [4.0.0] - 2026-12-30
### Campanha de 30 Setores (Marathon), Durandal, Sobrecarga >20 Vidas, Loja UESC & Física 3D Expansiva
- **Sobrecarga de Vidas Punitiva (>20 Vidas):** 16–20 Vidas aplica `+1` dreno; 21–25 Vidas aplica `+3` dreno + Wipe expandido (`+1` face); 26+ Vidas entra em Colapso Biológico (`+5` dreno, Wipe `+2` faces e `−25%` nos pontos) forçando uso do Terminal de Sangue.
- **30 Setores com Mapas de Marathon até o Cryo Archive:** Perimeter (S1–S6), Dire Marsh (S7–S15), Outpost (S16–S24) e Cryo Archive (S25–S30).
- **Super Chefes a cada 3 Setores + Chefe Final DURANDAL (Setor 30):** Sem limite de turnos, com IA de intenções visível (Ataque, Defesa/Barreira, Parry Orbital, Duplo D20 na arena 3D e barra de carga 0/3 → 3/3 do Wipe Final).
- **Economia Equilibrada, Loja UESC & Título Exclusivo CryoRunner:** Créditos UESC (`₵`) com teto de pontuação e Fragmentos Rampantes (`◈`) salvos no D1; nova aba **LOJA** com Skins 3D (*Durandal* e *Cryo Archive*), Upgrades moderados e Consumíveis; título **`CRYO RUNNER`** desbloqueado exclusivamente ao derrotar Durandal no Setor 30 e exibido no Top 10.
- **Arena 3D Expansiva & Correção de Travamento de Dados:** A arena e a câmera 3D expandem automaticamente conforme a quantidade de dados na mão e a separação posicional evita que dados encostem e travem no final da rodada.


## [3.6.0] - 2026-12-29
### Anti-Cheat Tolerante a Oscilação de Rede, Ban/Desban & Auditoria Roguelike no ADM
- **Tolerância a Queda de Internet no Anti-Cheat:** `/api/roguelike/sync-run` agora aceita lacunas de reconexão de até 20 rodadas (`round <= prevRound + 20`) quando o 5G/Wi-Fi oscila no meio da run, registrando apenas um aviso informativo (`ROGUE_RECONNECT_GAP`) sem bloquear o envio legítimo ao Top 10.
- **Banir e Desbanir Membros no Painel ADM:** Novo sistema de moderação (`POST /api/admin/set-ban`, colunas `banned`, `ban_reason`, `banned_at` no D1) com filtro "Banidos", ocultação automática de contas banidas no Top 10, bloqueio de login/sync e botão de 1 clique para desbanir limpando alertas.
- **Auditoria Completa de Runs, Cartas e Jogadas no ADM:** Cada sync da run grava snapshot (setor, multiplicador, deck completo de cartas e últimas 20 jogadas com dados rolados, pontos e eventos), exibido no modal de inspeção do ADM com nome e raridade de cada carta.
- **Edição Completa do Top 10 no ADM:** Corrigido retorno de `rogueBestScore`/`rogueBestRound`/`rogueBestCards` em `GET /api/admin/user` e adicionado campo editável de **Cartas** junto de Pontos e Rodada.


## [3.4.0] - 2026-12-28
### Transformação 3D do D100 Prismático
- **Transformação Irreversível do D20 em D100:** Ativar o D100 trava o botão (sem poder alternar) e dispara uma animação 3D com raios dourados, onda de choque e partículas que transforma o próprio D20 principal no **D100 Prismático** naquela rodada, mantendo o disparo de todos os dados extras e retornando automaticamente ao D20 na rodada seguinte.
- **Faces Nativas 3D no D100:** Removido o sprite flutuante — os números 1 a 100 agora são gravados diretamente nas faces 3D do poliedro prismático com iluminação real e anel orbital dourado.

## [3.3.1] - 2026-12-28
### Correções Críticas
- **Duelo Vigia / Compilador & D100 Destravados:** Corrigido `ReferenceError` na checagem de som (`soundEnabled` → `state.sound`) nos novos efeitos de áudio (`playEnemySlam`, `playDieShatter`, `playD100Burst`) que abortava o spawn do D20 inimigo e do D100 Prismático e travava a rodada do Vigia.
- **Blindagem de Callbacks 3D:** Callbacks de impacto e estilhaçamento protegidos com `try/catch` para nunca interromper a física ou o avanço da run.

## [3.3.0] - 2026-12-28
### Novidades & Polimento 3D
- **D12 com Textura Nativa nas Faces:** Corrigido o D12 3D — números 1 a 12 gravados diretamente nas 12 faces pentagonais com travamento voltado para a câmera.
- **Entrada Explosiva do D20 Inimigo & Destruição do Perdedor:** D20 do Vigia e do Compilador entra com raios 3D, onda de choque e som de trovão, arremessando os dados extras do jogador para fora da mesa; após o comparativo, o dado perdedor estilhaça em fragmentos 3D com som dedicado.
- **D100 Prismático (Drop Exclusivo do Compilador):** Máximo de 1 acumulado por vez (pode ser obtido novamente ao vencer outro Compilador após gastar), com botão de ativação na HUD, combo com todos os dados extras, visual 3D dourado-violeta com anel orbital e vantagens exclusivas (Imunidade a Wipe, Custo Zero de Vida, Perfuração de Barreira do Boss, +1 Escudo em ≥50 e +2 Vidas em ≥85).
- **Faces Caídas no Topo das Cartas:** O modal de escolha de cartas exibe chips limpos apenas com as faces sorteadas na rodada acima das 3 opções.

## [3.2.1] - 2026-12-28
### Melhorias & Polimento
- **Painel de Cartas Translúcido:** Modal de escolha de 1 de 3 cartas no Roguelike agora usa efeito translúcido (vidro fosco) para manter os dados 3D parados visíveis ao fundo.
- **Sincronização Real com a Mesa 3D:** O painel de cartas agora aguarda **todos** os dados lançados (principal, extras D20/D12/D6 e dado inimigo) terminarem de rolar e pararem completamente, com uma pausa de leitura antes de abrir.
- **Produção Limpa:** Removidos os botões internos de simulação da versão de deploy da Cloudflare.

## [3.2.0] - 2026-12-28
### Adicionado (Mesa 3D Caótica Multi-Dados & Dados 3D Inimigos)
- **Aura de Carga ao Sacudir:** Na mesa parada aparece apenas o D20 principal; ao segurar e sacudir com dados extras acumulados, surge um anel de energia + partículas orbitando o D20 indicando os dados prontos para disparar.
- **Explosão 3D Caótica na Mesa:** Ao lançar, todos os dados extras acumulados (**D20 neon-lima**, **D12 ciano** e **D6 âmbar**) são gerados em 3D real na mesa, quicam nas bordas, colidem uns com os outros com faíscas e caem exatamente no número sorteado.
- **Dados 3D de Inimigos na Mesa:** O D20 vermelho do **Vigia da UESC** e o contra-ataque D20 do **Compilador da UESC** agora também entram fisicamente na mesa 3D, quicando e colidindo antes de parar no número sorteado.
- **Simulador Rápido na Aba INFO:** Botão `SIMULAR EXPLOSÃO 3D CAÓTICA` na aba INFO do Roguelike para testar a física multi-dados + dado inimigo na hora.

## [3.1.0] - 2026-12-28
### Adicionado & Melhorado (Evolução do Compilador da UESC)
- **3 Estágios Progressivos do Compilador (Visual + Mecânica):**
  - **Estágio 1 (Base · Setores 1–2):** HP 2,2× dano médio, 2 segmentos de escudo, contra-ataque 1–3 de dano, barreira de 50% no Turno 1.
  - **Estágio 2 (Blindado · Setores 3–4):** HP 2,5× dano médio, 3 segmentos, asas de plasma + orbes no SVG, bloqueia 1 dado extra por turno, contra-ataque 1–4.
  - **Estágio 3 (Apex · Setor 5+):** HP 2,8× dano médio, 3 segmentos + 2 drones que regeneram 10% do HP por turno até quebrar segmentos, coroa mecha + 4 drones no SVG, contra-ataque 2–5, recompensa com Cura Total e Relíquia Apex.
- **Escudo de Núcleo Segmentado:** Trava de fase anti-1-hit com recompensa de **Quebra de Núcleo** (+25% dano no próximo turno + 1 Escudo) e **perfuração crítica (18–20 vaza 30% do excesso)**.
- **Mecânicas Anti-Wipe & Contra-Play:** Intenção visível do boss antes de rolar, **🛡 Parry de Escudo** (anula contra-ataque e reflete 15% do HP restante), **🎲 Reroll Tático de Boss** (1 por luta, relança se D20 ≤ 8), **⚡ Quebra de Carga** (+1 turno na Aniquilação com 20 natural ou quebra de segmento no Turno 2+) e **🛡 Protocolo Último Fôlego** (Escudo 3/3 sobrevive à Aniquilação com 1 Vida + 1 turno de Morte Súbita).

## [3.0.0] - 2026-12-28
### Reformulado — Top 10 Blindado (Temporada 2 + Sessões de Run Assinadas no Servidor)
- **Zera automaticamente todas as pontuações no deploy (Servidor D1 + Navegadores):** Ao subir a v3.0.0, uma migração única zera `rogue_best_score` de todos os usuários no D1, cria a **Temporada #2** e limpa automaticamente todos os caches antigos de `localStorage` nos navegadores dos jogadores.
- **Fim do roubo/cópia de pontuação entre contas:** Cada run agora precisa iniciar no servidor (`POST /api/roguelike/start`) recebendo um `runToken` HMAC assinado vinculado estritamente ao `user_id` da sessão HttpOnly e à temporada ativa.
- **Validação estrita no servidor (`POST /api/roguelike/sync-run`):** O servidor valida titularidade do `runToken`, temporada ativa, progressão monotônica rodada a rodada (`+1` por lance) e consistência de cartas/pontos — bloqueando (`HTTP 403`) tentativas de roubo de token ou manipulação de payload e desativando o endpoint legado `/api/roguelike/score` (`HTTP 410`).
- **Isolamento por conta no navegador:** `localStorage` agora é isolado por nick (`d20_rogue_v5_<nick>`), limpo instantaneamente ao trocar de conta ou sair, e **nunca** faz upload automático de `bestScore` salvo no navegador (o servidor D1 é a única fonte de verdade do recorde).

## [2.8.0] - 2026-12-28
### Melhorado — Rebalanceamento Completo do Chefão Compilador da UESC & HUD Superior
- **Barra superior de destaque no Roguelike (Desktop + Mobile):** Substituído o título grande `PROTOCOLO ROGUELIKE` por uma etiqueta discreta no topo e uma barra tática de alto destaque exibindo **SETOR**, **RODADA**, **MULTIPLICADOR** e **★ PONTOS** diretamente acima da Arena 3D.
- **HP Adaptativo ao Deck e Progresso da Run:** A vida do Compilador agora calcula os dados em mãos (`D20/D12/D6`), sinergias condicionais do deck, média das últimas 5 rodadas, maior hit da run e quantidade de Compiladores já derrotados — impedindo mortes triviais.
- **Barreira S'pht no Turno 1 (Anti-1-Hit):** Limita o dano máximo do Turno 1 a `55%` do HP total do Compilador, garantindo uma batalha tática real de 2 a 3 turnos.
- **Contra-Ataque D20 a cada turno (Turnos 1 e 2):** Se o Compilador sobreviver ao turno, ele lança um D20 próprio na arena causando **1 a 5 de dano na vida** (`1–4: -1`, `5–8: -2`, `9–12: -3`, `13–16: -4`, `17–20: -5`).
- **Ataque Final de Aniquilação no Turno 3 (`COLAPSO S'PHT`):** Se o Compilador não for destruído até o fim do Turno 3, ele dispara um feixe orbital verde-neon e carmesim com tremor na arena e áudio sintetizado, destruindo **todas as vidas** e encerrando a run (`ANIQUILADO PELO COMPILADOR`). Inclui botão `▶ SIMULAR ATAQUE FINAL DO COMPILADOR` na aba `INFO`.

## [2.7.0] - 2026-12-28
### Adicionado
- **Redefinição de Senhas pelo Painel ADM (Individual e Em Massa):**
  - **Por usuário:** No modal de detalhes de qualquer jogador, novo bloco `Segurança // Redefinir Senha do Usuário` (`POST /api/admin/set-password`) para definir a senha desejada (mín. 6 caracteres), limpar bloqueios de tentativas de login e copiar com 1 clique para repassar ao jogador.
  - **Em massa (todos os usuários):** No topo do Painel ADM, nova barra `SENHAS // REDEFINIR TODOS OS USUÁRIOS` (`POST /api/admin/reset-all-passwords`) com confirmação em 2 cliques e botão `COPIAR`, aplicando a senha escolhida com salt único por conta (mantendo a conta ADM protegida).

## [2.6.1] - 2026-12-27
### Melhorado & Blindado
- **Blindagem total do Hard Reset Global:** `POST /api/roguelike/score` agora valida `resetEpoch` contra o banco D1 e bloqueia (HTTP `409`) qualquer pontuação antiga enviada por abas já abertas antes do reset, forçando a limpeza imediata de todas as chaves Roguelike (`v1`–`v4`) no `localStorage`.
- **Botões mais visíveis no celular:** Alvos de toque ampliados (`44px+`), bordas de alto contraste, preenchimento translúcido elevado e tipografia reforçada em todos os botões de ação, sub-abas, Terminal de Sangue e navegação inferior.
- **Layout PC Web responsivo (`>= 860px`):** Container ampliado para `1080px` com grade em **2 colunas** na aba Rolar (Arena 3D + barra de impulso à esquerda e painel Roguelike/Diário ao lado direito), além de grades expandidas em Codex, Estilo e Painel ADM.

## [2.6.0] - 2026-12-27
### Adicionado
- **Hard Reset Global do Rank (ADM — Banco D1 + Navegadores):** Novo botão com confirmação em 2 cliques (`ZERAR RANK GLOBAL`) no Painel ADM e rota `POST /api/admin/reset-all-roguelike`. Zera a pontuação Roguelike de todos os usuários no Cloudflare D1 e grava um carimbo global (`rogue_reset_epoch` na tabela `app_meta`) para limpar automaticamente o recorde antigo em `localStorage` no navegador de todos os jogadores ao abrirem o app, garantindo que apenas pontuações novas entrem no Top 10 daqui em diante.

## [2.5.2] - 2026-12-27
### Corrigido
- **Login, Cadastro e Recuperação de Conta (`JSON inválido.`):** Corrigida a variável `let body = {};` ausente antes do parser JSON em `worker.js`, que disparava `ReferenceError` em modo estrito nas rotas `/api/auth/login`, `/api/auth/register`, `/api/auth/recover`, `/api/roll` e `/api/sync`.

## [2.5.1] - 2026-12-27
### Melhorado
- **Visual fiel do Compilador da UESC (S'pht):** Arte SVG refeita inspirada no Compilador de Marathon, com manto carmesim alongado em coluna/cobra, cabeça cibernética estreita, núcleo peitoral verde neon brilhante e asas de energia verde pulsantes.
- **Duelo do Vigia da UESC mais lento e dramático:** Animação do D20 hostil do Vigia estendida para `4.4s` (giro mais lento e leitura clara antes de sumir) e abertura do draft atrasada para `3.2s` para acompanhar o duelo por completo.
- **Regra punitiva do Vigia:** O duelo compara exclusivamente o **D20 principal** contra o dado do Vigia; em caso de derrota, **somente o dado principal conta nos pontos da rodada** (dados extras anulados) e o jogador sofre **-5 Vidas** de dano direto.

## [2.5.0] - 2026-12-27
### Adicionado
- **Invasões Aleatórias — Sentinelas da UESC:** A partir da Rodada 4 (~18% de chance fora de rodadas de chefe), 3 variantes (`Sentinela Interceptadora`, `Sentinela Parasita` e `Sentinela de Contenção`) invadem a rodada com desafios táticos de 1 turno e recompensas de multiplicador, vida, escudo ou reroll.
- **Chefe de Setor — Vigia da UESC (Duelo D20 vs D20):** Surge no fechamento de Setores ímpares (Rodadas 12, 36, 60...) lançando o próprio D20 vermelho hostil visivelmente dentro da arena 3D, que gira, revela o número e desaparece em glitch após o duelo.
- **Chefão de 3 Turnos — Compilador da UESC na Arena:** Surge nos 3 turnos finais de Setores pares (Rodadas 22–24, 46–48, 70–72...) descendo animadamente do topo da arena 3D com barra de HP escalada à build atual, contador de turnos (`TURNO X/3`), animação de dano e explosão ao ser derrotado.
- **4 Relíquias Exclusivas de Chefe (`B1–B4`, catálogo expandido para 53 cartas):** `Núcleo do Vigia`, `Código do Compilador`, `Blindagem S'pht` e `Chave de Contenção`, oferecidas exclusivamente em drafts de vitória contra Chefes.
- **Áudio Sintetizado de Chefes:** Novos alertas Web Audio para invasões, impacto no Compilador e fanfarra de vitória contra Chefes.

## [2.4.0] - 2026-12-27
### Corrigido
- **Encerramento real ao zerar vidas:** A checagem de `run.lives <= 0` agora ocorre **imediatamente** após o desconto do custo do Setor e do Dreno de Excesso (antes de qualquer cura de cartas/dados no meio da rodada), encerrando a run na hora em `0` vidas e salvando o score no Top 10 sem nunca ficar negativo ou ressuscitar sem `Último Suspiro`.

### Adicionado
- **Gestão do Top 10 Roguelike no Painel ADM:** Novos endpoints protegidos (`POST /api/admin/set-roguelike` e `POST /api/admin/reset-roguelike`) e controles no modal do usuário no `/admin` para visualizar, editar ou apagar a pontuação Roguelike de qualquer jogador em caso de uso indevido.
- **3 novas cartas de mitigação de Setor (total de 49 cartas):** `Amortecedor de Setor` (-1 nível no dano do Setor), `Filtro Criogênico` (+3 limite seguro de vidas e -1 Dreno de Excesso) e `Estabilizador de Pressão` (-1 nível no dano do Setor, +2 Vidas e +0.5x base).

### Melhorado
- **Setores mais longos e recompensadores:** Agora os Setores sobem a cada **12 rodadas** (antes 8) com **+25% de bônus nos pontos por Setor** (`Setor 2 = ×1.25`, `Setor 3 = ×1.50`...), permitindo runs mais longas e estratégicas.

## [2.3.0] - 2026-12-27
### Adicionado
- **Skins 3D do D20 desbloqueáveis pelo Codex:** 5 acabamentos 3D procedurais no Three.js (`Padrão UESC`, `Carbono Tático` com 10/400, `Cristal Criogênico` com núcleo interno giratório em 50/400, `Obsidiana & Ouro` em 150/400 e `Singularidade Glitch` com arestas prismáticas animadas em 300/400).
- **Seletor na aba `ESTILO` + Preview de 4s:** Barra de progresso do Codex em cada skin, botão **TESTAR 4S** para experimentar skins ainda bloqueadas direto na arena 3D, notificação de desbloqueio ao atingir marcos e sincronização da skin equipada na nuvem (Cloudflare D1).

## [2.2.0] - 2026-12-27
### Adicionado
- **+10 novas cartas no Roguelike (total de 46 cartas):**
  - **5 cartas focadas em Multiplicador:** `Fúria Crescente` (+0.35x por dado extra), `Foco Cirúrgico` (12–19 = ×1.6), `Ressonância de Setor` (+0.4x × Setor), `Escala Geométrica` (+1.25x base + +0.15x base por crítico 18–20) e `Pico de Tensão` (soma ≥ 25 = ×1.8).
  - **5 cartas de Buff + Debuff (risco-recompensa):** `Protocolo Vidro` (+1.8x base / -2 Vidas e teto seguro -2), `Núcleo Instável` (≥10 = ×2.5 / 2–9 = -1 Vida), `Sobrecarga de Titã` (+1 D20 e +0.8x / +1 Vida por lance), `Tributo de Sangue` (+1.1x e +1 Escudo / -1 Vida a cada 4 rodadas) e `Canhão de Vidro` (0 Escudos = ×2.5 / quebra 1 Escudo ao equipar).

### Melhorado
- **Pressão de Setor mais espaçada e recompensadora:** A troca de Setor agora ocorre a cada **8 rodadas** (antes 5) e concede **+20% de bônus de pontos por Setor** (Setor 2 = ×1.2, Setor 3 = ×1.4...), mantendo a tensão sem travar a pontuação cedo demais.

## [2.1.1] - 2026-12-27
### Corrigido
- **Bug definitivo no `worker.js` (`JSON inválido.` no Top 10):** As rotas `GET /api/roguelike/leaderboard` e `POST /api/roguelike/score` foram movidas para **antes** do parser global `await request.json()`, que antes rejeitava o `GET` sem corpo com `400 JSON inválido.` e consumia o stream do `POST` antes da rota ler o `score`.

## [2.1.0] - 2026-12-27
### Corrigido
- **Placar Global Top 10 (Cloudflare D1):** Corrigida a queda silenciosa para modo preview no cliente (`03-app.js`), adicionado `try/catch` global em JSON e auto-migração defensiva de colunas no `worker.js`, Service Worker (`sw.js`) alterado para estratégia **Network-First** (atualização instantânea no celular após deploy) e feedback visual de status + botões **REENVIAR TOP 10** / **ENVIAR REC** com diagnóstico claro caso o `worker.js` esteja desatualizado.

### Adicionado
- **Dreno de Excesso de Vidas (Sobrecarga de Shell):** Acima de **10 Vidas**, cada rolagem drena **+1 Vida extra a cada 4 vidas excedentes** (não reembolsável), impedindo acúmulo infinito e incentivando o gasto tático de vidas.
- **Terminal de Sangue Expandido (6 opções):** Adicionadas 3 novas ações de alto impacto: **+1 D20 Extra** (`-3 Vidas`), **Imunidade Total a Wipe** na próxima rolagem (`-4 Vidas`) e **+0.5x Permanente** no multiplicador base (`-6 Vidas`), somando-se a Sobrecarga ×2, Forjar Escudo e Cápsula Rara.

## v3.5.3 — Correção Crítica do Compilador Apex (Último Fôlego / Último Suspiro / Vitória)
- **Correção de `getMaxShields is not defined` (`04-roguelike.js`):** Definida a função `getMaxShields()` que estava ausente e causava erro de execução no último turno do Compilador (Protocolo Último Fôlego com 3/3 escudos), na renderização do banner do turno final e na vitória contra o Compilador Estágio 3 (Apex), travando a rodada e permitindo girar o dado sem efeito.
- **Persistência Blindada do Boss:** O Compilador agora **nunca** sai da arena enquanto ainda tiver HP e o jogador continuar vivo (inclusive após ativar Último Suspiro, Protocolo Imortal ou Último Fôlego) — só desaparece ao ser destruído (`hp <= 0`) ou ao derrotar o jogador de vez (`dead_boss`).
- **Auto-Recuperação de Saves Travados:** Runs salvas que ficaram presas no turno final do Compilador na v3.5.2 são recuperadas automaticamente para 1 turno de Morte Súbita ao recarregar.

## v3.5.2 — Versão do App Sempre Visível no Topo
- **Badge de Versão no Cabeçalho (`index.html` / `01-main.css`):** Exibição permanente da versão atual (`v3.5.2`) ao lado de `UESC // CICLO 12H` no topo do app (mobile e desktop) para facilitar a conferência imediata após cada deploy.

## v3.5.1 — Correção Crítica de Contagem de Rodadas, Pontos e Draft no Roguelike
- **Correção de `handleRollComplete` (`03-app.js`):** Adicionado o parâmetro `meta` faltante em `handleRollComplete(value, bounces, meta)` e repassado corretamente a partir de `onRollEnd(faceNum, bounces, meta)`, eliminando o `ReferenceError: meta is not defined` que travava a subida de rodadas, pontuação e abertura do draft de cartas na versão final.

## v3.5.0 — 8 Cartas Exclusivas OVERPOWER do D100 Prismático (Draft Exclusivo)
- **Pool Exclusivo de Cartas Prismáticas (P1–P8):** Criadas 8 cartas Overpower exclusivas da raridade `PRISMÁTICA` (`Ascensão Prismática`, `Chuva de Dados Suprema`, `Égide Absoluta`, `Colapso Crítico`, `Motor Infinito`, `Protocolo Imortal`, `Forja de Singularidade`, `Execução Orbital`).
- **Draft 100% Exclusivo ao Girar o D100:** Sempre que o D100 Prismático é lançado na rodada, o modal de escolha de cartas oferece **apenas 3 cartas exclusivas do D100** (incluindo ao usar Trocar Cartas/Reroll), e nenhuma carta do D100 pode cair em drafts normais.
- **Visual Prismático Dourado-Violeta:** Novo estilo `.r-prismatic` no modal translúcido de escolha com borda dourada/violeta brilhante e tag `⚡ EXCLUSIVA D100`.

## v3.4.1 — D100 Zocchihedron Real de 100 Faces + Animação Completa de Sacudida e Lançamento
- **D100 Zocchihedron Autêntico (100 Faces Reais):** Substituído o icosaedro de 20 faces por uma esfera geodésica facetada (`IcosahedronGeometry` subdividida) revestida com **100 facetas hexagonais numeradas de 1 a 100** distribuídas em espiral de Fibonacci, com bordas douradas e sublinhado nos números 6 e 9.
- **Animação Fluida ao Balançar e Jogar:** O D100 agora acompanha o cursor/toque em tempo real ao arrastar e sacudir, girando em 3D com faíscas douradas e aura de carga dourada pulsante, quicando nas paredes e parando com rotação `slerp` exata na faceta sorteada (com ampliação + anel dourado de destaque no número vencedor).
- **Visibilidade Exclusiva da Rodada:** Continua sendo ativado apenas uma vez (sem alternar), substitui o D20 principal somente naquela rodada disparando todos os dados extras, e reverte automaticamente para o D20 ao encerrar a rodada.

## v1.7.0 (2026-12-27)
- **Sistema Anti-Cheat no servidor (`POST /api/roll` + `/api/sync` blindado):** rolagens de contas logadas agora são validadas pelo relógio do servidor (horário de Brasília `UTC-3`, imune a troca de data no celular/PC), sorteio de frases protegido no servidor e bloqueio de injeção via DevTools/`localStorage` com registro automático de alertas.
- **Usuário Administrador e Painel ADM (`/admin` e botão `ADM` no topo):** exclusivo para nicks configurados na variável `ADMIN_NICKS` no Cloudflare. Exibe ranking de todos os jogadores (`X/400`), busca, filtro de contas suspeitas, auditoria de rolagens, remoção de frases específicas por face, reset completo do Codex e exclusão de conta.
- Cache do Service Worker atualizado para `d20-do-dia-v1.7.0`.

## v1.6.1 (2026-12-26)
- Definido o **synth ambiente cibernético nativo (Web Audio API)** como trilha sonora oficial do app publicado, mantendo fade-in suave de 3,5s em volume baixo (20%), loop contínuo e controle de Mute/Volume em **CONFIG**.
- Removido o arquivo externo `public/audio/bgm.mp3`, mantendo o pacote completo ultraleve (~53 KB).
- Atualizados `README.md`, `CHANGELOG.md` e cache do Service Worker (`d20-do-dia-v1.6.1`).

## v1.6.0 (2026-12-26)
- Efeitos de glitch agora seguem dinamicamente as cores do tema ativo (`--accent` e `--secondary-accent`).
- Adicionado glitch leve e chiado discreto de estática ao trocar de menu, modo ou tema.
- Adicionado botão dedicado **MUTAR / ATIVAR** junto ao controle de volume (`0%–100%`) e fade-in suave automático da trilha sonora ao abrir o app.

## v1.5.0 (2026-12-26)
- Adicionados efeitos visuais estilo Marathon: scanlines sutis, flash de glitch no travamento do dado (com variações para 20 e 1), efeito de decodificação de texto (*scramble decode*) e transições animadas nos menus, modais e cartões de tema.
- Adicionado player de trilha sonora ambiente em **CONFIG** com synth ambiente cibernético nativo via Web Audio API.

## v1.4.0 (2026-12-26)
- Renomeado para **Protocolo D20**, preservando 100% de compatibilidade com o banco Cloudflare D1 e progresso salvo.
- Ciclo diário alterado para **2 rolagens por dia (12 em 12 horas)** com resets fixos às **00:00** e **12:00**, cronômetro sempre visível e liberação automática na virada do horário.
- RNG inteligente sem repetição por face: cada número (`1..20`) sorteia apenas frases ainda não coletadas até completar `20/20`, liberando novamente todas as 20 após fechar a face.
- Adicionados 4 novos temas inspirados em Marathon (*Tau Ceti Cyan*, *Glitch Magenta*, *MIDA Amber* e *UESC Lab*), totalizando 8 paletas sincronizadas com UI, dado 3D e card PNG.
- Atualizado o merge do `worker.js` no Cloudflare D1 para suportar 2 registros diários (`AM`/`PM`) e os 8 temas.

## v1.3.0 (2026-12-26)
- Motor de áudio do dado refeito via Web Audio API na pegada cibernética de Marathon (pulso de carga, liberação magnética, impacto de carcaça cerâmica + micro-ping HUD nos quiques e assinaturas distintas para 20 e 1).
- Todas as 400 frases do dia reescritas com vocabulário tático inspirado em Marathon aplicado à vida real, 100% compatíveis com o Codex existente.

## v1.2.0 (2026-12-26)
- Adicionada autenticação segura (`nick + senha`) e sincronização automática na nuvem entre celular e PC usando **Cloudflare D1** diretamente no `worker.js`.
- Segurança no servidor: hash `PBKDF2-SHA256` (100.000 iterações + salt aleatório), cookie de sessão `HttpOnly; Secure; SameSite=Lax` assinado com `HMAC-SHA256`, proteção contra força bruta (limite de 5 tentativas/15 min) e código de recuperação único `UESC-XXXX-XXXX`.
- Migração e merge automático do histórico e do Codex locais ao criar conta ou entrar em outro dispositivo, sem perder progresso.
- Tela **Conta // Cloud Sync** na estética Marathon acessível direto da barra superior e bypass de cache para `/api/*` no Service Worker.

## v1.1.0 (2026-12-26)
- Redesign completo na estética **Marathon (Graphic Realism)** com 4 paletas (`UESC Volt`, `Shell Cobalt`, `Runner Signal`, `Archive Mono`) e dado D20 3D atualizado.
- Substituição do Modo Teste por **Rolagem diária** (1x/dia) e **Modo livre** (somente número).
- Aba Faces transformada em **Codex** com frases desbloqueadas e bloqueadas borradas com cadeado.

## v1.0.1 (2026-12-25)
- Dado 3D para exatamente no ponto final do trajeto lendo a face natural voltada para a câmera.

## v1.0.0 (2026-12-25)
- Lançamento inicial do **D20 do Dia** com D20 3D, física de quique e 400 frases únicas.
