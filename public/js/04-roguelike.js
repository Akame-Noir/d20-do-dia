/* ============================================================================
   PROTOCOLO D20 — MODO ROGUELIKE (v2.0.0 — PRESSÃO & TERMINAL DE SANGUE)
   Balanceamento estratégico: Setores com custo crescente de vidas, teto de
   3 Escudos Anti-1, Terminal de Sangue (gaste vidas por ×2, Cápsula Rara ou
   Escudo), multiplicadores equilibrados e Placar Top 10 D1.
   ============================================================================ */
(function () {
  const ROGUE_SAVE_PREFIX = 'd20_rogue_v5_';
  const ROGUE_EPOCH_KEY = 'd20_rogue_reset_epoch_v2';
  let activeOwnerKey = 'guest';
  let currentSeasonId = 2;
  const MAX_SHIELDS = 3;
  const LIFE_SAFE_CAP = 10;
  const SECTOR_ROUNDS = 6;

  const ICONS = {
    phoenix: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 2L4 7v6c0 5 3.5 8.5 8 9 4.5-.5 8-4 8-9V7l-8-5z"/><path d="M12 8v5m-2.5-2.5h5"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 21s-7-4.4-9.2-8.4C1.1 9.5 2.7 5.5 6.4 5.1c2.1-.2 3.9.9 5.6 2.8 1.7-1.9 3.5-3 5.6-2.8 3.7.4 5.3 4.4 3.6 7.5C19 16.6 12 21 12 21z"/></svg>',
    syringe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M18 2l4 4m-5-1l-9 9-4 6 6-4 9-9m-7 3l3 3"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v3m0 12v3M3 12h3m12 0h3"/></svg>',
    rewind: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    clover: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 12c-3-5-8-2-6 2 1 2 4 1 6-2zm0 0c5-3 2-8-2-6-2 1-1 4 2 6zm0 0c3 5 8 2 6-2-1-2-4-1-6 2zm0 0c-5 3-2 8 2 6 2-1 1-4-2-6z"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M10 13a5 5 0 0 0 7.5.5l2.5-2.5a5 5 0 0 0-7-7L11.5 5.5"/><path d="M14 11a5 5 0 0 0-7.5-.5L4 13a5 5 0 0 0 7 7l1.5-1.5"/></svg>',
    fang: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M4 6h16l-2 7-3-3-3 9-3-9-3 3-2-7z"/></svg>',
    core: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><polygon points="12 2 21 7 21 17 12 22 3 17 3 7 12 2"/><circle cx="12" cy="12" r="3"/></svg>',
    quantum: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(45 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-45 12 12)"/><circle cx="12" cy="12" r="2"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    chaos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1"/><circle cx="12" cy="12" r="3.5"/></svg>',
    twinDice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><polygon points="8 3 14 6.5 14 13.5 8 17 2 13.5 2 6.5 8 3"/><polygon points="16 7 22 10.5 22 17.5 16 21 10 17.5 10 10.5 16 7"/></svg>',
    swarmDice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><polygon points="12 2 17 5 17 10 12 13 7 10 7 5"/><polygon points="6 11 11 14 11 19 6 22 1 19 1 14"/><polygon points="18 11 23 14 23 19 18 22 13 19 13 14"/></svg>',
    glitch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 7h8l-2 5h12l-7 5h7M6 17h4"/></svg>',
    mirror: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="4" width="7" height="16"/><rect x="14" y="4" width="7" height="16"/><path d="M10 12h4"/></svg>',
    magnet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M6 4v8a6 6 0 0 0 12 0V4"/><path d="M4 4h4v4H4zM16 4h4v4h-4z"/></svg>',
    battery: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="2" y="7" width="18" height="10" rx="1"/><path d="M22 10v4M7 12h6M10 9v6"/></svg>',
    cube6: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="9" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="9" cy="15" r="1"/><circle cx="15" cy="15" r="1"/></svg>',
    crown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 18h18l-2-11-4.5 4.5L12 5l-2.5 6.5L5 7l-2 11z"/></svg>',
    snowball: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>',
    invert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4"/></svg>',
    boom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 2l2.5 6.5L21 9l-5 4.5L17.5 21 12 17l-5.5 4L8 13.5 3 9l6.5-.5L12 2z"/></svg>',
    reroll: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 12a9 9 0 0 1-15.4 6.4L3 16m0-4a9 9 0 0 1 15.4-6.4L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/></svg>',
    trend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>'
  };

  // 36 Balanced Cards (20 Face-Signature + 16 Special Relics)
  const CARDS = [
    { face: 1, id: 'phoenix', name: 'PROTOCOLO FÊNIX', rarity: 'LENDÁRIA', cat: 'SAVE', summary: '+1 ESCUDO · SALVAR CURA +2 VIDAS', icon: 'phoenix', desc: 'Concede +1 Escudo (máx. 3). Se um Escudo te salvar de um wipe, cura +2 Vidas e dá ×2 na próxima rodada.' },
    { face: 2, id: 'double_shot', name: 'DISPARO DUPLO', rarity: 'RARA', cat: 'DADOS', summary: '+1 D20 SIMULTÂNEO TODA RODADA', icon: 'twinDice', desc: 'Lança +1 D20 simultâneo junto com o principal (máx. 4 D20s no total). O dado extra soma na base sem dar wipe.' },
    { face: 3, id: 'shell_recharge', name: 'RECARGA DE SHELL', rarity: 'COMUM', cat: 'VIDA', summary: '+2 VIDAS AGORA · +1 A CADA 3 RODADAS', icon: 'heart', desc: 'Ganha +2 Vidas imediatas e regenera +1 Vida a cada 3 rodadas sobrevividas.' },
    { face: 4, id: 'tactical_inject', name: 'INJEÇÃO TÁTICA', rarity: 'RARA', cat: 'VIDA', summary: '+3 VIDAS IMEDIATAS · +0.25x BASE', icon: 'syringe', desc: 'Injeta +3 Vidas agora (ótimo para Setores altos ou Terminal de Sangue) e soma +0.25x no mult base.' },
    { face: 5, id: 'calibration', name: 'CALIBRAGEM +2', rarity: 'COMUM', cat: 'DADOS', summary: '+2 EM TODOS OS DADOS DA RODADA', icon: 'target', desc: 'Soma +2 ao valor de cada dado lançado na rodada (até 20 por dado) antes de multiplicar.' },
    { face: 6, id: 'echo_refund', name: 'ECO DE REEMBOLSO', rarity: 'RARA', cat: 'VIDA', summary: '35% DE CHANCE DE NÃO GASTAR VIDA', icon: 'rewind', desc: '35% de chance (máx. 70%) de anular o custo de vidas do Setor na rolagem atual.' },
    { face: 7, id: 'runner_luck', name: 'SORTE DO RUNNER', rarity: 'RARA', cat: 'MULT', summary: 'FACE PAR = ×1.5 · +CARTAS RARAS', icon: 'clover', desc: 'Aumenta a chance de cartas Épicas/Lendárias no draft e aplica ×1.5 quando o dado principal cair PAR.' },
    { face: 8, id: 'synergy_pulse', name: 'SINERGIA DE DECK', rarity: 'COMUM', cat: 'MULT', summary: '+0.15x POR CADA CARTA NO DECK', icon: 'link', desc: 'Soma +0.15x no multiplicador da rodada para cada carta equipada na sua run.' },
    { face: 9, id: 'crit_vamp', name: 'VAMPIRISMO CRÍTICO', rarity: 'ÉPICA', cat: 'VIDA', summary: 'DADO 16+ CURA +1 VIDA (1×/RODADA)', icon: 'fang', desc: 'Se qualquer D20 da rodada cair em 16 ou mais, recupera +1 Vida (máx. 1 cura por rodada).' },
    { face: 10, id: 'core_stabilizer', name: 'ESTABILIZADOR', rarity: 'ÉPICA', cat: 'DADOS', summary: '+2 VIDAS · FACES 2–4 VIRAM 11', icon: 'core', desc: '+2 Vidas agora. Se o dado principal escapar de wipe e cair em 2, 3 ou 4, estabiliza para 11.' },
    { face: 11, id: 'backup_neural', name: 'BACKUP NEURAL', rarity: 'RARA', cat: 'SAVE', summary: '+1 ESCUDO (MÁX 3) · +1 VIDA', icon: 'shield', desc: 'Concede +1 Escudo Anti-Wipe (até 3) e +1 Vida. Protege sua run contra a zona de wipe.' },
    { face: 12, id: 'overclock', name: 'OVERCLOCK +1.0x', rarity: 'ÉPICA', cat: 'MULT', summary: '+1.0x PERMANENTE NO MULTIPLICADOR', icon: 'bolt', desc: 'Soma +1.0x permanente no seu multiplicador base de pontuação (escalável e consistente!).' },
    { face: 13, id: 'chaos_pact', name: 'PACTO DE CAOS', rarity: 'CAOS', cat: 'CAOS', summary: '+3 VIDAS · +0.75x · SURTO POR RODADA', icon: 'chaos', desc: '+3 Vidas e +0.75x base. Toda rodada dispara um surto aleatório (+1 D20 extra, +1 Vida ou ×1.5).' },
    { face: 14, id: 'quantum_swarm', name: 'ENXAME QUÂNTICO', rarity: 'CAOS', cat: 'DADOS', summary: '+2 D20s SIMULTÂNEOS (MÁX 4 D20s)', icon: 'swarmDice', desc: 'Adiciona +2 D20s simultâneos por rodada! Acelera muito a soma base dos dados.' },
    { face: 15, id: 'glitch_cascade', name: 'CASCATA ÍMPAR', rarity: 'CAOS', cat: 'CAOS', summary: 'FACE ÍMPAR = ×1.5 · 25% +1 VIDA', icon: 'glitch', desc: 'Quando o dado principal cair ÍMPAR, multiplica a rodada por ×1.5 com 25% de chance de +1 Vida.' },
    { face: 16, id: 'amp_mirror', name: 'ESPELHO DE PULSO', rarity: 'ÉPICA', cat: 'MULT', summary: 'PRÓXIMA RODADA ×2.5 · +0.4x BASE', icon: 'mirror', desc: 'A próxima rolagem ganha ×2.5 nos pontos e seu multiplicador base sobe +0.4x.' },
    { face: 17, id: 'extract_magnet', name: 'IMÃ DE ESCUDO', rarity: 'RARA', cat: 'SAVE', summary: 'FACES 13–19: +0.4x · 20% +1 ESCUDO', icon: 'magnet', desc: 'Rolagens entre 13 e 19 dão +0.4x na rodada e 20% de chance de gerar +1 Escudo (máx. 3).' },
    { face: 18, id: 'emergency_res', name: 'ÚLTIMO SUSPIRO', rarity: 'ÉPICA', cat: 'VIDA', summary: '+2 VIDAS · REVIVE COM +4 SE ZERAR', icon: 'battery', desc: '+2 Vidas agora. Se suas vidas zerarem, consome esta carga e revive automaticamente com +4 Vidas!' },
    { face: 19, id: 'mida_d6', name: 'RAJADA MIDA 2×D6', rarity: 'CAOS', cat: 'DADOS', summary: '+2 D6 SIMULTÂNEOS · IGUAIS = ×2', icon: 'cube6', desc: 'Lança 2 dados D6 juntos com o D20 (máx. 4 D6s)! Soma na base e dobradinha dá ×2 + 1 Vida.' },
    { face: 20, id: 'perfect_extract', name: 'EXTRAÇÃO PERFEITA', rarity: 'LENDÁRIA', cat: 'MULT', summary: '+2 VIDAS · +1 ESCUDO · +1.5x BASE', icon: 'crown', desc: 'Pacote supremo: +2 Vidas, +1 Escudo Anti-Wipe (máx. 3) e +1.5x permanente no multiplicador!' },

    // 16 Special Relics (R1 - R16)
    { face: 'R1', id: 'pair_resonance', name: 'RESSONÂNCIA DE PARES', rarity: 'ÉPICA', cat: 'CAOS', summary: '2 DADOS IGUAIS NA RODADA = ×2.5', icon: 'quantum', desc: 'Se 2 ou mais dados lançados na mesma rodada caírem no mesmo número, multiplica a rodada por ×2.5!' },
    { face: 'R2', id: 'blood_dice', name: 'DADO VAMPÍRICO', rarity: 'CAOS', cat: 'MULT', summary: 'GASTA +1 VIDA EXTRA → ×2 NA RODADA', icon: 'fang', desc: 'Se sobrar mais de 2 Vidas após o lance, sacrifica +1 Vida extra para dobrar (×2) a rodada.' },
    { face: 'R3', id: 'crit_explosion', name: 'CRÍTICO EXPLOSIVO', rarity: 'ÉPICA', cat: 'MULT', summary: 'QUALQUER 20 NATURAL = ×3', icon: 'boom', desc: 'Qualquer 20 natural (no D20 principal ou nos D20s extras) multiplica a rodada por ×3!' },
    { face: 'R4', id: 'double_armor', name: 'BLINDAGEM DUPLA', rarity: 'RARA', cat: 'SAVE', summary: '+2 ESCUDOS ANTI-WIPE (MÁX 3)', icon: 'shield', desc: 'Recarrega até +2 Escudos Anti-Wipe imediatamente (respeitando o teto de 3 Escudos).' },
    { face: 'R5', id: 'snowball_mult', name: 'BOLA DE NEVE', rarity: 'ÉPICA', cat: 'MULT', summary: '+0.15x BASE A CADA RODADA', icon: 'snowball', desc: 'A cada rodada sobrevivida, seu multiplicador permanente cresce +0.15x automaticamente.' },
    { face: 'R6', id: 'invert_dice', name: 'DADO INVERTIDO', rarity: 'CAOS', cat: 'DADOS', summary: 'FACES BAIXAS (4–7) INVERTEM (20-N)', icon: 'invert', desc: 'Se o dado principal cair entre 4 e 7, inverte para (20 - valor), virando 13 a 16!' },
    { face: 'R7', id: 'vital_surge', name: 'SOBRECARGA DE VIDAS', rarity: 'RARA', cat: 'MULT', summary: '+0.15x POR VIDA ACIMA DE 5 (MÁX +3x)', icon: 'heart', desc: 'Ganha +0.15x na rodada para cada Vida acima de 5 (até +3.0x de bônus).' },
    { face: 'R8', id: 'tactical_reboot', name: 'REBOOT TÁTICO', rarity: 'LENDÁRIA', cat: 'SAVE', summary: '+4 VIDAS · +1 ESCUDO · +0.75x BASE', icon: 'core', desc: 'Reforço de setor: +4 Vidas imediatas, +1 Escudo (máx. 3) e +0.75x no multiplicador base.' },
    { face: 'R9', id: 'tactical_reroll', name: 'TROCA TÁTICA', rarity: 'COMUM', cat: 'CAOS', summary: '+2 REROLLS DE DRAFT · +2 VIDAS', icon: 'reroll', desc: 'Concede +2 cargas de Reroll para trocar cartas no draft + 2 Vidas imediatas.' },
    { face: 'R10', id: 'phantom_d12', name: 'DADO FANTASMA D12', rarity: 'RARA', cat: 'DADOS', summary: '+1 D12 SIMULTÂNEO (MÁX 2 D12s)', icon: 'twinDice', desc: 'Lança um dado D12 glitch junto com o D20 em toda rodada, somando 1 a 12 na base!' },
    { face: 'R11', id: 'reactive_shield', name: 'ESCUDO REATIVO', rarity: 'ÉPICA', cat: 'SAVE', summary: 'FACE 3–6: 35% DE GERAR +1 ESCUDO', icon: 'shield', desc: 'Quando o D20 principal cair baixo (3 a 6), tem 35% de chance de gerar +1 Escudo (máx. 3).' },
    { face: 'R12', id: 'rising_combo', name: 'COMBO CRESCENTE', rarity: 'RARA', cat: 'MULT', summary: 'MAIOR QUE A RODADA ANTERIOR = ×1.75', icon: 'trend', desc: 'Se o D20 principal tirar um número maior que na rodada anterior, multiplica a rodada por ×1.75!' },
    { face: 'R13', id: 'crit_rain', name: 'CHUVA DE CRÍTICOS', rarity: 'LENDÁRIA', cat: 'DADOS', summary: '+1 D20 EXTRA · 18–20 = ×1.75', icon: 'swarmDice', desc: 'Lança +1 D20 simultâneo e qualquer D20 que cair em 18, 19 ou 20 aplica ×1.75 na rodada!' },
    { face: 'R14', id: 'blood_bank', name: 'BANCO DE SANGUE', rarity: 'RARA', cat: 'VIDA', summary: '+4 VIDAS IMEDIATAS', icon: 'heart', desc: 'Adiciona +4 Vidas na hora! Excelente combustível para Setores altos ou Terminal de Sangue.' },
    { face: 'R15', id: 'glitch_mask', name: 'MÁSCARA DE GLITCH', rarity: 'ÉPICA', cat: 'DADOS', summary: 'FACES 3–6 DOBRAM DE VALOR', icon: 'glitch', desc: 'Se o dado principal escapar de wipe e cair entre 3 e 6, dobra de valor antes de somar!' },
    { face: 'R16', id: 'singularity', name: 'SINGULARIDADE', rarity: 'LENDÁRIA', cat: 'CAOS', summary: '+1 D20 + 1 D6 EXTRAS · +1.0x BASE', icon: 'chaos', desc: 'Adiciona +1 D20 e +1 D6 simultâneos em toda rodada e soma +1.0x permanente no multiplicador!' },

    // 5 New Multiplier-Focused Relics (R17 - R21)
    { face: 'R17', id: 'growing_fury', name: 'FÚRIA CRESCENTE', rarity: 'ÉPICA', cat: 'MULT', summary: '+0.35x NA RODADA POR DADO EXTRA', icon: 'swarmDice', desc: 'Cada dado extra lançado simultaneamente na rodada (D20, D12 ou D6) soma +0.35x ao multiplicador da rodada!' },
    { face: 'R18', id: 'surgical_focus', name: 'FOCO CIRÚRGICO', rarity: 'RARA', cat: 'MULT', summary: 'D20 PRINCIPAL 12–19 = ×1.6 NA RODADA', icon: 'target', desc: 'Quando o D20 principal cair entre 12 e 19, aplica ×1.6 nos pontos da rodada!' },
    { face: 'R19', id: 'sector_resonance', name: 'RESSONÂNCIA DE SETOR', rarity: 'ÉPICA', cat: 'MULT', summary: '+(SETOR × 0.4)x NA RODADA', icon: 'trend', desc: 'Escala junto com a dificuldade: adiciona +0.4x na rodada multiplicado pelo número do Setor atual.' },
    { face: 'R20', id: 'geo_scale', name: 'ESCALA GEOMÉTRICA', rarity: 'LENDÁRIA', cat: 'MULT', summary: '+1.25x BASE · CRÍTICO (18–20) = +0.15x BASE', icon: 'crown', desc: 'Soma +1.25x imediato no multiplicador base e cada D20 em 18, 19 ou 20 aumenta permanentemente seu mult base em +0.15x!' },
    { face: 'R21', id: 'voltage_peak', name: 'PICO DE TENSÃO', rarity: 'RARA', cat: 'MULT', summary: 'SOMA DOS DADOS ≥ 25 = ×1.8 NA RODADA', icon: 'bolt', desc: 'Quando a soma pura de todos os dados da rodada atingir 25 ou mais, multiplica a rodada por ×1.8!' },

    // 5 New Buff + Debuff Risk-Reward Relics (R22 - R26)
    { face: 'R22', id: 'glass_protocol', name: 'PROTOCOLO VIDRO', rarity: 'ÉPICA', cat: 'CAOS', summary: 'BUFF: +1.8x BASE | DEBUFF: -2 VIDAS & TETO -2', icon: 'glitch', desc: 'BUFF: +1.8x permanente no multiplicador base. DEBUFF: perde 2 Vidas ao equipar e seu limite seguro de vidas cai em -2 (dreno começa mais cedo).' },
    { face: 'R23', id: 'unstable_core', name: 'NÚCLEO INSTÁVEL', rarity: 'ÉPICA', cat: 'CAOS', summary: 'BUFF: D20 ≥ 10 = ×2.5 | DEBUFF: 2–9 = -1 VIDA', icon: 'boom', desc: 'BUFF: Se o D20 principal cair 10 ou mais, multiplica a rodada por ×2.5! DEBUFF: se cair entre 2 e 9, perde -1 Vida extra.' },
    { face: 'R24', id: 'titan_overload', name: 'SOBRECARGA DE TITÃ', rarity: 'LENDÁRIA', cat: 'CAOS', summary: 'BUFF: +1 D20 & +0.8x | DEBUFF: +1 VIDA/LANCE', icon: 'chaos', desc: 'BUFF: Lança +1 D20 extra toda rodada e ganha +0.8x permanente. DEBUFF: cada rolagem custa +1 Vida adicional de manutenção.' },
    { face: 'R25', id: 'cold_tribute', name: 'TRIBUTO DE SANGUE', rarity: 'RARA', cat: 'CAOS', summary: 'BUFF: +1.1x & +1 ESCUDO | DEBUFF: -1 VIDA A CADA 4 ROD', icon: 'fang', desc: 'BUFF: +1.1x permanente no mult base e +1 Escudo Anti-Wipe. DEBUFF: cobra -1 Vida de tributo a cada 4 rodadas.' },
    { face: 'R26', id: 'glass_cannon', name: 'CANHÃO DE VIDRO', rarity: 'LENDÁRIA', cat: 'CAOS', summary: 'BUFF: 0 ESCUDOS = ×2.5 | DEBUFF: QUEBRA 1 ESCUDO', icon: 'mirror', desc: 'BUFF: Multiplica a rodada por ×2.5 sempre que você rolar com 0 Escudos! DEBUFF: quebra 1 Escudo ao equipar.' },

    // 3 New Sector Pressure Mitigation Relics (R27 - R29)
    { face: 'R27', id: 'sector_damper', name: 'AMORTECEDOR DE SETOR', rarity: 'ÉPICA', cat: 'SAVE', summary: '-1 NÍVEL NO DANO DO SETOR (MÁX -2)', icon: 'shield', desc: 'Reduz o custo de vida do Setor em -1 nível por lance (mínimo 1 Vida por lance). Equilibrado para chegar muito mais longe!' },
    { face: 'R28', id: 'cryo_filter', name: 'FILTRO CRIOGÊNICO', rarity: 'RARA', cat: 'VIDA', summary: '+3 LIMITE SEGURO · -1 DRENO DE EXCESSO', icon: 'heart', desc: 'Aumenta o limite seguro de vidas em +3 (evita sobrecarga cedo) e reduz o Dreno de Excesso em 1 Vida por lance.' },
    { face: 'R29', id: 'pressure_stabilizer', name: 'ESTABILIZADOR DE PRESSÃO', rarity: 'LENDÁRIA', cat: 'SAVE', summary: '-1 NÍVEL NO DANO DO SETOR · +2 VIDAS · +0.5x', icon: 'core', desc: 'Reduz o dano de vida do Setor em -1 nível (teto combinado de -3 níveis, mín. 1 Vida), concede +2 Vidas e +0.5x no mult base!' },

    // 4 Exclusive Boss Relics (B1 - B4 — only offered on Boss victories!)
    { face: 'B1', id: 'watcher_core', name: 'NÚCLEO DO VIGIA', rarity: 'LENDÁRIA', cat: 'MULT', bossOnly: true, summary: 'RELÍQUIA DE CHEFE: +1.5x BASE · +35% DANO EM CHEFES', icon: 'target', desc: 'Troféu do Vigia da UESC: concede +1.5x permanente no multiplicador base e aumenta em +35% todo dano contra Compiladores e bônus de Chefes.' },
    { face: 'B2', id: 'compiler_code', name: 'CÓDIGO DO COMPILADOR', rarity: 'LENDÁRIA', cat: 'DADOS', bossOnly: true, summary: 'RELÍQUIA DE CHEFE: +1 D20 EXTRA · +1.0x BASE · +1 REROLL', icon: 'crown', desc: 'Código-fonte roubado do Compilador: lança +1 D20 extra em toda rodada, +1.0x permanente no mult base e +1 Reroll imediato.' },
    { face: 'B3', id: 'spht_armor', name: "BLINDAGEM S'PHT", rarity: 'LENDÁRIA', cat: 'SAVE', bossOnly: true, summary: 'RELÍQUIA DE CHEFE: +2 ESCUDOS · -1 NÍVEL SETOR · +3 VIDAS', icon: 'shield', desc: "Armadura cibernética S'pht: +2 Escudos Anti-Wipe, +3 Vidas ao equipar e reduz -1 nível no dano do Setor." },
    { face: 'B4', id: 'containment_key', name: 'CHAVE DE CONTENÇÃO', rarity: 'LENDÁRIA', cat: 'VIDA', bossOnly: true, summary: 'RELÍQUIA DE CHEFE: +4 VIDAS · +0.75x · ANULA CONTRA-ATAQUE', icon: 'heart', desc: 'Chave mestra da UESC: +4 Vidas e +0.75x permanente. Anula completamente danos de contra-ataque de Sentinelas, Vigias e Compiladores!' },

    // 8 Exclusive D100 Overpower Prismatic Cards (P1 - P8 — ONLY offered when rolling the D100!)
    { face: 'P1', id: 'd100_ascension', name: 'ASCENSÃO PRISMÁTICA', rarity: 'PRISMÁTICA', cat: 'MULT', d100Only: true, summary: 'EXCLUSIVA D100: +2.5x BASE · +0.35x PERMANENTE TODA RODADA', icon: 'crown', desc: 'Energia pura do D100: concede +2.5x permanente agora e aumenta seu multiplicador base em +0.35x automaticamente a cada rodada sobrevivida.' },
    { face: 'P2', id: 'd100_dice_storm', name: 'CHUVA DE DADOS SUPREMA', rarity: 'PRISMÁTICA', cat: 'DADOS', d100Only: true, summary: 'EXCLUSIVA D100: +2 D20 + 1 D12 TODA RODADA · +1.2x BASE', icon: 'swarmDice', desc: 'Rompe o limite normal da mesa: adiciona +2 D20 e +1 D12 simultâneos em TODA rodada (elevando os tetos da mesa) e +1.2x permanente.' },
    { face: 'P3', id: 'd100_aegis', name: 'ÉGIDE ABSOLUTA', rarity: 'PRISMÁTICA', cat: 'SAVE', d100Only: true, summary: 'EXCLUSIVA D100: ESCUDO CHEIO · +4 VIDAS · -2 SETOR · 50% REGEN', icon: 'shield', desc: 'Fortaleza prismática: enche seus Escudos (3/3), +4 Vidas, reduz -2 níveis no custo do Setor e tem 50% de chance de regenerar +1 Escudo toda rodada.' },
    { face: 'P4', id: 'd100_crit_collapse', name: 'COLAPSO CRÍTICO', rarity: 'PRISMÁTICA', cat: 'CAOS', d100Only: true, summary: 'EXCLUSIVA D100: QUALQUER D20 ≥ 15 = ×2.5 & +1 VIDA · +1.5x BASE', icon: 'boom', desc: 'Sobrecarga crítica: +1.5x base imediato. Em toda rodada, se qualquer D20 da mesa cair 15 ou mais (ou D100 ≥ 75), multiplica a rodada por ×2.5 e cura +1 Vida.' },
    { face: 'P5', id: 'd100_infinite_engine', name: 'MOTOR INFINITO', rarity: 'PRISMÁTICA', cat: 'MULT', d100Only: true, summary: 'EXCLUSIVA D100: MULT ATUAL ×1.45 · +2 REROLLS · ×2 EM CHEFES', icon: 'trend', desc: 'Escala exponencial: multiplica seu multiplicador base atual por ×1.45 na hora, dá +2 Rerolls e dobra (×2.0) toda pontuação contra Sentinelas, Vigias e Compiladores.' },
    { face: 'P6', id: 'd100_immortal', name: 'PROTOCOLO IMORTAL', rarity: 'PRISMÁTICA', cat: 'VIDA', d100Only: true, summary: 'EXCLUSIVA D100: +6 VIDAS · +2 REVIVES (+5 VIDAS/+2 ESC) · IMUNE A CONTRA-ATAQUE', icon: 'heart', desc: 'Sobrevivência suprema: +6 Vidas, +6 no limite seguro de sobrecarga, +2 cargas de Revive turbinado (+5 Vidas & +2 Escudos) e anula 100% dos contra-ataques de Chefes.' },
    { face: 21, id: 'binary_echo', name: 'ECO BINÁRIO', rarity: 'RARA', cat: 'DADOS', icon: 'twinDice',
      effect: 'DADOS IGUAIS = ×2 SOMA', desc: 'Se dois ou mais dados caírem no mesmo número, dobra a soma da rodada!' },
    { face: 22, id: 'singularity_pact', name: 'PACTO DA SINGULARIDADE', rarity: 'AMALDIÇOADA', cat: 'VOID', icon: 'chaos',
      effect: '+3.0x PERM · +1 FACE WIPE', desc: 'Poder extremo do VOID: +3.0x multiplicador permanente, mas a Zona de Wipe cresce +1 face.' },
    { face: 23, id: 'code_vampirism', name: 'VAMPIRISMO DE CÓDIGO', rarity: 'ÉPICA', cat: 'VIDA', icon: 'heart',
      effect: 'CRÍTICO (19-20) = +1 VIDA', desc: 'Cada rolagem crítica natural (19 ou 20) recupera +1 Vida automaticamente.' },
    { face: 24, id: 'reactive_shield', name: 'ESCUDO REATIVO', rarity: 'RARA', cat: 'ESCUDO', icon: 'shield',
      effect: 'BLOCK WIPE → +80% DANO BOSS', desc: 'Quando um escudo bloqueia um Wipe, seu próximo ataque em chefes causa +80% de dano!' },
    { face: 25, id: 'temporal_rift', name: 'FENDA TEMPORAL', rarity: 'ÉPICA', cat: 'VOID', icon: 'mirror',
      effect: '20% REPETIR SOMA DA ROLAGEM', desc: '20% de chance por rodada de ecoar a rolagem inteira somando o resultado duas vezes!' },
    { face: 26, id: 'controlled_overload', name: 'SOBRECARGA CONTROLADA', rarity: 'RARA', cat: 'VIDA', icon: 'battery',
      effect: '+5 LIMITE SEGURO DE VIDAS', desc: 'Eleva o limite seguro de vidas sem dreno de sobrecarga em +5 (ex: 10 → 15 vidas).' },
    { face: 27, id: 'tycho_fragment', name: 'FRAGMENTO DE TYCHO', rarity: 'LENDÁRIA', cat: 'CAOS', icon: 'target',
      effect: 'IGNORA DEFESA & PARRY DE CHEFES', desc: 'Seus golpes atravessam Defesa (-50%) e anulam reflexão do Parry Orbital de qualquer chefe.' },
    { face: 28, id: 'mirror_protocol', name: 'PROTOCOLO ESPELHO', rarity: 'ÉPICA', cat: 'DADOS', icon: 'swarmDice',
      effect: 'COPIA MAIOR DADO SECUNDÁRIO', desc: 'Duplica automaticamente o maior dado secundário lançado na rodada e soma ao total.' },
    { face: 29, id: 'gravity_anchor', name: 'ÂNCORA GRAVITACIONAL', rarity: 'RARA', cat: 'VOID', icon: 'shield',
      effect: 'IMUNE A TRAVA & ROUBO DE MULT', desc: 'Impede que Tycho ou W\'rkncacnter travem seus dados ou roubem seu multiplicador.' },
    { face: 30, id: 'controlled_collapse', name: 'COLAPSO CONTROLADO', rarity: 'LENDÁRIA', cat: 'CAOS', icon: 'boom',
      effect: 'D100 REDUZ -1 WIPE DO CHEFE', desc: 'Usar D100 contra um chefe também descarrega -1 carga de Wipe Final dele.' },
    { face: 'P7', id: 'd100_singularity_forge', name: 'FORJA DE SINGULARIDADE', rarity: 'PRISMÁTICA', cat: 'DADOS', d100Only: true, summary: 'EXCLUSIVA D100: +1 D20 + 1 D12 + 2 D6 · CALIBRAGEM +4 · +1.0x', icon: 'quantum', desc: 'Arsenal completo: lança +1 D20, +1 D12 e +2 D6 extras em toda rodada, aplica +4 de calibragem fixa em todos os D20 (máx 20) e +1.0x permanente.' },
    { face: 'P8', id: 'd100_orbital_exec', name: 'EXECUÇÃO ORBITAL', rarity: 'PRISMÁTICA', cat: 'CAOS', d100Only: true, summary: 'EXCLUSIVA D100: +2.0x · +1 ESCUDO · +60% DANO & IGNORA TRAVAS DO BOSS', icon: 'target', desc: 'Arma anti-Compilador: +2.0x permanente, +1 Escudo, +60% de dano contra Chefes e ignora totalmente a Barreira do Turno 1 e as Travas de Segmento do Compilador!' },

    // 6 New Mode-Wide Cards (v5.3.0 — Faces 31-36)
    { face: 31, id: 'quantum_recoil', name: 'RECOIL QUÂNTICO', rarity: 'ÉPICA', cat: 'DADOS', summary: '+1 D12 & +1 D6 EXTRAS · SOMA ≥ 30 CURA +1 VIDA', icon: 'swarmDice', desc: 'Lança +1 D12 e +1 D6 simultâneos toda rodada. Se a soma pura dos dados atingir 30 ou mais, recupera +1 Vida.' },
    { face: 32, id: 'armor_breaker', name: 'QUEBRADOR DE ÉGIDE', rarity: 'LENDÁRIA', cat: 'CAOS', summary: '+0.9x BASE · QUEBRA +1 ARMADURA INVULNERÁVEL EXTRA', icon: 'target', desc: "Perfura blindagens invulneráveis de Tycho, Ômega e W'rkncacnter com +1 carga extra de quebra por golpe válido e soma +0.9x permanente." },
    { face: 33, id: 'abyssal_surge', name: 'SURTO ABISSAL', rarity: 'ÉPICA', cat: 'VOID', summary: '+0.25x NA RODADA POR CHEFE ABATIDO NA RUN', icon: 'chaos', desc: 'Absorve a energia de cada chefe derrotado na run (acumula sem limite no Modo Infinito): +0.25x por chefe abatido.' },
    { face: 34, id: 'neon_overdrive', name: 'OVERDRIVE NEON', rarity: 'RARA', cat: 'MULT', summary: '+0.6x BASE · 30% DE CHANCE DE ×2.0 NA RODADA', icon: 'bolt', desc: 'Adiciona +0.6x permanente ao multiplicador base e concede 30% de chance em toda rodada de dobrar (×2.0) a pontuação.' },
    { face: 35, id: 'chrono_shield', name: 'ESCUDO CRONAL', rarity: 'ÉPICA', cat: 'SAVE', summary: '+1 ESCUDO AGORA · +1 ESCUDO A CADA 5 RODADAS', icon: 'shield', desc: 'Concede +1 Escudo Anti-Wipe imediato e regenera automaticamente +1 Escudo a cada 5 rodadas sobrevividas.' },
    { face: 36, id: 'chaos_catalyst', name: 'CATALISADOR DE CAOS', rarity: 'LENDÁRIA', cat: 'CAOS', summary: '+1 D20 EXTRA · CADA DADO ≥ 15 DÁ +0.35x', icon: 'quantum', desc: 'Lança +1 D20 simultâneo toda rodada e cada dado da mesa que cair 15 ou mais soma +0.35x ao multiplicador da rodada.' },

    // 4 New Exclusive Boss Relics (v5.3.0 — B5-B8)
    { face: 'B5', id: 'tycho_aegis_core', name: 'NÚCLEO INQUISITORIAL', rarity: 'LENDÁRIA', cat: 'SAVE', bossOnly: true, summary: 'RELÍQUIA DE CHEFE: +2 ESCUDOS · +1.2x · -2 DANO DE CHEFES', icon: 'shield', desc: 'Relíquia do Núcleo Tycho: +2 Escudos Anti-Wipe, +1.2x permanente e reduz em -2 Vidas todo dano recebido de ataques de Chefes.' },
    { face: 'B6', id: 'void_heart', name: 'CORAÇÃO DO VOID', rarity: 'LENDÁRIA', cat: 'VOID', bossOnly: true, summary: 'RELÍQUIA DE CHEFE: +1 D20 + 1 D12 · +1.8x · CRÍT 18+ CURA +2V', icon: 'heart', desc: 'Essência do abismo: lança +1 D20 e +1 D12 extras, +1.8x permanente e qualquer crítico natural (18+) recupera +2 Vidas.' },
    { face: 'B7', id: 'omega_protocol', name: 'PROTOCOLO ÔMEGA', rarity: 'LENDÁRIA', cat: 'MULT', bossOnly: true, summary: 'RELÍQUIA DE CHEFE: +2.0x · +50% DANO EM CHEFES · QUEBRA +1 ARMADURA', icon: 'crown', desc: 'Sub-rotina de guerra Ômega: +2.0x permanente, +50% de dano contra todos os Chefes e +1 carga extra ao quebrar Armadura Invulnerável.' },
    { face: 'B8', id: 'shadow_mantle', name: 'MANTO DO VULTO', rarity: 'LENDÁRIA', cat: 'CAOS', bossOnly: true, summary: 'RELÍQUIA DE CHEFE: +4 VIDAS · +1 REVIVE · 35% ESQUIVA DE CHEFES', icon: 'glitch', desc: 'Fragmento do Vulto Preto: +4 Vidas, +1 carga de Revive e 35% de chance de esquivar completamente ataques de Chefes.' },

    // 4 New D100 / Infinity Prismatic Cards (v5.3.0 — P9-P12)
    { face: 'P9', id: 'd100_infinity_breaker', name: 'QUEBRADOR DO INFINITO', rarity: 'PRISMÁTICA', cat: 'VOID', d100Only: true, summary: 'EXCLUSIVA D100: +3.0x · +2 D20 EXTRAS · DESTRÓI ARMADURA EM 1 HIT', icon: 'boom', desc: 'Forjada para o Modo Infinito: +3.0x permanente, +2 D20 simultâneos e qualquer golpe válido estilhaça 100% da Armadura Invulnerável do chefe.' },
    { face: 'P10', id: 'd100_eclipse_engine', name: 'MOTOR DO ECLIPSE', rarity: 'PRISMÁTICA', cat: 'MULT', d100Only: true, summary: 'EXCLUSIVA D100: MULT ATUAL ×1.6 · +0.5x PERM POR CHEFE ABATIDO', icon: 'trend', desc: 'Multiplica seu multiplicador atual por ×1.6 na hora e adiciona +0.5x permanente toda vez que você derrotar qualquer chefe.' },
    { face: 'P11', id: 'd100_eternal_bastion', name: 'BASTIÃO ETERNO', rarity: 'PRISMÁTICA', cat: 'SAVE', d100Only: true, summary: 'EXCLUSIVA D100: +8 VIDAS · +8 TETO SEGURO · ESCUDO CHEIO · -3 DANO BOSS', icon: 'shield', desc: 'Defesa absoluta para o Infinito: +8 Vidas, +8 no limite seguro de sobrecarga, Escudo 3/3 e reduz em -3 Vidas todos os ataques de Chefes.' },
    { face: 'P12', id: 'd100_void_cataclysm', name: 'CATACLISMO DO VOID', rarity: 'PRISMÁTICA', cat: 'CAOS', d100Only: true, summary: 'EXCLUSIVA D100: +2 D20 + 2 D12 + 2 D6 · QUALQUER 16+ = ×2.2', icon: 'chaos', desc: 'Arsenal apocalíptico: lança +2 D20, +2 D12 e +2 D6 extras em toda rodada e qualquer dado ≥ 16 aplica ×2.2 na pontuação!' }
  ];

  const CARD_BY_FACE = {};
  const CARD_BY_ID = {};
  CARDS.forEach(function (c) {
    CARD_BY_FACE[c.face] = c;
    CARD_BY_ID[c.id] = c;
  });

  function freshRun(bestScore, bestRound) {
    return {
      lives: 5,
      shields: 0,
      rerolls: 1,
      round: 0,
      score: 0,
      mult: 1,
      nextMultBoost: 1,
      bloodOverdrive: false,
      bloodExtraD20: 0,
      d100Charge: 0,
      d100Armed: false,
      bloodWipeImmune: false,
      lastMainVal: 0,
      emergencyCharges: 0,
      cards: {},
      totalCards: 0,
      status: 'active',   // 'active' | 'draft' | 'dead_one' | 'dead_lives' | 'dead_boss' | 'victory_durandal'
      pendingDraft: null,
      pendingFace: null,
      pendingDraftMode: 'normal', // 'normal' | 'blood_capsule' | 'sector_bonus' | 'boss_relic'
      boss: null,
      bossesDefeated: 0,
      compilersDefeated: 0,
      superBossesDefeated: 0,
      durandalDefeated: false,
      bloodDiscountUsed: false,
      recentScores: [],
      recentHistory: [],
      maxSingleRoll: 0,
      lastLog: null,
      runToken: null,
      ownerKey: activeOwnerKey,
      bestScore: bestScore || 0,
      bestRound: bestRound || 0
    };
  }

  function getSaveKeyFor(owner) {
    return ROGUE_SAVE_PREFIX + (owner || 'guest').toLowerCase();
  }

  function loadRun(owner) {
    const key = getSaveKeyFor(owner || activeOwnerKey);
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return freshRun(0, 0);
      const parsed = JSON.parse(raw);
      if (parsed.ownerKey && parsed.ownerKey !== (owner || activeOwnerKey)) return freshRun(0, 0);
      const merged = Object.assign(freshRun(0, 0), parsed);
      merged.ownerKey = owner || activeOwnerKey;
      // Never trust localStorage bestScore over server when logged in (server overrides via loadLeaderboard)
      if (merged && merged.status === 'active' && merged.boss && merged.boss.kind === 'compiler' && merged.boss.hp > 0 && merged.boss.turnsLeft <= 0) {
        merged.boss.turnsLeft = 1;
        merged.boss.suddenDeathUsed = true;
      }
      return merged;
    } catch (e) {
      return freshRun(0, 0);
    }
  }

  let run = freshRun(0, 0);
  let bridge = null;
  let subTab = 'run';
  let catalogCat = 'TODAS';
  let runStartPromise = null;

  function saveRun() {
    try {
      run.ownerKey = activeOwnerKey;
      localStorage.setItem(getSaveKeyFor(activeOwnerKey), JSON.stringify(run));
    } catch (e) {}
  }

  async function ensureServerRunToken() {
    if (!bridge || !bridge.apiRequest || bridge.isPreview()) return null;
    if (!bridge.getNick || !bridge.getNick()) return null;
    if (run.runToken) return run.runToken;
    if (runStartPromise) return runStartPromise;
    runStartPromise = bridge.apiRequest('/api/roguelike/start', 'POST', {}).then(function (res) {
      runStartPromise = null;
      if (res && res.ok && res.data && res.data.ok && res.data.runToken) {
        run.runToken = res.data.runToken;
        if (res.data.seasonId) currentSeasonId = Number(res.data.seasonId);
        if (res.data.resetEpoch && Number(res.data.resetEpoch) > getLocalResetEpoch()) {
          try { localStorage.setItem(ROGUE_EPOCH_KEY, String(res.data.resetEpoch)); } catch (e) {}
        }
        saveRun();
        return run.runToken;
      }
      return null;
    }).catch(function () {
      runStartPromise = null;
      return null;
    });
    return runStartPromise;
  }

  function countCard(id) {
    return (run.cards && run.cards[id]) ? run.cards[id] : 0;
  }

  // Sector Pressure (every 12 rounds) + Sector Mitigation Cards + High-Life Overload Drain
  function getLifeSafeCap() {
    return Math.max(4, LIFE_SAFE_CAP + countCard('cryo_filter') * 3 + countCard('d100_immortal') * 6 + countCard('d100_eternal_bastion') * 8 - countCard('glass_protocol') * 2);
  }

  const MARATHON_ZONES = [
    { min: 1,  max: 6,  name: 'PERIMETER',    sub: 'EXPANSÃO EXTERNA',    color: '#c6ff00' },
    { min: 7,  max: 15, name: 'DIRE MARSH',   sub: 'PÂNTANO ANÔMALO',     color: '#f59e0b' },
    { min: 16, max: 24, name: 'OUTPOST',      sub: 'COMPLEXO PINWHEEL',   color: '#ff5733' },
    { min: 25, max: 30, name: 'CRYO ARCHIVE', sub: 'NAVE UESC MARATHON',  color: '#38bdf8' }
  ];

  const SUPER_BOSS_NAMES = {
    3:  'SENTINELA DE PERÍMETRO',
    6:  'VIGIA ALFA DO PERÍMETRO',
    9:  'STALKER DA ANOMALIA',
    12: 'COMPILADOR DO PÂNTANO',
    15: 'COLOSSO DE NIGHT MARSH',
    18: 'TORRETA PINWHEEL',
    21: 'INQUISIDOR DA UESC',
    24: 'COMPILADOR APEX PINWHEEL',
    27: 'GUARDIÃO DO COFRE CRYO',
    30: 'DURANDAL // IA RAMPANTE'
  };

  function getMarathonZone(sectorNum) {
    const s = Math.max(1, Number(sectorNum || 1));
    if (s <= 6)  return { id: 'perimeter', name: 'PERIMETER', color: '#c6ff00' };
    if (s <= 15) return { id: 'marsh',     name: 'DIRE MARSH', color: '#f59e0b' };
    if (s <= 24) return { id: 'outpost',   name: 'OUTPOST ORBITAL', color: '#ff2e55' };
    if (s <= 30) return { id: 'cryo',      name: 'CRYO ARCHIVE', color: '#38bdf8' };
    if (s <= 33) return { id: 'tycho',     name: 'NÚCLEO TYCHO', color: '#ff3b5c' };
    return { id: 'void', name: 'THE VOID', color: '#c084fc' };
  }

  function getLifeOverloadInfo(livesCount) {
    const lv = typeof livesCount === 'number' ? livesCount : run.lives;
    const cryoMit = Math.min(1, countCard('cryo_filter'));
    if (lv >= 31) {
      const dr = Math.max(6, 8 - cryoMit);
      return {
        tier: 4,
        drain: dr,
        wipeAdd: 3,
        scoreMult: 0.50,
        blockShield: true,
        label: '☢ HIPER-SATURAÇÃO (' + lv + ' VIDAS): +' + dr + ' DRENO · WIPE +3 FACES · -50% PTS · SEM ESCUDO — QUEIME VIDAS JÁ!'
      };
    }
    if (lv >= 26) {
      const dr = Math.max(4, 5 - cryoMit);
      return {
        tier: 3,
        drain: dr,
        wipeAdd: 2,
        scoreMult: 0.70,
        blockShield: false,
        label: '☠ COLAPSO BIOLÓGICO (' + lv + ' VIDAS): +' + dr + ' DRENO · WIPE +2 FACES · -30% PTS — GASTE NO TERMINAL!'
      };
    }
    if (lv >= 21) {
      const dr = Math.max(2, 3 - cryoMit);
      return {
        tier: 2,
        drain: dr,
        wipeAdd: 1,
        scoreMult: 0.85,
        blockShield: false,
        label: '🔥 SOBRECARGA CRÍTICA (' + lv + ' VIDAS): +' + dr + ' DRENO · WIPE +1 FACE · -15% PTS — GASTE NO TERMINAL!'
      };
    }
    if (lv >= 16) {
      return {
        tier: 1,
        drain: 1,
        wipeAdd: 0,
        scoreMult: 1,
        blockShield: false,
        label: '⚠ ALERTA DE SOBRECARGA (' + lv + ' VIDAS): +1 DRENO EXTRA/LANCE'
      };
    }
    return { tier: 0, drain: 0, wipeAdd: 0, scoreMult: 1, blockShield: false, label: '' };
  }

  function getExcessLifeDrain(livesCount) {
    return getLifeOverloadInfo(livesCount).drain;
  }

  function getSectorReduction() {
    const damper = Math.min(2, countCard('sector_damper'));
    const stab = Math.min(2, countCard('pressure_stabilizer'));
    const spht = Math.min(1, countCard('spht_armor'));
    const aegis = Math.min(2, countCard('d100_aegis') * 2);
    return Math.min(4, damper + stab + spht + aegis);
  }

  function getSectorInfo(nextRoundNum) {
    const r = typeof nextRoundNum === 'number' ? nextRoundNum : (run.round + 1);
    const sector = Math.max(1, Math.floor((r - 1) / SECTOR_ROUNDS) + 1);
    const zone = getMarathonZone(sector);
    const sectorReduction = getSectorReduction();
    const baseSectorCost = 1 + Math.floor((Math.min(30, sector) - 1) / 3);
    const effectiveSectorCost = Math.max(1, baseSectorCost - sectorReduction);
    const titanExtra = countCard('titan_overload');
    const rollCost = effectiveSectorCost + titanExtra;
    const overload = getLifeOverloadInfo(run.lives);
    const excessDrain = overload.drain;
    const totalCost = rollCost + excessDrain;
    const baseWipe = sector >= 5 ? 3 : sector >= 3 ? 2 : 1;
    const pactWipeAdd = countCard('singularity_pact');
    const wipeMaxFace = Math.min(7, baseWipe + overload.wipeAdd + pactWipeAdd);
    const sectorPointMult = Number((1 + (sector - 1) * 0.25).toFixed(2));
    return {
      sector: sector,
      zone: zone,
      sectorReduction: sectorReduction,
      effectiveSectorCost: effectiveSectorCost,
      rollCost: rollCost,
      titanExtra: titanExtra,
      excessDrain: excessDrain,
      overload: overload,
      totalCost: totalCost,
      wipeMaxFace: wipeMaxFace,
      sectorPointMult: sectorPointMult
    };
  }

  function getMaxShields() {
    return MAX_SHIELDS;
  }

  function addShields(amount) {
    if (amount > 0 && run.lives >= 31) return 0;
    const prev = run.shields;
    run.shields = Math.min(getMaxShields(), run.shields + amount);
    return run.shields - prev;
  }

  function getTotalDicePerRoll() {
    const infUncapped = !!(run && run.infinityChaosMode);
    const hasD100Dice = countCard('d100_dice_storm') > 0 || countCard('d100_singularity_forge') > 0 || countCard('d100_infinity_breaker') > 0 || countCard('d100_void_cataclysm') > 0;
    const rawD20 = countCard('double_shot') + countCard('quantum_swarm') * 2 + countCard('crit_rain') + countCard('singularity') + countCard('titan_overload') + countCard('compiler_code') + countCard('chaos_catalyst') + countCard('void_heart') + countCard('d100_dice_storm') * 2 + countCard('d100_singularity_forge') + countCard('d100_infinity_breaker') * 2 + countCard('d100_void_cataclysm') * 2;
    const rawD12 = countCard('phantom_d12') + countCard('quantum_recoil') + countCard('void_heart') + countCard('d100_dice_storm') + countCard('d100_singularity_forge') + countCard('d100_void_cataclysm') * 2;
    const rawD6 = countCard('mida_d6') * 2 + countCard('singularity') + countCard('quantum_recoil') + countCard('d100_singularity_forge') * 2 + countCard('d100_void_cataclysm') * 2;
    if (infUncapped) {
      return { d20: 1 + rawD20, d12: rawD12, d6: rawD6, uncapped: true };
    }
    const capD20 = hasD100Dice ? 7 : 5;
    const capD12 = hasD100Dice ? 3 : 2;
    const capD6 = hasD100Dice ? 6 : 4;
    return {
      d20: 1 + Math.min(capD20, rawD20),
      d12: Math.min(capD12, rawD12),
      d6: Math.min(capD6, rawD6),
      uncapped: false
    };
  }

  function formatDiceSummary(d) {
    const parts = [d.d20 + '×D20'];
    if (d.d12 > 0) parts.push(d.d12 + '×D12');
    if (d.d6 > 0) parts.push(d.d6 + '×D6');
    return parts.join('+');
  }

  function rarityWeight(rarity, luckStacks) {
    const base = rarity === 'COMUM' ? 32 : rarity === 'RARA' ? 28 : rarity === 'ÉPICA' ? 22 : rarity === 'CAOS' ? 16 : 8;
    if (luckStacks > 0 && (rarity === 'ÉPICA' || rarity === 'CAOS' || rarity === 'LENDÁRIA')) {
      return base + luckStacks * 14;
    }
    return base;
  }

  function buildDraft(faceRolled, excludeIds, highRarityOnly, bossRelicDraft, d100PrismaticDraft) {
    const exclude = excludeIds || [];
    const luck = countCard('runner_luck');
    const picked = [];

    if (d100PrismaticDraft) {
      let d100Pool = CARDS.filter(function (c) { return !!c.d100Only && exclude.indexOf(c.id) === -1; });
      if (d100Pool.length < 3) {
        d100Pool = CARDS.filter(function (c) { return !!c.d100Only; });
      }
      while (picked.length < 3 && d100Pool.length > 0) {
        const i = Math.floor(Math.random() * d100Pool.length);
        picked.push(d100Pool[i].id);
        d100Pool.splice(i, 1);
      }
      return picked;
    }

    if (bossRelicDraft) {
      const bossPool = CARDS.filter(function (c) { return !!c.bossOnly && exclude.indexOf(c.id) === -1; });
      while (picked.length < 3 && bossPool.length > 0) {
        const i = Math.floor(Math.random() * bossPool.length);
        picked.push(bossPool[i].id);
        bossPool.splice(i, 1);
      }
      if (picked.length >= 3) return picked;
    }

    if (!highRarityOnly && !bossRelicDraft && faceRolled) {
      const faceCard = CARD_BY_FACE[faceRolled] || CARD_BY_FACE[2];
      if (exclude.indexOf(faceCard.id) === -1) picked.push(faceCard.id);
    }

    const pool = CARDS.filter(function (c) {
      if (c.d100Only) return false;
      if (c.bossOnly && !bossRelicDraft) return false;
      if (picked.indexOf(c.id) !== -1 || exclude.indexOf(c.id) !== -1) return false;
      if (highRarityOnly || bossRelicDraft) return c.rarity === 'ÉPICA' || c.rarity === 'CAOS' || c.rarity === 'LENDÁRIA';
      return true;
    });

    while (picked.length < 3 && pool.length > 0) {
      let totalW = 0;
      pool.forEach(function (c) { totalW += rarityWeight(c.rarity, luck); });
      let r = Math.random() * totalW;
      let chosenIdx = 0;
      for (let i = 0; i < pool.length; i++) {
        r -= rarityWeight(pool[i].rarity, luck);
        if (r <= 0) { chosenIdx = i; break; }
      }
      picked.push(pool[chosenIdx].id);
      pool.splice(chosenIdx, 1);
    }
    return picked;
  }

  // ==================== BOSS & INVASION ENGINE (v2.5.0) ====================
  const SENTINEL_VARIANTS = [
    { id: 'interceptor', name: 'SENTINELA INTERCEPTADORA', badge: 'INVASÃO UESC', rule: 'META: D20 PRINCIPAL ≥ 10 · VITÓRIA: ×1.8 PTS + 1 VIDA · DERROTA: -1 VIDA' },
    { id: 'parasite', name: 'SENTINELA PARASITA', badge: 'INVASÃO UESC', rule: 'META: SOMA DOS DADOS ≥ 16 · VITÓRIA: ×1.8 PTS + 1 ESCUDO · DERROTA: -1 VIDA' },
    { id: 'containment', name: 'SENTINELA DE CONTENÇÃO', badge: 'INVASÃO UESC', rule: 'META: D20 PRINCIPAL ≥ 12 · VITÓRIA: ×2.0 PTS + 1 REROLL · DERROTA: -1 VIDA' }
  ];

  function getCompilerStageInfo(nextRound) {
    const sec = getSectorInfo(nextRound);
    const compCleared = Number(run.compilersDefeated || 0);
    if (compCleared >= 2 || sec.sector >= 5) {
      return {
        stage: 3,
        name: 'COMPILADOR APEX DA UESC',
        tag: 'ESTÁGIO 3 // COMPILADOR APEX',
        badge: 'CHEFÃO APEX · 3 SEGMENTOS + 2 DRONES',
        hpMult: 2.65,
        segments: 3,
        drones: 2,
        dmgMin: 2,
        dmgMax: 5,
        blockExtraDie: false,
        rule: '3 SEGMENTOS DE ESCUDO + 2 DRONES (CURAM 10%/TURNO ATÉ QUEBRAR SEGMENTO) · CONTRA-ATAQUE 2–5 · VITÓRIA: CURA TOTAL & RELÍQUIA APEX!'
      };
    }
    if (compCleared >= 1 || sec.sector >= 3) {
      return {
        stage: 2,
        name: 'COMPILADOR BLINDADO DA UESC',
        tag: 'ESTÁGIO 2 // COMPILADOR BLINDADO',
        badge: 'CHEFÃO BLINDADO · 3 SEGMENTOS',
        hpMult: 2.40,
        segments: 3,
        drones: 0,
        dmgMin: 1,
        dmgMax: 4,
        blockExtraDie: true,
        rule: '3 SEGMENTOS DE ESCUDO · BLOQUEIA 1 DADO EXTRA/TURNO · CONTRA-ATAQUE 1–4 · QUEBRAR SEGMENTO DÁ +25% DANO & +1 ESCUDO!'
      };
    }
    return {
      stage: 1,
      name: 'COMPILADOR BASE DA UESC',
      tag: 'ESTÁGIO 1 // COMPILADOR BASE',
      badge: 'CHEFÃO BASE · 2 SEGMENTOS',
      hpMult: 2.15,
      segments: 2,
      drones: 0,
      dmgMin: 1,
      dmgMax: 3,
      blockExtraDie: false,
      rule: '2 SEGMENTOS DE ESCUDO (BARREIRA 50% NO TURNO 1) · CONTRA-ATAQUE 1–3 · CRÍTICO 18–20 VAZA 30% · ESCUDO 3/3 EVITA WIPE!'
    };
  }

  function calcCompilerHp(nextRound, stageInfo) {
    const st = stageInfo || getCompilerStageInfo(nextRound);
    const d = getTotalDicePerRoll();
    const sec = getSectorInfo(nextRound);

    // 1. Estima soma média real dos dados em mãos (no Estágio 2, já desconta o 1 dado extra bloqueado!)
    let effD20 = d.d20, effD12 = d.d12, effD6 = d.d6;
    if (st.blockExtraDie) {
      if (effD6 > 0) effD6 -= 1;
      else if (effD12 > 0) effD12 -= 1;
      else if (effD20 > 1) effD20 -= 1;
    }
    const estSum = effD20 * 11.2 + effD12 * 6.8 + effD6 * 3.6;
    const extraCount = Math.max(0, (effD20 - 1) + effD12 + effD6);

    // 2. Estima multiplicador real do deck + nível do setor
    let estMult = Math.max(1, run.mult) * sec.sectorPointMult;
    if (countCard('growing_fury') > 0) estMult += 0.35 * extraCount * countCard('growing_fury');
    if (countCard('sector_resonance') > 0) estMult += 0.4 * sec.sector * countCard('sector_resonance');
    if (countCard('surgical_focus') > 0) estMult *= 1.32;
    if (countCard('voltage_peak') > 0 && estSum >= 22) estMult *= 1.48;
    if (countCard('unstable_core') > 0) estMult *= 1.65;
    if (countCard('glass_cannon') > 0 && run.shields === 0) estMult *= 1.65;
    if (countCard('critical_surge') > 0) estMult *= 1.25;
    if (countCard('watcher_core') > 0) estMult *= (1 + countCard('watcher_core') * 0.35);

    const theoreticalRoll = Math.max(120, estSum * estMult);

    // 3. Mistura o poder teórico com a média real das últimas 5 rodadas (filtrando picos isolados de Vigia/Sobrecarga!)
    const rec = Array.isArray(run.recentScores) ? run.recentScores : [];
    let recentAvg = 0;
    if (rec.length > 0) {
      const capped = rec.map(function (v) { return Math.min(v, theoreticalRoll * 1.8); });
      recentAvg = capped.reduce(function (a, b) { return a + b; }, 0) / capped.length;
    }
    const powerBaseline = recentAvg > 0
      ? (theoreticalRoll * 0.55 + Math.min(recentAvg, theoreticalRoll * 1.35) * 0.45)
      : theoreticalRoll;

    // 4. Multiplicador justo por estágio (2.15x / 2.40x / 2.65x) + piso suave pelo nível de cartas/setor
    const stageMult = st.stage >= 3 ? 2.65 : st.stage === 2 ? 2.40 : 2.15;
    const levelFloor = Math.round((400 + sec.sector * 220 + (run.totalCards || 0) * 35) * (0.85 + st.stage * 0.15));
    const raw = Math.max(levelFloor, Math.round(powerBaseline * stageMult));
    const roundStep = raw >= 10000 ? 500 : raw >= 2000 ? 100 : 50;
    return Math.max(550, Math.round(raw / roundStep) * roundStep);
  }

  function compilerRollToDamage(rollVal, dmgMin, dmgMax) {
    const lo = typeof dmgMin === 'number' ? dmgMin : 1;
    const hi = typeof dmgMax === 'number' ? dmgMax : 5;
    const span = Math.max(1, hi - lo + 1);
    const bucket = Math.min(span - 1, Math.floor(((Math.max(1, Math.min(20, rollVal)) - 1) / 20) * span));
    return lo + bucket;
  }

  function spawnCompilerAttackDieVisual(compRoll, dmgLives, playerParried) {
    if (bridge && bridge.spawnEnemyDie3D) bridge.spawnEnemyDie3D('compiler', compRoll, { playerWon: Boolean(playerParried) });
    const layer = document.getElementById('rogueBossDieLayer');
    if (!layer) return;
    layer.innerHTML = '';
    const card = document.createElement('div');
    card.className = 'vigia-die-card compiler-atk';
    card.innerHTML =
      '<div class="vigia-die-poly">' +
        '<svg viewBox="0 0 64 64" aria-hidden="true">' +
          '<polygon points="32,3 57,17.5 57,46.5 32,61 7,46.5 7,17.5" fill="rgba(22,6,10,0.96)" stroke="#9dff2b" stroke-width="2.8"/>' +
          '<polygon points="32,12 49,22 49,42 32,52 15,42 15,22" fill="none" stroke="#ff2e55" stroke-opacity="0.7" stroke-width="1.5"/>' +
        '</svg>' +
        '<span class="vigia-die-num">' + compRoll + '</span>' +
      '</div>' +
      '<span class="vigia-die-label">D20 COMPILADOR: ' + compRoll + ' · -' + dmgLives + (dmgLives === 1 ? ' VIDA!' : ' VIDAS!') + '</span>';
    layer.appendChild(card);
    setTimeout(function () {
      if (card.parentNode === layer) layer.removeChild(card);
    }, 3400);
  }

  function playCompilerFinalAttackAnimation(isPreviewOnly, isIntercepted) {
    const overlay = document.getElementById('rogueCompilerOverlay');
    const arena = document.getElementById('arenaWrap');
    const turnEl = document.getElementById('rogueCompilerTurn');
    if (!overlay) return;
    if (turnEl && isPreviewOnly) turnEl.textContent = 'TURNO 3/3 · ANIQUILAÇÃO';
    const bannerEl = overlay.querySelector('.rco-laser-banner');
    if (bannerEl) bannerEl.textContent = isIntercepted ? '🛡 ESCUDO 3/3 INTERCEPTOU O LASER // ÚLTIMO FÔLEGO!' : "COLAPSO S'PHT // ANIQUILAÇÃO TOTAL";
    overlay.classList.toggle('survive-laser', !!isIntercepted);
    overlay.classList.remove('defeated', 'final-attack');
    overlay.classList.add('active');
    void overlay.offsetWidth;
    overlay.classList.add('final-attack');
    if (arena) {
      arena.classList.remove('compiler-wipe-flash');
      void arena.offsetWidth;
      arena.classList.add('compiler-wipe-flash');
    }
    if (bridge && bridge.playCompilerUlt) bridge.playCompilerUlt(); triggerBossLaserBlast();
    if (bridge && bridge.triggerGlitch) bridge.triggerGlitch('fail');
    setTimeout(function () {
      overlay.classList.remove('final-attack', 'survive-laser');
      if (arena) arena.classList.remove('compiler-wipe-flash');
      if (isPreviewOnly || isIntercepted) {
        syncArenaBossVisuals();
      } else {
        overlay.classList.remove('active');
      }
    }, 3450);
  }

  function triggerBossAttackFx(fxKind, customLabel) {
    const layer = document.getElementById('bossAttackFxLayer');
    if (!layer) return;
    layer.className = 'boss-attack-fx-layer active fx-' + (fxKind || 'slash');
    layer.innerHTML = '<div class="bafx-visual"></div>' + (customLabel ? ('<div class="bafx-label">' + customLabel + '</div>') : '');
    clearTimeout(layer._fxTimer);
    layer._fxTimer = setTimeout(function () {
      layer.className = 'boss-attack-fx-layer';
      layer.innerHTML = '';
    }, 1050);
  }

  function openVoidInfinityChoiceModal() {
    const modal = document.getElementById('voidInfinityModal');
    if (!modal) return;
    run.awaitingInfinityChoice = true;
    modal.style.display = 'flex';
    const btnInf = document.getElementById('vimContinueInfBtn');
    const btnEnd = document.getElementById('vimEndRunBtn');
    if (btnInf && !btnInf._bound) {
      btnInf._bound = true;
      btnInf.addEventListener('click', function () {
        modal.style.display = 'none';
        run.awaitingInfinityChoice = false;
        run.infinityChaosMode = true;
        run.infinityChaosLevel = (run.infinityChaosLevel || 0) + 1;
        run.lives += 10;
        addShields(2);
        if (bridge && bridge.showToast) bridge.showToast('♾ BATALHA INFINITA ATIVA! CAP DE DADOS REMOVIDO — PURO CAOS DE CHEFES!');
        saveRun();
        render();
      });
    }
    if (btnEnd && !btnEnd._bound) {
      btnEnd._bound = true;
      btnEnd.addEventListener('click', function () {
        modal.style.display = 'none';
        run.awaitingInfinityChoice = false;
        run.status = 'victory_durandal';
        if (bridge && bridge.showToast) bridge.showToast('🏁 RUN ENCERRADA COM HONRA! RECORDE SALVO NO TOP 10!');
        saveRun();
        render();
      });
    }
  }

  function pickSuperBossIntent(boss) {
    if (!boss) return 'attack';
    const ph = boss.phase || 1;
    const wipeNeeded = boss.wipeMax || ((boss.isDurandal && ph >= 2) ? 2 : 3);
    if ((boss.wipeCharge || 0) >= wipeNeeded) return 'wipe_final';
    let pool;
    if (boss.isVoidEntity && ph === 3) {
      pool = ['omni_eclipse', 'rampant_collapse', 'inquisition_beam', 'void_singularity', 'parry_orbital', 'wipe_charge', 'omni_eclipse'];
    } else if (boss.isVoidEntity && ph === 2) {
      pool = ['void_singularity', 'rampant_collapse', 'dual_d20', 'parry_orbital', 'wipe_charge', 'void_singularity'];
    } else if (boss.isTycho && ph === 2) {
      pool = ['inquisition_beam', 'rampant_collapse', 'dual_d20', 'parry_orbital', 'wipe_charge', 'inquisition_beam'];
    } else if (boss.isDurandal && ph >= 2) {
      pool = ['rampant_collapse', 'wipe_charge', 'dual_d20', 'parry_orbital', 'wipe_charge', 'rampant_collapse', 'wipe_charge', 'attack'];
    } else if (boss.isDurandal) {
      pool = ['dual_d20', 'wipe_charge', 'parry_orbital', 'defend', 'wipe_charge', 'attack'];
    } else {
      pool = ['attack', 'defend', 'dual_d20', 'parry_orbital', 'wipe_charge'];
    }
    let chosen = pool[Math.floor(Math.random() * pool.length)];
    if (chosen === boss.lastIntent) {
      chosen = pool[(pool.indexOf(chosen) + 1) % pool.length];
    }
    boss.lastIntent = chosen;
    return chosen;
  }

  function formatSuperBossIntent(intent, isDurandal) {
    if (intent === 'wipe_final') return isDurandal ? '☠ WIPE FINAL: "ESCAPE WILL MAKE ME GOD" (PARRY+ESCUDO OU D100!)' : '☠ WIPE FINAL PRONTO! QUEBRE COM D100 OU PARRY+ESCUDO!';
    if (intent === 'omni_eclipse') return '🌑 ECLIPSE ONIPOTENTE (VULTO PRETO) — DUPLO D20 + PARRY REFLETIDO (-8 VIDAS, -1 ESCUDO & +1 WIPE)!';
    if (intent === 'inquisition_beam') return '⚡ FEIXE INQUISITORIAL (TYCHO F2) — LASER LETAL (-6 VIDAS & -1 ESCUDO SE PERDER O DUELO)!';
    if (intent === 'void_singularity') return '🕳 SINGULARIDADE ABISSAL (VOID F2/F3) — DUPLO D20 CÓSMICO (-7 VIDAS & +1 WIPE)!';
    if (intent === 'wipe_charge') return '⚡ CARREGANDO WIPE FINAL (+1 CARGA) — CAUSE DANO ALTO PARA INTERROMPER!';
    if (intent === 'rampant_collapse') return '☄ COLAPSO RAMPANTE (FASE 2+) — DUPLO D20 LETAL (-7 VIDAS & -1 ESCUDO SE PERDER)!';
    if (intent === 'dual_d20') return '🎲🎲 DUPLO D20 HOSTIL — 2 DADOS VERMELHOS SIMULTÂNEOS NA ARENA!';
    if (intent === 'parry_orbital') return '🛡 PARRY ORBITAL — REFLETE DANO SE VOCÊ NÃO USAR PARRY OU REROLL!';
    if (intent === 'defend') return '🧱 BARREIRA RAMPANTE — REDUZ 50% DO DANO (QUEBRE COM CRÍTICO 18+ OU D100)!';
    return '⚔ ATAQUE DIRETO — DUELO D20 CONTRA O CHEFE!';
  }

  function calcSuperBossHp(nextRound, nextSec, isDurandal) {
    const d = getTotalDicePerRoll();
    const sec = getSectorInfo(nextRound);
    const estSum = d.d20 * 11.2 + d.d12 * 6.8 + d.d6 * 3.6;
    const extraCount = Math.max(0, (d.d20 - 1) + d.d12 + d.d6);
    let estMult = Math.max(1, run.mult) * sec.sectorPointMult;
    if (countCard('growing_fury') > 0) estMult += 0.35 * extraCount * countCard('growing_fury');
    if (countCard('sector_resonance') > 0) estMult += 0.4 * sec.sector * countCard('sector_resonance');
    if (countCard('surgical_focus') > 0) estMult *= 1.32;
    if (countCard('voltage_peak') > 0 && estSum >= 22) estMult *= 1.48;
    const estTurnDmg = Math.max(180, Math.round(estSum * estMult));

    // Usa mediana das últimas rodadas (imune a 1 pico isolado de D100) combinada ao poder real da build
    let blendedDps = estTurnDmg;
    if (run.recentScores && run.recentScores.length > 0) {
      const sorted = run.recentScores.slice().sort(function (a, b) { return a - b; });
      const mid = Math.floor(sorted.length / 2);
      const medianRecent = sorted.length % 2 === 1
        ? sorted[mid]
        : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
      const clampedRecent = Math.max(Math.round(estTurnDmg * 0.65), Math.min(Math.round(estTurnDmg * 1.45), medianRecent));
      blendedDps = Math.round(estTurnDmg * 0.60 + clampedRecent * 0.40);
    }

    // Escalonamento progressivo adaptativo à build + escalada exponencial real no Modo Infinito
    const infTier = run.infinityChaosMode ? Math.max(1, (run.infinityBossTier || 0) + 1) : 0;
    const chaosBoost = run.infinityChaosMode
      ? ((1.0 + infTier * 0.25) * Math.pow(1.07, Math.min(40, infTier)) * (1.0 + Math.max(0, nextRound - 360) * 0.012))
      : 1.0;
    const roundScale = nextRound > 180 ? (1.0 + (nextRound - 180) * 0.0032) : 1.0;
    const targetTurns = isDurandal
      ? (6.8 + Math.min(4.5, Math.max(0, nextSec - 30) * 0.14) + Math.min(5.0, infTier * 0.35))
      : (4.0 + (nextSec / 30) * 2.4 + Math.min(3.5, infTier * 0.25));
    const minFloor = isDurandal ? Math.round(14000 * roundScale * chaosBoost) : Math.max(1600, Math.round(nextSec * 440 * chaosBoost));
    return Math.max(minFloor, Math.round(blendedDps * targetTurns * roundScale * chaosBoost));
  }

  function prepareNextEncounter() {
    if (run.status !== 'active') return;
    if (run.boss && run.boss.kind === 'superboss' && run.boss.hp > 0) {
      syncArenaBossVisuals();
      return;
    }
    const nextRoundPre = run.round + 1;
    const nextSec = Math.floor((nextRoundPre - 1) / SECTOR_ROUNDS) + 1;
    const isChaosRandomBoss = !!(run.infinityChaosMode && !run.boss && (nextRoundPre % 4 === 0));
    let chaosPick = '';
    if (isChaosRandomBoss) {
      const chaosPool = ['void', 'tycho', 'omega', 'durandal', 'echo', 'super'];
      chaosPick = chaosPool[Math.floor(Math.random() * chaosPool.length)];
    }
    const isTychoRound = ((nextRoundPre === 198) || chaosPick === 'tycho') && (!run.boss);
    const isVoidEntityRound = (((nextRoundPre >= 360 && nextRoundPre % 60 === 0) && !run.infinityChaosMode) || chaosPick === 'void') && (!run.boss);
    const isDurandalOmegaRound = ((nextRoundPre === 300) || chaosPick === 'omega') && (!run.boss);
    const isEchoRound = (((nextRoundPre >= 200 && nextRoundPre % 10 === 0 && nextRoundPre !== 300 && !isVoidEntityRound) && !run.infinityChaosMode) || chaosPick === 'echo') && (!run.boss);
    const isChaosDurandal = (chaosPick === 'durandal') && (!run.boss);
    const isSuperBossRound = ((nextRoundPre % (SECTOR_ROUNDS * 3) === 0) && nextSec <= 30 && (!run.boss)) || isTychoRound || isDurandalOmegaRound || isEchoRound || isVoidEntityRound || isChaosDurandal || (chaosPick === 'super' && !run.boss);
    if (isSuperBossRound) {
      const isEcho = isEchoRound;
      const isOmega = isDurandalOmegaRound;
      const isTycho = isTychoRound;
      const isVoidEntity = isVoidEntityRound;
      const isDurandal = (nextSec === 30) || isOmega || isEcho || isTycho || isVoidEntity || isChaosDurandal;
      const baseHp = calcSuperBossHp(nextRoundPre, Math.min(30, nextSec), isDurandal);
      const hp = isEcho ? Math.round(baseHp * 0.56) : (isTycho ? Math.round(baseHp * 0.92) : (isVoidEntity ? Math.round(baseHp * 1.35) : (isOmega ? Math.round(baseHp * 1.18) : baseHp)));
      const sb = {
        kind: 'superboss',
        isDurandal: isDurandal,
        isEchoDurandal: isEcho,
        isDurandalOmega: isOmega,
        isTycho: isTycho,
        isVoidEntity: isVoidEntity,
        sector: nextSec,
        name: isVoidEntity ? "W'RKNCACNTER // ENTIDADE DO VOID" : (isTycho ? 'TYCHO // IA INQUISIDORA' : (isEcho ? 'ECO DE DURANDAL' : (isOmega ? 'DURANDAL // ÔMEGA RAMPANTE' : (SUPER_BOSS_NAMES[nextSec] || ('SUPER CHEFE SETOR ' + nextSec))))),
        badge: isVoidEntity
          ? ('👁 ENTIDADE CÓSMICA // THE VOID · RODADA ' + nextRoundPre)
          : (isTycho
              ? '⚔ IA INQUISIDORA // SETOR 33 · NÚCLEO TYCHO'
              : (isEcho
                  ? ('ANOMALIA DE CÓDIGO // RODADA ' + nextRoundPre + ' · ECO')
                  : (isOmega
                      ? '☠ PROTOCOLO ABISMO // RODADA 300 · DURANDAL ÔMEGA'
                      : (isDurandal ? 'CHEFE FINAL // SETOR 30 · CRYO ARCHIVE' : ('SUPER CHEFE // SETOR ' + nextSec + ' · ' + getMarathonZone(nextSec).name))))),
        rule: isVoidEntity
          ? '3 FASES CÓSMICAS (F3: VULTO PRETO COM TODAS AS HABILIDADES DO JOGO!) · DROP: +1.000 ₵, +8 ◈ & [ARAUTO DO VOID]!'
          : (isTycho
              ? '2 FASES (F2: SOBRECARGA LETAL) · SENTENÇA DE INQUISIÇÃO · DROP: +250 ₵ & +3 ◈ · ABRE O PORTAL DO VOID!'
              : (isEcho
                  ? 'CÓPIA DE CÓDIGO VERDE · 1 FASE ÁGIL · DROP: +120 ₵ & +2 ◈ · NÃO CONTA PARA EXTERMINADOR DE IA!'
                  : (isOmega
                      ? 'VERSÃO ULTRA AGRESSIVA (2 FASES) · +100% HP NA FASE 2 · CONTA PARA EXTERMINADOR DE IA!'
                      : (isDurandal
                          ? '2 FASES · VITÓRIA DESBLOQUEIA CRYO RUNNER & LIBERA O NÚCLEO TYCHO / THE VOID!'
                          : 'SEM LIMITE DE TURNOS · DROP: +45 ₵ & +1 FRAGMENTO!')))),
        phase: 1,
        wipeMax: (isDurandal || isEcho || isOmega || isVoidEntity) ? 2 : 3,
        hp: hp,
        maxHp: hp,
        wipeCharge: 0,
        intent: 'attack',
        lastIntent: '',
        parryArmed: false,
        rerollArmed: false,
        armorShield: (isVoidEntity ? 2 : (isTycho ? 2 : (isOmega ? 2 : 0))) + (run.infinityChaosMode ? (1 + Math.floor(((run.infinityBossTier || 0) + 1) / 3)) : 0),
        armorShieldMax: (isVoidEntity ? 2 : (isTycho ? 2 : (isOmega ? 2 : 0))) + (run.infinityChaosMode ? (1 + Math.floor(((run.infinityBossTier || 0) + 1) / 3)) : 0),
        armorLabel: isVoidEntity ? 'VÉU DO HORIZONTE' : (isTycho ? 'FIREWALL INQUISITORIAL' : (isOmega ? 'ÉGIDE RAMPANTE' : (run.infinityChaosMode ? 'BLINDAGEM DO CAOS' : ''))),
        chaosTier: run.infinityChaosMode ? ((run.infinityBossTier || 0) + 1) : 0,
        chaosDmgBonus: run.infinityChaosMode ? Math.floor(((run.infinityBossTier || 0) + 2) / 2) : 0,
        chaosRegenPct: run.infinityChaosMode ? Math.min(0.08, 0.015 + Math.floor(((run.infinityBossTier || 0) + 1) / 2) * 0.01) : 0,
        bossRerollsLeft: (isOmega ? 3 : (isDurandal ? 2 : 1)) + (run.infinityChaosMode ? Math.min(4, Math.floor(((run.infinityBossTier || 0) + 1) / 3)) : 0),
        noTurnLimit: true
      };
      if (sb.chaosTier > 0) {
        sb.badge = '∞ CAOS NV.' + sb.chaosTier + ' // ' + sb.badge;
        sb.rule = '∞ CAOS NV.' + sb.chaosTier + ' (+' + sb.chaosDmgBonus + 'V DANO · REGEN +' + Math.round(sb.chaosRegenPct * 100) + '% · ARMADURA ' + sb.armorShieldMax + ') · ' + sb.rule;
      }
      sb.intent = pickSuperBossIntent(sb);
      run.boss = sb;
      if (bridge && bridge.playBossAlarm) bridge.playBossAlarm('compiler');
      if (bridge && bridge.showToast) {
        bridge.showToast(isEcho
          ? ('🟢 ECO DE DURANDAL DETECTADO NA RODADA ' + nextRoundPre + '!')
          : (isOmega
              ? '☠ DURANDAL // ÔMEGA RAMPANTE DESPERTOU NA RODADA 300!'
              : (isDurandal ? '☠ DURANDAL DESPERTOU NO CRYO ARCHIVE (SETOR 30)!' : ('⚠ SUPER CHEFE: ' + sb.name + '!'))));
      }
      syncArenaBossVisuals();
      return;
    }
    if (run.boss && run.boss.kind === 'compiler' && run.boss.hp > 0) {
      if (run.boss.turnsLeft <= 0) {
        run.boss.turnsLeft = 1;
        run.boss.suddenDeathUsed = true;
      }
      syncArenaBossVisuals();
      return;
    }
    const nextRound = run.round + 1;
    const mod24 = nextRound % 24;
    if (mod24 === 22) {
      const st = getCompilerStageInfo(nextRound);
      const hp = calcCompilerHp(nextRound, st);
      run.boss = {
        kind: 'compiler',
        stage: st.stage,
        stageTag: st.tag,
        name: st.name,
        badge: st.badge,
        rule: st.rule,
        hp: hp,
        maxHp: hp,
        segments: st.segments,
        segmentsBroken: 0,
        dronesAlive: st.drones,
        blockExtraDie: st.blockExtraDie,
        dmgMin: st.dmgMin,
        dmgMax: st.dmgMax,
        coreBreakBoost: false,
        parryArmed: false,
        rerollArmed: false,
        bossRerollsLeft: 1,
        delayedOnce: false,
        suddenDeathUsed: false,
        turnsLeft: 3,
        maxTurns: 3
      };
      if (bridge && bridge.playBossAlarm) bridge.playBossAlarm('compiler');
      if (bridge && bridge.showToast) bridge.showToast('⚠ ALERTA: ' + st.name + ' (ESTÁGIO ' + st.stage + ') DESCENDO NA ARENA!');
    } else if (mod24 === 12) {
      run.boss = {
        kind: 'vigia',
        name: 'VIGIA DA UESC',
        badge: 'CHEFE DE SETOR',
        rule: 'DUELO D20 PRINCIPAL vs VIGIA: EMPATE OU VENÇA = ×2.5 PTS, +2 VIDAS, +1 ESCUDO & RELÍQUIA · DERROTA = SÓ VALE D20 PRINCIPAL & -5 VIDAS!',
        turnsLeft: 1,
        maxTurns: 1
      };
      if (bridge && bridge.playBossAlarm) bridge.playBossAlarm('vigia');
      if (bridge && bridge.showToast) bridge.showToast('⚠ CHEFE DE SETOR: VIGIA DA UESC DETECTADO!');
    } else if (nextRound >= 4 && mod24 !== 23 && mod24 !== 0 && Math.random() < 0.18) {
      const v = SENTINEL_VARIANTS[Math.floor(Math.random() * SENTINEL_VARIANTS.length)];
      run.boss = {
        kind: 'sentinel',
        variant: v.id,
        name: v.name,
        badge: v.badge,
        rule: v.rule,
        turnsLeft: 1,
        maxTurns: 1
      };
      if (bridge && bridge.playBossAlarm) bridge.playBossAlarm('sentinel');
      if (bridge && bridge.showToast) bridge.showToast('⚠ INVASÃO: ' + v.name + '!');
    } else {
      run.boss = null;
    }
    saveRun();
    syncArenaBossVisuals();
  }

  function spawnVigiaDieVisual(vigiaVal, playerWon) {
    if (bridge && bridge.spawnEnemyDie3D) bridge.spawnEnemyDie3D('vigia', vigiaVal, { playerWon: Boolean(playerWon) });
    const layer = document.getElementById('rogueBossDieLayer');
    if (!layer) return;
    layer.innerHTML = '';
    const card = document.createElement('div');
    card.className = 'vigia-die-card ' + (playerWon ? 'won' : 'lost');
    card.innerHTML =
      '<div class="vigia-die-poly">' +
        '<svg viewBox="0 0 64 64" aria-hidden="true">' +
          '<polygon points="32,3 57,17.5 57,46.5 32,61 7,46.5 7,17.5" fill="rgba(26,6,12,0.95)" stroke="#ff2e55" stroke-width="2.8"/>' +
          '<polygon points="32,12 49,22 49,42 32,52 15,42 15,22" fill="none" stroke="#ff7a96" stroke-opacity="0.45" stroke-width="1.3"/>' +
        '</svg>' +
        '<span class="vigia-die-num">' + vigiaVal + '</span>' +
      '</div>' +
      '<span class="vigia-die-label">D20 VIGIA: ' + vigiaVal + (playerWon ? ' · DERROTADO!' : ' · VENCEU DUELO!') + '</span>';
    layer.appendChild(card);
    setTimeout(function () {
      if (card.parentNode === layer) layer.removeChild(card);
    }, 4550);
  }

  function triggerCompilerHitVisual(dmg, defeated) {
    const isDurHit = !!(run.boss && run.boss.isDurandal);
    const unit = document.getElementById(isDurHit ? 'rogueDurandalUnit' : 'rogueCompilerUnit');
    const pop = document.getElementById('rogueCompilerDmgPop');
    const overlay = document.getElementById('rogueCompilerOverlay');
    if (unit) {
      unit.classList.remove('hit');
      void unit.offsetWidth;
      unit.classList.add('hit');
    }
    if (pop) {
      pop.textContent = '-' + dmg.toLocaleString('pt-BR') + ' HP';
      pop.classList.remove('show');
      void pop.offsetWidth;
      pop.classList.add('show');
    }
    if (defeated && overlay) {
      overlay.classList.add('defeated');
      setTimeout(function () {
        overlay.classList.remove('active', 'defeated');
      }, 820);
    }
  }

  function syncArenaBossVisuals() {
    const arena = document.getElementById('arenaWrap');
    const compOverlay = document.getElementById('rogueCompilerOverlay');
    const isRogue = !bridge || !bridge.isRogueMode || bridge.isRogueMode();
    const activeBoss = (isRogue && run.status !== 'dead_one' && run.status !== 'dead_lives' && run.status !== 'dead_boss' && run.status !== 'victory_durandal') ? run.boss : null;
    if (bridge && bridge.setDynamicBgm) {
      if (!isRogue) {
        bridge.setDynamicBgm({ mode: 'ambient' });
      } else if (activeBoss && activeBoss.hp > 0 && activeBoss.isVoidEntity) {
        const ph = activeBoss.phase || 1;
        const vMode = ph >= 3 ? 'wrkncacnter_p3' : (ph === 2 ? 'wrkncacnter_p2' : 'wrkncacnter_p1');
        bridge.setDynamicBgm({ mode: vMode, wipeOverdrive: (activeBoss.wipeCharge || 0) >= (ph >= 2 ? 1 : 2) });
      } else if (activeBoss && activeBoss.hp > 0 && activeBoss.isTycho) {
        const ph = activeBoss.phase || 1;
        bridge.setDynamicBgm({ mode: ph >= 2 ? 'tycho_p2' : 'tycho_p1', wipeOverdrive: (activeBoss.wipeCharge || 0) >= (ph >= 2 ? 1 : 2) });
      } else if (activeBoss && activeBoss.hp > 0 && activeBoss.isDurandal) {
        const isP2 = (activeBoss.phase === 2);
        bridge.setDynamicBgm({ mode: isP2 ? 'durandal_p2' : 'durandal', wipeOverdrive: (activeBoss.wipeCharge || 0) >= (isP2 ? 1 : 2) });
      } else if (activeBoss && activeBoss.hp > 0) {
        bridge.setDynamicBgm({ mode: 'boss' });
      } else {
        const curSec = getSectorInfo(Math.max(1, run.round || 1)).sector;
        const zKey = curSec <= 6 ? 'perimeter' : (curSec <= 15 ? 'marsh' : (curSec <= 24 ? 'outpost' : 'cryo'));
        bridge.setDynamicBgm({ mode: 'rogue_base', zone: zKey });
      }
    }

    if (arena) {
      arena.classList.toggle('boss-sentinel', !!(activeBoss && activeBoss.kind === 'sentinel'));
      arena.classList.toggle('boss-vigia', !!(activeBoss && activeBoss.kind === 'vigia'));
      arena.classList.toggle('boss-compiler', !!(activeBoss && (activeBoss.kind === 'compiler' || activeBoss.kind === 'superboss')));
      const curSecInfo = getSectorInfo(Math.max(1, run.round || 1));
      if (isRogue) {
        arena.setAttribute('data-biome', curSecInfo.zone.id);
      } else {
        arena.removeAttribute('data-biome');
      }
      const biomeBadge = document.getElementById('rogueSectorBiomeBadge');
      if (biomeBadge) {
        biomeBadge.style.display = isRogue ? 'inline-flex' : 'none';
        biomeBadge.textContent = 'SETOR ' + curSecInfo.sector + ' // ' + curSecInfo.zone.name;
        biomeBadge.setAttribute('data-biome', curSecInfo.zone.id);
      }
      const floatBar = document.getElementById('rogueQuickFloatBar');
      if (floatBar) {
        const showFloat = isRogue && run.status === 'active';
        floatBar.style.display = showFloat ? 'flex' : 'none';
        const d100F = document.getElementById('rqfD100Btn');
        const parryF = document.getElementById('rqfParryBtn');
        if (d100F) {
          const canD100 = (run.d100Charge || 0) > 0;
          d100F.classList.toggle('is-ready', canD100 && !run.d100Armed);
          d100F.classList.toggle('is-armed', !!run.d100Armed);
          d100F.classList.toggle('is-empty', !canD100 && !run.d100Armed);
          d100F.textContent = run.d100Armed ? '⚡ D100 ARMADO ✓' : ('⚡ D100 (' + (run.d100Charge || 0) + ')');
        }
        if (parryF) {
          const hasBoss = !!(activeBoss && activeBoss.hp > 0 && (activeBoss.kind === 'compiler' || activeBoss.kind === 'superboss'));
          const shCount = Number(run.shields || 0);
          const compilerLastTurn = !!(activeBoss && activeBoss.kind === 'compiler' && activeBoss.turnsLeft <= 1);
          const canParry = hasBoss && !compilerLastTurn && (shCount > 0 || !!activeBoss.parryArmed);
          parryF.style.display = hasBoss ? 'inline-flex' : 'none';
          parryF.classList.toggle('is-ready', canParry && !(activeBoss && activeBoss.parryArmed));
          parryF.classList.toggle('is-armed', !!(activeBoss && activeBoss.parryArmed));
          parryF.classList.toggle('is-empty', !canParry);
          parryF.textContent = (activeBoss && activeBoss.parryArmed)
            ? '🛡 PARRY ARMADO ✓'
            : (compilerLastTurn ? '🛡 PARRY (INDISP.)' : ('🛡 PARRY (' + shCount + ' ESC)'));
        }
      }
    }
    if (compOverlay) {
      const isSuper = !!(activeBoss && activeBoss.kind === 'superboss');
      const isDur = !!(isSuper && activeBoss.isDurandal);
      const isDurP2 = !!(isDur && activeBoss.phase === 2);
      const showComp = !!(activeBoss && (activeBoss.kind === 'compiler' || isSuper));
      compOverlay.classList.toggle('active', showComp);
      compOverlay.classList.toggle('is-superboss', isSuper);
      compOverlay.classList.toggle('is-durandal', isDur);
      const isEchoD = !!(isDur && activeBoss.isEchoDurandal);
      const isTychoB = !!(isDur && activeBoss.isTycho);
      const isVoidB = !!(isDur && activeBoss.isVoidEntity);
      const bossPh = activeBoss ? (activeBoss.phase || 1) : 1;
      compOverlay.classList.toggle('is-durandal-p2', isDurP2 && !isTychoB && !isVoidB);
      compOverlay.classList.toggle('is-durandal-echo', isEchoD);
      compOverlay.classList.toggle('is-durandal-omega', !!(isDur && activeBoss.isDurandalOmega));
      compOverlay.classList.toggle('is-tycho', isTychoB);
      compOverlay.classList.toggle('is-tycho-p2', isTychoB && bossPh >= 2);
      compOverlay.classList.toggle('is-void-entity', isVoidB);
      compOverlay.classList.toggle('is-void-p2', isVoidB && bossPh === 2);
      compOverlay.classList.toggle('is-void-p3', isVoidB && bossPh >= 3);
      if (arena) arena.classList.toggle('void-shadow-p3-active', isVoidB && bossPh >= 3);
      const durImg = document.getElementById('rogueDurandalSpriteImg');
      if (durImg) {
        if (isVoidB) {
          durImg.src = bossPh >= 3 ? 'assets/wrkncacnter-phase3.png' : (bossPh === 2 ? 'assets/wrkncacnter-phase2.png' : 'assets/wrkncacnter-boss.png');
        } else if (isTychoB) {
          durImg.src = bossPh >= 2 ? 'assets/tycho-phase2.png' : 'assets/tycho-boss.png';
        } else {
          durImg.src = isDurP2 ? 'assets/durandal-phase2.png' : 'assets/durandal-boss.png';
        }
      }
      const compUnitEl = document.getElementById('rogueCompilerUnit');
      const compSvgEl = document.getElementById('rogueCompilerSvg');
      const superSvgEl = document.getElementById('rogueSuperBossSvg');
      const durUnitEl = document.getElementById('rogueDurandalUnit');
      if (compUnitEl) compUnitEl.style.display = isDur ? 'none' : '';
      if (compSvgEl) compSvgEl.style.display = (!isSuper && !isDur) ? '' : 'none';
      if (superSvgEl) superSvgEl.style.display = (isSuper && !isDur) ? '' : 'none';
      if (durUnitEl) durUnitEl.style.display = isDur ? '' : 'none';
      if (showComp) {
        compOverlay.classList.remove('defeated');
        const stNum = Number(activeBoss.stage || (isDur ? 3 : 2));
        compOverlay.setAttribute('data-stage', String(stNum));
        const turnNum = isSuper ? (activeBoss.wipeCharge || 0) : ((activeBoss.maxTurns - activeBoss.turnsLeft) + 1);
        const tagEl = document.getElementById('rogueCompilerTag');
        const turnEl = document.getElementById('rogueCompilerTurn');
        const fillEl = document.getElementById('rogueCompilerHpFill');
        const txtEl = document.getElementById('rogueCompilerHpTxt');
        const segEl = document.getElementById('rogueCompilerSegTicks');
        const pct = Math.max(0, Math.min(100, Math.round((activeBoss.hp / Math.max(1, activeBoss.maxHp)) * 100)));
        if (tagEl) {
          tagEl.textContent = isVoidB
            ? (bossPh >= 3 ? '🌑 FASE 3 // VULTO PRETO · ENTIDADE ABSOLUTA' : (bossPh === 2 ? "👁 FASE 2 // W'RKNCACNTER: FENDA DE ANTIMATÉRIA" : "👁 FASE 1 // W'RKNCACNTER · ENTIDADE DO VOID"))
            : (isTychoB
                ? (bossPh >= 2 ? '⚔ FASE 2 // TYCHO: SOBRECARGA INQUISITORIAL' : '⚔ FASE 1 // TYCHO · IA INQUISIDORA')
                : (isDur
                    ? (isEchoD ? '🟢 ECO DE DURANDAL // CÓDIGO VERDE' : (activeBoss.isDurandalOmega ? (isDurP2 ? '☠ FASE 2 // DURANDAL ÔMEGA' : '☠ DURANDAL // ÔMEGA RAMPANTE') : (isDurP2 ? '☠ FASE 2 // DURANDAL: ASCENSÃO RAMPANTE' : 'CHEFE FINAL // DURANDAL · CRYO ARCHIVE')))
                    : (isSuper ? ('SUPER CHEFE // SETOR ' + (activeBoss.sector || '') + ' · ' + (activeBoss.name || '')) : (activeBoss.stageTag || ('ESTÁGIO ' + stNum + ' // COMPILADOR DA UESC')))));
        }
        if (turnEl) {
          if (isSuper) {
            const wMaxHud = activeBoss.wipeMax || (isDur ? 2 : 3);
            turnEl.textContent = 'WIPE ' + (activeBoss.wipeCharge || 0) + '/' + wMaxHud;
          } else {
            turnEl.textContent = (activeBoss.suddenDeathUsed ? 'MORTE SÚBITA ' : 'TURNO ') + turnNum + '/' + (activeBoss.maxTurns || 3);
          }
        }
        if (fillEl) fillEl.style.width = pct + '%';
        if (txtEl) txtEl.textContent = 'HP ' + Math.max(0, activeBoss.hp).toLocaleString('pt-BR') + ' / ' + activeBoss.maxHp.toLocaleString('pt-BR');
        const armBar = document.getElementById('rogueBossArmorBar');
        const armTxt = document.getElementById('rogueBossArmorTxt');
        if (armBar) {
          const hasArm = (activeBoss.armorShield || 0) > 0;
          armBar.style.display = hasArm ? 'block' : 'none';
          if (hasArm && armTxt) {
            armTxt.textContent = (activeBoss.armorLabel || 'DEFESA') + ' ' + activeBoss.armorShield + '/' + (activeBoss.armorShieldMax || activeBoss.armorShield);
          }
        }
        if (segEl) {
          const segs = Math.max(1, Number(activeBoss.segments || 2));
          const broken = Number(activeBoss.segmentsBroken || 0);
          let htmlTicks = '';
          for (let i = 1; i < segs; i++) {
            const isBroken = broken >= (segs - i);
            htmlTicks += '<span class="rco-seg-tick' + (isBroken ? ' broken' : '') + '"></span>';
          }
          segEl.innerHTML = htmlTicks;
        }
      }
    }
  }

  function dieShapeSvg(kind) {
    if (kind === 'd6') {
      return '<svg class="rpd-svg" viewBox="0 0 64 64" aria-hidden="true"><rect x="6" y="6" width="52" height="52" rx="9" fill="rgba(7,8,9,0.9)" stroke="currentColor" stroke-width="2.5"/><rect x="12" y="12" width="40" height="40" rx="5" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.2"/></svg>';
    }
    if (kind === 'd12') {
      return '<svg class="rpd-svg" viewBox="0 0 64 64" aria-hidden="true"><polygon points="32,4 58,22 48,54 16,54 6,22" fill="rgba(7,8,9,0.9)" stroke="currentColor" stroke-width="2.5"/><polygon points="32,12 50,25 43,47 21,47 14,25" fill="none" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.2"/></svg>';
    }
    return '<svg class="rpd-svg" viewBox="0 0 64 64" aria-hidden="true"><polygon points="32,3 57,17.5 57,46.5 32,61 7,46.5 7,17.5" fill="rgba(7,8,9,0.92)" stroke="currentColor" stroke-width="2.5"/><polygon points="32,11 49,21 49,43 32,53 15,43 15,21" fill="none" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.2"/></svg>';
  }

  function showSimultaneousDice(items) {
    if (!items || !items.length) return;
    if (bridge && bridge.playExtraDice) bridge.playExtraDice(items.length);
    if (bridge && bridge.spawnExtraDice3D) {
      bridge.spawnExtraDice3D(items);
      return;
    }
    const overlay = document.getElementById('roguePhantomOverlay');
    if (!overlay) return;

    overlay.innerHTML = items.map(function (it, i) {
      const k = it.kind || 'd20';
      return '<div class="rogue-phantom-die ' + k + '" style="animation-delay:' + (i * 75) + 'ms">' +
        dieShapeSvg(k) +
        '<div class="rpd-inner">' +
          '<span class="rpd-tag">' + it.label + '</span>' +
          '<span class="rpd-val" data-target="' + it.value + '" data-max="' + (k === 'd6' ? 6 : k === 'd12' ? 12 : 20) + '">--</span>' +
        '</div>' +
      '</div>';
    }).join('');

    overlay.classList.remove('active');
    void overlay.offsetWidth;
    overlay.classList.add('active');

    overlay.querySelectorAll('.rpd-val').forEach(function (el, idx) {
      const target = el.getAttribute('data-target');
      const maxN = parseInt(el.getAttribute('data-max'), 10) || 20;
      let ticks = 0;
      const totalTicks = 8 + idx * 2;
      const iv = setInterval(function () {
        ticks += 1;
        if (ticks >= totalTicks) {
          clearInterval(iv);
          el.textContent = target;
          el.classList.add('locked');
        } else {
          el.textContent = String(Math.floor(Math.random() * maxN) + 1);
        }
      }, 42);
    });

    clearTimeout(overlay._t);
    overlay._t = setTimeout(function () {
      overlay.classList.remove('active');
    }, 2200);
  }

  let displayedScore = run.score || 0;
  function animateScoreTo(target) {
    const el = document.getElementById('rogueScoreVal');
    if (!el) { displayedScore = target; return; }
    if (target === displayedScore) {
      el.textContent = target.toLocaleString('pt-BR');
      return;
    }
    const start = displayedScore;
    const diff = target - start;
    const dur = 420;
    const t0 = performance.now();
    el.parentElement.classList.remove('score-pop');
    void el.parentElement.offsetWidth;
    el.parentElement.classList.add('score-pop');
    function step(now) {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      displayedScore = Math.round(start + diff * eased);
      el.textContent = displayedScore.toLocaleString('pt-BR');
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function flashHudStat(selector, cls) {
    const el = document.querySelector(selector);
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function fmtMult(m) {
    const rounded = Math.round(m * 100) / 100;
    return Number.isInteger(rounded) ? rounded + 'x' : rounded.toFixed(2).replace(/0$/, '') + 'x';
  }

  // ==================== BLOOD TERMINAL (SPEND LIVES FOR HIGH-VALUE POWER) ====================
  function useBloodAction(action) {
    if (run.status !== 'active') return;
    if (action === 'overdrive') {
      if (run.bloodOverdrive) {
        if (bridge && bridge.showToast) bridge.showToast('SOBRECARGA ×2 JÁ ESTÁ ATIVA NESTA RODADA');
        return;
      }
      if (run.lives <= 3) {
        if (bridge && bridge.showToast) bridge.showToast('PRECISA DE PELO MENOS 4 VIDAS (CUSTA 3)');
        return;
      }
      run.lives -= 3;
      run.bloodOverdrive = true;
      saveRun();
      if (bridge) {
        if (bridge.playCombo) bridge.playCombo();
        if (bridge.triggerGlitch) bridge.triggerGlitch('normal');
        if (bridge.showToast) bridge.showToast('SANGUE QUEIMADO (-3 VIDAS): PRÓXIMA RODADA ×2!');
      }
      render();
      return;
    }

    if (action === 'shield') {
      if (run.shields >= MAX_SHIELDS) {
        if (bridge && bridge.showToast) bridge.showToast('ESCUDOS NO MÁXIMO (' + MAX_SHIELDS + '/' + MAX_SHIELDS + ')');
        return;
      }
      if (run.lives <= 4) {
        if (bridge && bridge.showToast) bridge.showToast('PRECISA DE PELO MENOS 5 VIDAS (CUSTA 4)');
        return;
      }
      run.lives -= 4;
      addShields(1);
      saveRun();
      flashHudStat('.rogue-stat-shield', 'stat-shield-pop');
      if (bridge) {
        if (bridge.playShield) bridge.playShield();
        if (bridge.triggerGlitch) bridge.triggerGlitch('normal');
        if (bridge.showToast) bridge.showToast('ESCUDO FORJADO (-4 VIDAS → +1 ESCUDO)');
      }
      render();
      return;
    }

    if (action === 'extra_d20') {
      if (run.lives <= 3) {
        if (bridge && bridge.showToast) bridge.showToast('PRECISA DE PELO MENOS 4 VIDAS (CUSTA 3)');
        return;
      }
      run.lives -= 3;
      run.bloodExtraD20 = (run.bloodExtraD20 || 0) + 1;
      saveRun();
      if (bridge) {
        if (bridge.playExtraDice) bridge.playExtraDice(1);
        if (bridge.triggerGlitch) bridge.triggerGlitch('normal');
        if (bridge.showToast) bridge.showToast('SANGUE QUEIMADO (-3 VIDAS): +' + run.bloodExtraD20 + ' D20 EXTRA NA PRÓXIMA!');
      }
      render();
      return;
    }

    if (action === 'immunity') {
      if (run.bloodWipeImmune) {
        if (bridge && bridge.showToast) bridge.showToast('IMUNIDADE A WIPE JÁ ESTÁ ARMADA!');
        return;
      }
      if (run.lives <= 4) {
        if (bridge && bridge.showToast) bridge.showToast('PRECISA DE PELO MENOS 5 VIDAS (CUSTA 4)');
        return;
      }
      run.lives -= 4;
      run.bloodWipeImmune = true;
      saveRun();
      if (bridge) {
        if (bridge.playShield) bridge.playShield();
        if (bridge.triggerGlitch) bridge.triggerGlitch('normal');
        if (bridge.showToast) bridge.showToast('IMUNIDADE A WIPE ARMADA (-4 VIDAS)!');
      }
      render();
      return;
    }

    if (action === 'capsule') {
      if (run.lives <= 5) {
        if (bridge && bridge.showToast) bridge.showToast('PRECISA DE PELO MENOS 6 VIDAS (CUSTA 5)');
        return;
      }
      run.lives -= 5;
      run.pendingFace = null;
      run.pendingDraftMode = 'blood_capsule';
      run.pendingDraft = buildDraft(null, [], true);
      run.status = 'draft';
      saveRun();
      if (bridge) {
        if (bridge.playCardEquip) bridge.playCardEquip('LENDÁRIA');
        if (bridge.triggerGlitch) bridge.triggerGlitch('crit');
      }
      render();
      openDraftModal();
      return;
    }

    if (action === 'perm_mult') {
      if (run.lives <= 6) {
        if (bridge && bridge.showToast) bridge.showToast('PRECISA DE PELO MENOS 7 VIDAS (CUSTA 6)');
        return;
      }
      run.lives -= 6;
      run.mult = Number((run.mult + 0.5).toFixed(2));
      saveRun();
      if (bridge) {
        if (bridge.playCombo) bridge.playCombo();
        if (bridge.triggerGlitch) bridge.triggerGlitch('crit');
        if (bridge.showToast) bridge.showToast('SANGUE ETERNO (-6 VIDAS): MULT BASE AGORA ' + fmtMult(run.mult) + '!');
      }
      render();
    }
  }

  function onRoll(rawValue, bounces, meta) {
    if (run.status !== 'active') return;

    const events = [];
    const diceList = [];
    const phantomVisuals = [];
    run.round += 1;
    const sec = getSectorInfo(run.round);
    const d100Active = Boolean((run.d100Armed && (run.d100Charge || 0) > 0) || (meta && meta.isD100));
    if (d100Active) {
      run.d100Charge = 0;
      run.d100Armed = false;
      run.bloodImmunity = true; // Imunidade total a Wipe garantida pelo D100
      events.push({ icon: 'crown', text: '⚡ D100 PRISMÁTICO ATIVADO: 0 CUSTO DE VIDA, IMUNE A WIPE & PERFURA BOSS!', kind: 'save' });
    }

    // 1. Sector Life Cost (refundable) + Excess Life Overload Drain (non-refundable)
    if (!d100Active) {
      const excessDrain = getExcessLifeDrain(run.lives);
      const refundStacks = countCard('echo_refund');
      const refundChance = Math.min(0.70, refundStacks * 0.35);
      const refunded = refundStacks > 0 && Math.random() < refundChance;
      if (refunded) {
        events.push({ icon: 'rewind', text: 'ECO DE REEMBOLSO: CUSTO DO SETOR ' + sec.sector + ' ANULADO!', kind: 'good' });
      } else {
        run.lives -= sec.rollCost;
        if (sec.sectorReduction > 0 && sec.sector > 1) {
          events.push({ icon: 'shield', text: 'AMORTECIMENTO (-' + sec.sectorReduction + ' NV): CUSTO SETOR ' + sec.sector + ' REDUZIDO PARA -' + sec.rollCost + '!', kind: 'save' });
        } else if (sec.rollCost > 1) {
          events.push({ icon: 'chaos', text: 'PRESSÃO SETOR ' + sec.sector + ': -' + sec.rollCost + ' VIDAS NO LANCE', kind: 'buff' });
        }
      }
      if (excessDrain > 0) {
        run.lives -= excessDrain;
        events.push({ icon: 'fang', text: 'SOBRECARGA DE SHELL (>' + getLifeSafeCap() + ' VIDAS): -' + excessDrain + (excessDrain === 1 ? ' VIDA DRENADA' : ' VIDAS DRENADAS') + '!', kind: 'danger' });
      }
    }

    // Immediate 0-Life Check BEFORE mid-round heals can wrongly resurrect the player!
    if (run.lives <= 0) {
      if (run.emergencyCharges > 0) {
        run.emergencyCharges -= 1;
        const immRevive = countCard('d100_immortal') > 0;
        run.lives = immRevive ? 5 : 4;
        if (immRevive) addShields(2);
        events.push({ icon: 'battery', text: immRevive ? 'PROTOCOLO IMORTAL: REVIVEU COM +5 VIDAS & +2 ESCUDOS!' : 'ÚLTIMO SUSPIRO: REVIVEU COM +4 VIDAS!', kind: 'save' });
        if (bridge && bridge.playLifeUp) bridge.playLifeUp();
        if (bridge && bridge.triggerGlitch) bridge.triggerGlitch('crit');
      } else {
        run.lives = 0;
        run.status = 'dead_lives';
        events.push({ icon: 'chaos', text: 'VIDAS ZERADAS AO PAGAR O LANCE NO SETOR ' + sec.sector + '!', kind: 'danger' });
        run.lastLog = { diceList: [{ label: 'D20', value: rawValue, kind: 'main' }], baseSum: 0, totalMult: run.mult, pointsGained: 0, events: events };
        recordPlayHistory(run.lastLog.diceList, run.mult, 0, events, 'dead_lives');
        if (run.score > run.bestScore) run.bestScore = run.score;
        if (run.round > run.bestRound) run.bestRound = run.round;
        saveRun();
        submitScoreIfRecord(run.score, run.round, run.totalCards, true);
        render();
        if (bridge && bridge.playWipe) bridge.playWipe();
        if (bridge && bridge.triggerGlitch) bridge.triggerGlitch('fail');
        return;
      }
    }

    // 2. Check Wipe Zone (Setor 1-2: [1], Setor 3-4: [1-2], Setor 5+: [1-3]) vs Blood Immunity / Shields
    const hadWipeImmunity = !!run.bloodWipeImmune;
    run.bloodWipeImmune = false;
    if (rawValue <= sec.wipeMaxFace) {
      if (hadWipeImmunity) {
        events.push({ icon: 'shield', text: 'IMUNIDADE DE SANGUE: ZONA DE WIPE [' + rawValue + '] ANULADA!', kind: 'save' });
        if (bridge && bridge.playShield) bridge.playShield();
        if (bridge && bridge.triggerGlitch) bridge.triggerGlitch('crit');
      } else if (run.shields > 0) {
        run.shields -= 1;
        events.push({ icon: 'shield', text: 'ESCUDO QUEBROU NA FACE [' + rawValue + ']: WIPE ANULADO!', kind: 'save' });
        if (bridge && bridge.playShield) bridge.playShield();
        if (countCard('phoenix') > 0) {
          const heal = 2 * countCard('phoenix');
          run.lives += heal;
          run.nextMultBoost *= 2;
          events.push({ icon: 'phoenix', text: 'PROTOCOLO FÊNIX: +' + heal + ' VIDAS & ×2 PRÓXIMA!', kind: 'good' });
        }
        if (bridge && bridge.triggerGlitch) bridge.triggerGlitch('crit');
      } else {
        run.status = 'dead_one';
        run.lastLog = {
          diceList: [{ label: 'D20', value: rawValue, kind: 'main' }],
          baseSum: 0,
          totalMult: run.mult,
          pointsGained: 0,
          events: [{ icon: 'chaos', text: 'ZONA DE WIPE [' + rawValue + '] NO SETOR ' + sec.sector + ' SEM ESCUDO!', kind: 'danger' }]
        };
        recordPlayHistory(run.lastLog.diceList, run.mult, 0, run.lastLog.events, 'dead_one');
        if (run.score > run.bestScore) run.bestScore = run.score;
        if (run.round > run.bestRound) run.bestRound = run.round;
        saveRun();
        submitScoreIfRecord(run.score, run.round, run.totalCards, true);
        render();
        if (bridge && bridge.playWipe) bridge.playWipe();
        if (bridge && bridge.triggerGlitch) bridge.triggerGlitch('fail');
        return;
      }
    }

    // 3. Transform main die face
    let mainVal = rawValue;
    if (countCard('reactive_shield') > 0 && rawValue >= 3 && rawValue <= 6) {
      if (Math.random() < Math.min(0.70, 0.35 * countCard('reactive_shield'))) {
        if (addShields(1) > 0) {
          events.push({ icon: 'shield', text: 'ESCUDO REATIVO (FACE ' + rawValue + '): +1 ESCUDO!', kind: 'save' });
        }
      }
    }
    if (countCard('invert_dice') > 0 && mainVal >= 4 && mainVal <= 7) {
      const inv = 20 - mainVal;
      events.push({ icon: 'invert', text: 'DADO INVERTIDO: [' + mainVal + '] → [' + inv + ']!', kind: 'chaos' });
      mainVal = inv;
    }
    if (countCard('core_stabilizer') > 0 && mainVal >= 2 && mainVal <= 4) {
      events.push({ icon: 'core', text: 'ESTABILIZADOR: [' + mainVal + '] → [11]!', kind: 'good' });
      mainVal = 11;
    }
    if (countCard('glitch_mask') > 0 && mainVal >= 3 && mainVal <= 6) {
      const dbl = mainVal * 2;
      events.push({ icon: 'glitch', text: 'MÁSCARA DE GLITCH: [' + mainVal + '] → [' + dbl + ']!', kind: 'chaos' });
      mainVal = dbl;
    }
    const forgeCalib = countCard('d100_singularity_forge') * 4;
    const calibBonus = Math.min(forgeCalib > 0 ? 10 : 6, countCard('calibration') * 2 + forgeCalib);
    if (calibBonus > 0 && rawValue > sec.wipeMaxFace) {
      const prev = mainVal;
      mainVal = Math.min(20, mainVal + calibBonus);
      if (mainVal > prev) events.push({ icon: 'target', text: 'CALIBRAGEM: D20 [' + prev + ' → ' + mainVal + ']', kind: 'buff' });
    }
    if (d100Active) {
      const d100Val = Math.max(1, Math.min(100, Number(rawValue) || (1 + Math.floor(Math.random() * 100))));
      mainVal = d100Val;
      diceList.push({ label: 'D100', value: d100Val, kind: 'd100' });
    } else {
      diceList.push({ label: 'D20', value: mainVal, kind: 'main' });
    }

    // 4. Simultaneous Extra Dice
    const diceCfg = getTotalDicePerRoll();
    let extraD20Count = (diceCfg.d20 - 1) + (run.bloodExtraD20 || 0);
    if (run.bloodExtraD20 > 0) {
      events.push({ icon: 'twinDice', text: 'TERMINAL DE SANGUE: +' + run.bloodExtraD20 + ' D20 EXTRA LANÇADO!', kind: 'chaos' });
      run.bloodExtraD20 = 0;
    }
    let roundMult = run.mult;

    if (run.bloodOverdrive) {
      roundMult *= 2;
      run.bloodOverdrive = false;
      events.push({ icon: 'bolt', text: 'SOBRECARGA DE SANGUE: ×2 APLICADO!', kind: 'chaos' });
    }

    if (run.nextMultBoost > 1) {
      roundMult *= run.nextMultBoost;
      events.push({ icon: 'mirror', text: 'SURTO ACUMULADO: ×' + run.nextMultBoost + ' APLICADO!', kind: 'chaos' });
      run.nextMultBoost = 1;
    }

    if (countCard('chaos_pact') > 0) {
      const rChaos = Math.random();
      if (rChaos < 0.36) {
        extraD20Count += 1;
        events.push({ icon: 'chaos', text: 'PACTO DE CAOS: +1 D20 EXTRA NESTA RODADA!', kind: 'chaos' });
      } else if (rChaos < 0.70) {
        roundMult *= 1.5;
        events.push({ icon: 'chaos', text: 'PACTO DE CAOS: SURTO ×1.5 NA RODADA!', kind: 'chaos' });
      } else {
        run.lives += 1;
        events.push({ icon: 'chaos', text: 'PACTO DE CAOS: +1 VIDA EXTRA!', kind: 'good' });
      }
    }

    for (let i = 0; i < extraD20Count; i++) {
      let v = Math.floor(Math.random() * 19) + 2;
      if (calibBonus > 0) v = Math.min(20, v + calibBonus);
      const lbl = 'D20 #' + (i + 2);
      diceList.push({ label: lbl, value: v, kind: 'd20' });
      phantomVisuals.push({ label: lbl, value: v, kind: 'd20' });
    }
    if (extraD20Count > 0) {
      events.push({
        icon: extraD20Count >= 2 ? 'swarmDice' : 'twinDice',
        text: (extraD20Count + 1) + ' DADOS D20 LANÇADOS AO MESMO TEMPO!',
        kind: 'chaos'
      });
    }

    for (let j = 0; j < diceCfg.d12; j++) {
      const v12 = Math.floor(Math.random() * 12) + 1;
      diceList.push({ label: 'D12', value: v12, kind: 'd12' });
      phantomVisuals.push({ label: 'D12', value: v12, kind: 'd12' });
    }

    const midaStacks = Math.min(2, countCard('mida_d6'));
    for (let m = 0; m < midaStacks; m++) {
      const a = Math.floor(Math.random() * 6) + 1;
      const b = Math.floor(Math.random() * 6) + 1;
      diceList.push({ label: 'D6', value: a, kind: 'd6' });
      diceList.push({ label: 'D6', value: b, kind: 'd6' });
      phantomVisuals.push({ label: 'MIDA D6', value: a, kind: 'd6' });
      phantomVisuals.push({ label: 'MIDA D6', value: b, kind: 'd6' });
      if (a === b) {
        roundMult *= 2;
        run.lives += 1;
        events.push({ icon: 'cube6', text: 'DOBRADINHA MIDA [' + a + '+' + b + ']: ×2 & +1 VIDA!', kind: 'chaos' });
      }
    }
    const singStacks = Math.min(2, countCard('singularity'));
    for (let s = 0; s < singStacks; s++) {
      const sd6 = Math.floor(Math.random() * 6) + 1;
      diceList.push({ label: 'D6', value: sd6, kind: 'd6' });
      phantomVisuals.push({ label: 'SING D6', value: sd6, kind: 'd6' });
    }
    const forgeD6 = Math.min(4, countCard('d100_singularity_forge') * 2);
    for (let fs = 0; fs < forgeD6; fs++) {
      const fd6 = Math.floor(Math.random() * 6) + 1;
      diceList.push({ label: 'D6', value: fd6, kind: 'd6' });
      phantomVisuals.push({ label: 'FORJA D6', value: fd6, kind: 'd6' });
    }

    if (d100Active) {
      let d100Msg = '⚡ D100 PRISMÁTICO ROLOU [' + mainVal + ']!';
      if (mainVal >= 50) {
        if (addShields(1) > 0) d100Msg += ' +1 ESCUDO!';
      }
      if (mainVal >= 85) {
        run.lives += 2;
        d100Msg += ' CRÍTICO PRISMÁTICO (+2 VIDAS)!';
      }
      events.push({ icon: 'crown', text: d100Msg, kind: 'good' });
    }
    if (phantomVisuals.length > 0) {
      showSimultaneousDice(phantomVisuals);
      if (bridge && bridge.triggerGlitch) bridge.triggerGlitch('crit');
    }

    // 5. Compute Pure Dice Base Sum
    let baseSum = 0;
    const freqMap = {};
    let nat20Count = 0;
    let highCritCount = 0;
    let anyVampTrigger = false;
    diceList.forEach(function (d) {
      baseSum += d.value;
      freqMap[d.value] = (freqMap[d.value] || 0) + 1;
      if (d.kind === 'main' || d.kind === 'd20') {
        if (d.value === 20) nat20Count += 1;
        if (d.value >= 18) highCritCount += 1;
        if (d.value >= 16) anyVampTrigger = true;
      }
    });

    // 6. Balanced Multiplier & Synergy Triggers
    if (countCard('rising_combo') > 0 && run.lastMainVal > 0 && mainVal > run.lastMainVal) {
      roundMult *= 1.75;
      events.push({ icon: 'trend', text: 'COMBO CRESCENTE (' + run.lastMainVal + ' → ' + mainVal + '): ×1.75!', kind: 'buff' });
    }
    run.lastMainVal = mainVal;

    if (countCard('synergy_pulse') > 0 && run.totalCards > 0) {
      const addM = Number((0.15 * run.totalCards * countCard('synergy_pulse')).toFixed(2));
      roundMult += addM;
      events.push({ icon: 'link', text: 'SINERGIA (' + run.totalCards + ' CARTAS): +' + addM + 'x', kind: 'buff' });
    }

    if (countCard('vital_surge') > 0 && run.lives > 5) {
      const addM = Number(Math.min(3, (run.lives - 5) * 0.15 * countCard('vital_surge')).toFixed(2));
      if (addM > 0) {
        roundMult += addM;
        events.push({ icon: 'heart', text: 'SOBRECARGA DE VIDAS: +' + addM + 'x', kind: 'buff' });
      }
    }

    if (countCard('runner_luck') > 0 && mainVal % 2 === 0) {
      roundMult *= 1.5;
      events.push({ icon: 'clover', text: 'SORTE DO RUNNER (PAR): ×1.5', kind: 'buff' });
    }

    if (countCard('glitch_cascade') > 0 && mainVal % 2 === 1) {
      roundMult *= 1.5;
      if (Math.random() < Math.min(0.60, 0.25 * countCard('glitch_cascade'))) {
        run.lives += 1;
        events.push({ icon: 'glitch', text: 'CASCATA ÍMPAR: ×1.5 & +1 VIDA!', kind: 'chaos' });
      } else {
        events.push({ icon: 'glitch', text: 'CASCATA ÍMPAR: ×1.5 NA RODADA!', kind: 'chaos' });
      }
    }

    if (countCard('extract_magnet') > 0 && mainVal >= 13 && mainVal <= 19) {
      roundMult += 0.4 * countCard('extract_magnet');
      if (Math.random() < Math.min(0.55, 0.20 * countCard('extract_magnet')) && addShields(1) > 0) {
        events.push({ icon: 'magnet', text: 'IMÃ DE ESCUDO: +0.4x & +1 ESCUDO!', kind: 'save' });
      } else {
        events.push({ icon: 'magnet', text: 'IMÃ DE ESCUDO: +0.4x NA RODADA', kind: 'buff' });
      }
    }

    if (countCard('pair_resonance') > 0) {
      const hasPair = Object.keys(freqMap).some(function (k) { return freqMap[k] >= 2; });
      if (hasPair) {
        roundMult *= 2.5;
        events.push({ icon: 'quantum', text: 'RESSONÂNCIA DE PARES: DADOS IGUAIS → ×2.5!', kind: 'chaos' });
      }
    }

    if (countCard('crit_rain') > 0 && highCritCount > 0) {
      roundMult *= 1.75;
      events.push({ icon: 'swarmDice', text: 'CHUVA DE CRÍTICOS (18–20): ×1.75!', kind: 'chaos' });
    }

    if (countCard('crit_explosion') > 0 && nat20Count > 0) {
      roundMult *= 3;
      events.push({ icon: 'boom', text: 'CRÍTICO EXPLOSIVO (NAT 20): ×3!', kind: 'chaos' });
    }

    if (countCard('blood_dice') > 0 && run.lives > 2) {
      run.lives -= 1;
      roundMult *= 2;
      events.push({ icon: 'fang', text: 'DADO VAMPÍRICO (-1 VIDA): ×2!', kind: 'chaos' });
    }

    // Balanced Vampirismo: capped at +1 Vida per round so lives don't inflate infinitely
    if (countCard('crit_vamp') > 0 && anyVampTrigger) {
      run.lives += 1;
      events.push({ icon: 'fang', text: 'VAMPIRISMO CRÍTICO (16+): +1 VIDA!', kind: 'good' });
    }

    if (countCard('shell_recharge') > 0 && run.round % 3 === 0) {
      run.lives += 1;
      events.push({ icon: 'heart', text: 'RECARGA DE SHELL (3ª ROD): +1 VIDA', kind: 'good' });
    }

    if (countCard('snowball_mult') > 0) {
      const gain = Number((0.15 * countCard('snowball_mult')).toFixed(2));
      run.mult = Number((run.mult + gain).toFixed(2));
      events.push({ icon: 'snowball', text: 'BOLA DE NEVE: MULT BASE +' + gain + 'x', kind: 'buff' });
    }
    if (countCard('d100_ascension') > 0) {
      const gain = Number((0.35 * countCard('d100_ascension')).toFixed(2));
      run.mult = Number((run.mult + gain).toFixed(2));
      events.push({ icon: 'crown', text: 'ASCENSÃO PRISMÁTICA: +' + gain + 'x BASE PERMANENTE!', kind: 'good' });
    }
    if (countCard('d100_aegis') > 0 && run.shields < MAX_SHIELDS && Math.random() < 0.50) {
      if (addShields(1) > 0) {
        events.push({ icon: 'shield', text: 'ÉGIDE ABSOLUTA: +1 ESCUDO REGENERADO!', kind: 'save' });
      }
    }
    if (countCard('d100_crit_collapse') > 0) {
      const hasPrismaticCrit = diceList.some(function (d) {
        return (d.kind === 'd100' && d.value >= 75) || ((d.kind === 'main' || d.kind === 'd20') && d.value >= 15);
      });
      if (hasPrismaticCrit) {
        roundMult *= 2.5;
        run.lives += 1;
        events.push({ icon: 'boom', text: 'COLAPSO CRÍTICO (15+): ×2.5 NA RODADA & +1 VIDA!', kind: 'good' });
      }
    }

    // New v2.2.0 Multiplier & Buff/Debuff Relic Triggers
    if (sec.sectorPointMult > 1) {
      roundMult *= sec.sectorPointMult;
      events.push({ icon: 'trend', text: 'BÔNUS DO SETOR ' + sec.sector + ': ×' + sec.sectorPointMult + ' NOS PONTOS!', kind: 'good' });
    }

    const totalExtraDiceCount = Math.max(0, diceList.length - 1);
    if (countCard('growing_fury') > 0 && totalExtraDiceCount > 0) {
      const addM = Number((0.35 * totalExtraDiceCount * countCard('growing_fury')).toFixed(2));
      roundMult += addM;
      events.push({ icon: 'swarmDice', text: 'FÚRIA CRESCENTE (' + totalExtraDiceCount + ' EXTRAS): +' + addM + 'x', kind: 'buff' });
    }

    if (countCard('surgical_focus') > 0 && mainVal >= 12 && mainVal <= 19) {
      roundMult *= 1.6;
      events.push({ icon: 'target', text: 'FOCO CIRÚRGICO (FACE ' + mainVal + '): ×1.6!', kind: 'buff' });
    }

    if (countCard('sector_resonance') > 0) {
      const addM = Number((0.4 * sec.sector * countCard('sector_resonance')).toFixed(2));
      roundMult += addM;
      events.push({ icon: 'trend', text: 'RESSONÂNCIA SETOR ' + sec.sector + ': +' + addM + 'x', kind: 'buff' });
    }

    if (countCard('geo_scale') > 0 && highCritCount > 0) {
      const gain = Number((0.15 * highCritCount * countCard('geo_scale')).toFixed(2));
      run.mult = Number((run.mult + gain).toFixed(2));
      events.push({ icon: 'crown', text: 'ESCALA GEOMÉTRICA (CRÍTICO): MULT BASE +' + gain + 'x!', kind: 'good' });
    }

    if (countCard('voltage_peak') > 0 && baseSum >= 25) {
      roundMult *= 1.8;
      events.push({ icon: 'bolt', text: 'PICO DE TENSÃO (SOMA ' + baseSum + '): ×1.8!', kind: 'buff' });
    }

    if (countCard('unstable_core') > 0) {
      if (mainVal >= 10) {
        roundMult *= 2.5;
        events.push({ icon: 'boom', text: 'NÚCLEO INSTÁVEL (FACE ' + mainVal + '): ×2.5!', kind: 'chaos' });
      } else if (mainVal >= 2 && mainVal <= 9) {
        run.lives = Math.max(0, run.lives - 1);
        events.push({ icon: 'boom', text: 'NÚCLEO INSTÁVEL (DEBUFF FACE ' + mainVal + '): -1 VIDA!', kind: 'danger' });
      }
    }

    if (countCard('cold_tribute') > 0 && run.round % 4 === 0) {
      run.lives = Math.max(0, run.lives - 1);
      events.push({ icon: 'fang', text: 'TRIBUTO DE SANGUE (4ª ROD): -1 VIDA!', kind: 'danger' });
    }

    if (countCard('glass_cannon') > 0 && run.shields === 0) {
      roundMult *= 2.5;
      events.push({ icon: 'mirror', text: 'CANHÃO DE VIDRO (0 ESCUDOS): ×2.5!', kind: 'chaos' });
    }

    // v5.3.0 New Mode-Wide & Prismatic Card Triggers
    if (countCard('quantum_recoil') > 0 && baseSum >= 30) {
      run.lives += 1;
      events.push({ icon: 'swarmDice', text: 'RECOIL QUÂNTICO (SOMA ' + baseSum + '): +1 VIDA!', kind: 'good' });
    }
    if (countCard('abyssal_surge') > 0 && (run.bossesDefeated || 0) > 0) {
      const addAb = Number((0.25 * (run.bossesDefeated || 0) * countCard('abyssal_surge')).toFixed(2));
      roundMult += addAb;
      events.push({ icon: 'chaos', text: 'SURTO ABISSAL (' + (run.bossesDefeated || 0) + ' CHEFES): +' + addAb + 'x!', kind: 'buff' });
    }
    if (countCard('neon_overdrive') > 0 && Math.random() < 0.30) {
      roundMult *= 2.0;
      events.push({ icon: 'bolt', text: 'OVERDRIVE NEON ATIVADO: ×2.0 NA RODADA!', kind: 'good' });
    }
    if (countCard('chrono_shield') > 0 && run.round % 5 === 0) {
      if (addShields(1) > 0) events.push({ icon: 'shield', text: 'ESCUDO CRONAL (5ª ROD): +1 ESCUDO REGENERADO!', kind: 'save' });
    }
    if (countCard('chaos_catalyst') > 0) {
      const hiDice = diceList.filter(function (d) { return d.value >= 15; }).length;
      if (hiDice > 0) {
        const addCat = Number((0.35 * hiDice * countCard('chaos_catalyst')).toFixed(2));
        roundMult += addCat;
        events.push({ icon: 'quantum', text: 'CATALISADOR DE CAOS (' + hiDice + ' DADOS ≥15): +' + addCat + 'x!', kind: 'buff' });
      }
    }
    if (countCard('void_heart') > 0 && highCritCount > 0) {
      run.lives += 2;
      events.push({ icon: 'heart', text: 'CORAÇÃO DO VOID (CRÍTICO 18+): +2 VIDAS!', kind: 'good' });
    }
    if (countCard('d100_void_cataclysm') > 0) {
      const has16 = diceList.some(function (d) { return d.value >= 16; });
      if (has16) {
        roundMult *= 2.2;
        events.push({ icon: 'chaos', text: 'CATACLISMO DO VOID (FACE ≥16): ×2.2 NA RODADA!', kind: 'good' });
      }
    }

    // Sector Clear Bonus every 8 rounds!
    const sectorCleared = (run.round % SECTOR_ROUNDS === 0);
    if (sectorCleared) {
      run.rerolls += 1;
      events.push({ icon: 'crown', text: 'SETOR ' + sec.sector + ' CONCLUÍDO! +1 REROLL & DRAFT RARO!', kind: 'save' });
    }

    // 7. Final Score = Pure Dice Sum × Round Multiplier + Boss / Invasion Resolution (v2.5.0)
    let bossRelicReward = false;
    let bossMultBonus = 1;
    const activeBoss = run.boss;
    const hasContainmentKey = countCard('containment_key') > 0 || countCard('d100_immortal') > 0;
    const hasOrbitalExec = countCard('d100_orbital_exec') > 0;
    const bossDmgScale = 1 + countCard('watcher_core') * 0.35 + countCard('d100_orbital_exec') * 0.60 + countCard('omega_protocol') * 0.50;
    if (activeBoss && countCard('d100_infinite_engine') > 0) {
      roundMult *= 2;
      events.push({ icon: 'trend', text: 'MOTOR INFINITO (CHEFES): PONTUAÇÃO ×2.0!', kind: 'good' });
    }

    if (activeBoss && activeBoss.kind === 'sentinel') {
      let wonSent = false;
      if (activeBoss.variant === 'interceptor') wonSent = (mainVal >= 10);
      else if (activeBoss.variant === 'parasite') wonSent = (baseSum >= 16);
      else wonSent = (mainVal >= 12);

      if (wonSent) {
        bossMultBonus = activeBoss.variant === 'containment' ? 2.0 : 1.8;
        roundMult *= Number((bossMultBonus * (1 + countCard('watcher_core') * 0.15)).toFixed(2));
        if (activeBoss.variant === 'interceptor') {
          run.lives += 1;
          events.push({ icon: 'target', text: activeBoss.name + ' ABATIDA! ×1.8 PTS & +1 VIDA!', kind: 'good' });
        } else if (activeBoss.variant === 'parasite') {
          addShields(1);
          events.push({ icon: 'shield', text: activeBoss.name + ' ABATIDA! ×1.8 PTS & +1 ESCUDO!', kind: 'good' });
        } else {
          run.rerolls += 1;
          events.push({ icon: 'crown', text: activeBoss.name + ' ABATIDA! ×2.0 PTS & +1 REROLL!', kind: 'good' });
        }
        run.bossesDefeated = (run.bossesDefeated || 0) + 1;
        if (bridge && bridge.playBossWin) bridge.playBossWin();
      } else {
        if (hasContainmentKey) {
          events.push({ icon: 'shield', text: 'CHAVE DE CONTENÇÃO: CONTRA-ATAQUE DA ' + activeBoss.name + ' ANULADO!', kind: 'save' });
        } else {
          run.lives = Math.max(0, run.lives - 1);
          events.push({ icon: 'chaos', text: activeBoss.name + ' RESISTIU! CONTRA-ATAQUE: -1 VIDA!', kind: 'danger' });
          if (bridge && bridge.playBossHit) bridge.playBossHit();
        }
      }
      run.boss = null;
    } else if (activeBoss && activeBoss.kind === 'vigia') {
      const vigiaRoll = Math.min(19, 5 + Math.floor(Math.random() * 14));
      const wonVigia = mainVal >= vigiaRoll;
      spawnVigiaDieVisual(vigiaRoll, wonVigia);
      if (wonVigia) {
        roundMult *= Number((2.5 * bossDmgScale).toFixed(2));
        run.lives += 2;
        addShields(1);
        run.bossesDefeated = (run.bossesDefeated || 0) + 1;
        bossRelicReward = true;
        events.push({ icon: 'crown', text: 'VIGIA DA UESC DERROTADO (D20 PRINCIPAL ' + mainVal + ' vs ' + vigiaRoll + ')! ×2.5 PTS, +2 VIDAS, +1 ESCUDO & RELÍQUIA!', kind: 'good' });
        if (bridge && bridge.playBossWin) bridge.playBossWin();
        if (bridge && bridge.triggerGlitch) bridge.triggerGlitch('crit');
      } else {
        // Derrota no Vigia: apenas o dado principal conta na pontuação da rodada (extras anulados) + -5 Vidas!
        if (diceList.length > 1) {
          diceList.length = 1;
        }
        baseSum = mainVal;
        if (hasContainmentKey) {
          events.push({ icon: 'shield', text: 'VIGIA ROLOU ' + vigiaRoll + ' (vs D20 ' + mainVal + '): EXTRAS ANULADOS, MAS CHAVE DE CONTENÇÃO BLOQUEOU OS -5 VIDAS!', kind: 'save' });
        } else {
          run.lives = Math.max(0, run.lives - 5);
          events.push({ icon: 'chaos', text: 'VIGIA VENCEU (' + vigiaRoll + ' vs D20 ' + mainVal + ')! EXTRAS ANULADOS NA RODADA & -5 VIDAS!', kind: 'danger' });
          if (bridge && bridge.playBossHit) bridge.playBossHit();
          if (bridge && bridge.triggerGlitch) bridge.triggerGlitch('fail');
        }
      }
      run.boss = null;
    }

    const totalMult = Math.round(roundMult * 100) / 100;
    let pointsGained = Math.max(1, Math.round(baseSum * totalMult * (sec.overload ? sec.overload.scoreMult : 1)));
    if (sec.overload && sec.overload.scoreMult < 1) {
      events.push({ icon: 'chaos', text: 'SOBRECARGA DE VIDAS (' + Math.round((1 - sec.overload.scoreMult) * 100) + '% DE PENALIDADE NOS PONTOS): GASTE NO TERMINAL!', kind: 'danger' });
    }

    let compilerAttacked = false;
    let compilerAnnihilated = false;
    let durandalJustDefeated = false;

    // Atualiza histórico de poder real da run para escalar futuros Compiladores
    if (!Array.isArray(run.recentScores)) run.recentScores = [];
    run.recentScores.push(pointsGained);
    if (run.recentScores.length > 5) run.recentScores.shift();
    // v5.0.0 Novas Cartas: Eco Binário, Protocolo Espelho, Fenda Temporal & Vampirismo de Código
    if (countCard('mirror_protocol') > 0 && diceList.length > 1) {
      let maxSec = 0;
      for (let mi = 1; mi < diceList.length; mi++) if (diceList[mi].value > maxSec) maxSec = diceList[mi].value;
      if (maxSec > 0) {
        pointsGained += Math.round(maxSec * totalMult * sec.sectorPointMult);
        events.push({ icon: 'swarmDice', text: 'PROTOCOLO ESPELHO: COPIOU MAIOR DADO SECUNDÁRIO (+' + maxSec + ')!', kind: 'buff' });
      }
    }
    if (countCard('binary_echo') > 0 && diceList.length >= 2) {
      const seenVals = {};
      let dupFound = false;
      for (let bi = 0; bi < diceList.length; bi++) {
        if (seenVals[diceList[bi].value]) { dupFound = true; break; }
        seenVals[diceList[bi].value] = true;
      }
      if (dupFound) {
        pointsGained = Math.round(pointsGained * 2);
        events.push({ icon: 'twinDice', text: 'ECO BINÁRIO: DADOS IGUAIS DETECTADOS — PONTOS DOBRADOS (×2)!', kind: 'good' });
      }
    }
    if (countCard('temporal_rift') > 0 && Math.random() < 0.20) {
      pointsGained = Math.round(pointsGained * 2);
      events.push({ icon: 'mirror', text: 'FENDA TEMPORAL: ROLAGEM ECOADA DUAS VEZES (×2)!', kind: 'chaos' });
    }
    if (countCard('code_vampirism') > 0 && (mainVal === 19 || mainVal === 20)) {
      run.lives += 1;
      events.push({ icon: 'heart', text: 'VAMPIRISMO DE CÓDIGO: CRÍTICO RECUPEROU +1 VIDA!', kind: 'save' });
    }
    if (pointsGained > (run.maxSingleRoll || 0)) run.maxSingleRoll = pointsGained;

    if (activeBoss && activeBoss.kind === 'superboss') {
      const bossDmgReduction = countCard('tycho_aegis_core') * 2 + countCard('d100_eternal_bastion') * 3;
      const hasShadowMantle = countCard('shadow_mantle') > 0;
      const chaosExtraDmg = activeBoss.chaosDmgBonus || 0;
      function applyBossLifeHit(baseLoss) {
        if (hasShadowMantle && Math.random() < 0.35) {
          events.push({ icon: 'glitch', text: '🌑 MANTO DO VULTO: ESQUIVOU DO GOLPE DO CHEFE (0 DANO)!', kind: 'save' });
          return 0;
        }
        const net = Math.max(1, (baseLoss + chaosExtraDmg) - bossDmgReduction);
        run.lives = Math.max(0, run.lives - net);
        return net;
      }
      const intent = activeBoss.intent || 'attack';
      let dmg = Math.round(pointsGained * bossDmgScale);
      const hasTychoFrag = countCard('tycho_fragment') > 0;
      const hasGravAnchor = countCard('gravity_anchor') > 0;
      if (run.reactiveBossBoost) {
        dmg = Math.round(dmg * 1.8);
        run.reactiveBossBoost = false;
        events.push({ icon: 'shield', text: 'ESCUDO REATIVO DISPARADO: +80% DE DANO NO CHEFE!', kind: 'good' });
      }
      if (d100Active && countCard('controlled_collapse') > 0 && (activeBoss.wipeCharge || 0) > 0) {
        activeBoss.wipeCharge = Math.max(0, (activeBoss.wipeCharge || 0) - 1);
        events.push({ icon: 'boom', text: 'COLAPSO CONTROLADO: D100 REDUZIU -1 CARGA DE WIPE DO CHEFE!', kind: 'save' });
      }
      const bossPhaseNow = activeBoss.phase || 1;
      if (activeBoss.isVoidEntity) {
        const horizonActive = (bossPhaseNow >= 2) || (run.round % 2 === 0);
        if (horizonActive) {
          if (mainVal >= 2 && mainVal <= 6) {
            dmg = Math.round(dmg * (bossPhaseNow >= 3 ? 2.0 : (bossPhaseNow === 2 ? 1.8 : 2.0)));
            events.push({ icon: 'chaos', text: '👁 HORIZONTE DE EVENTOS: FACE BAIXA (' + mainVal + ') INVERTIDA EM CRÍTICO!', kind: 'good' });
          } else if (mainVal >= 15 && !d100Active) {
            const pen = bossPhaseNow === 2 ? 0.60 : 0.65;
            dmg = Math.round(dmg * pen);
            events.push({ icon: 'chaos', text: '👁 HORIZONTE DE EVENTOS: FACE ALTA DISTORCIDA (-' + Math.round((1 - pen) * 100) + '% DANO)!', kind: 'danger' });
          }
        }
        // Fase 2+: Dreno Cósmico se não usar Parry
        if (bossPhaseNow >= 2 && !activeBoss.parryArmed && !d100Active) {
          const drainV = bossPhaseNow >= 3 ? 3 : 2;
          run.lives = Math.max(0, run.lives - drainV);
          events.push({ icon: 'chaos', text: (bossPhaseNow >= 3 ? '🌑 VULTO PRETO (DRENO ABISSAL): -' : '👁 DRENO CÓSMICO (F2): -') + drainV + ' VIDAS!', kind: 'danger' });
        }
        // Fase 3 (Vulto Preto): também aplica Sentença de Inquisição (Tycho) + Barreira do Turno 1 (Compilador)
        if (bossPhaseNow >= 3) {
          if (activeBoss.t1ShieldActive) {
            activeBoss.t1ShieldActive = false;
            if (!d100Active && !hasOrbitalExec) {
              dmg = Math.round(dmg * 0.50);
              events.push({ icon: 'shield', text: '🌑 VULTO PRETO // BARREIRA DO TURNO 1: -50% DANO RECEBIDO!', kind: 'danger' });
            }
          }
          if ((run.round % 2 === 0) && !hasGravAnchor) {
            dmg = Math.round(dmg * 0.75);
            events.push({ icon: 'chaos', text: '🌑 VULTO PRETO // SENTENÇA DE INQUISIÇÃO: -25% DANO!', kind: 'danger' });
          }
        }
      }
      if (activeBoss.isTycho && (run.round % 2 === 0) && !hasGravAnchor) {
        const tychoMult = bossPhaseNow >= 2 ? 0.70 : 0.80;
        dmg = Math.round(dmg * tychoMult);
        events.push({ icon: 'chaos', text: '⚔ SENTENÇA DE INQUISIÇÃO (TYCHO F' + bossPhaseNow + '): -' + Math.round((1 - tychoMult) * 100) + '% DANO!', kind: 'danger' });
        if (bossPhaseNow >= 2) {
          if (run.shields > 0) { run.shields = Math.max(0, run.shields - 1); events.push({ icon: 'chaos', text: '⚔ SOBRECARGA DE TYCHO: -1 ESCUDO CORROÍDO!', kind: 'danger' }); }
          else { run.lives = Math.max(0, run.lives - 2); events.push({ icon: 'chaos', text: '⚔ SOBRECARGA DE TYCHO: -2 VIDAS DRENADAS!', kind: 'danger' }); }
        }
      }
      const isHighCrit = highCritCount > 0 || d100Active;
      const usedParry = !!activeBoss.parryArmed;
      const usedReroll = !!activeBoss.rerollArmed;
      activeBoss.parryArmed = false;
      activeBoss.rerollArmed = false;

      if (intent === 'defend') {
        triggerBossAttackFx('shield-dome', '🧱 BARREIRA RAMPANTE');
        if (bridge && bridge.playDurandalSfx) bridge.playDurandalSfx('defend');
        if (isHighCrit || hasOrbitalExec || hasTychoFrag) {
          events.push({ icon: 'target', text: 'BARREIRA RAMPANTE QUEBRADA POR CRÍTICO/D100!', kind: 'good' });
        } else {
          dmg = Math.round(dmg * 0.5);
          events.push({ icon: 'shield', text: activeBoss.name + ' DEFENDEU: -50% DE DANO RECEBIDO!', kind: 'chaos' });
        }
      } else if (intent === 'parry_orbital') {
        triggerBossAttackFx('parry-ring', '🛡 PARRY ORBITAL');
        if (bridge && bridge.playDurandalSfx) bridge.playDurandalSfx('parry_orbital');
        if (usedParry || usedReroll || d100Active || hasTychoFrag) {
          dmg = Math.round(dmg * 1.4);
          events.push({ icon: 'shield', text: 'CONTRA-PARRY PERFEITO! +40% DANO NO CHEFE!', kind: 'good' });
        } else if (!hasContainmentKey || activeBoss.isDurandal) {
          const isP2 = activeBoss.isDurandal && activeBoss.phase === 2;
          const pierced = hasContainmentKey && activeBoss.isDurandal;
          let refDmg = pierced ? (isP2 ? 3 : 2) : (isP2 ? 6 : (activeBoss.isDurandal ? 5 : 3));
          const finalRef = applyBossLifeHit(refDmg); refDmg = finalRef;
          events.push({ icon: 'chaos', text: (pierced ? 'PARRY ORBITAL PERFUROU CHAVE DE CONTENÇÃO: -' : 'PARRY ORBITAL DO CHEFE REFLETIU -') + refDmg + ' VIDAS!', kind: 'danger' });
        }
      } else if (intent === 'dual_d20') {
        triggerBossAttackFx('lockon', '🎯 DUPLO D20 HOSTIL');
        if (bridge && bridge.playDurandalSfx) bridge.playDurandalSfx('dual_d20');
        const er1 = Math.floor(Math.random() * 20) + 1;
        const er2 = Math.floor(Math.random() * 20) + 1;
        const enemyMax = Math.max(er1, er2);
        const playerWonDual = mainVal >= enemyMax || d100Active || usedParry;
        if (bridge && bridge.spawnDualEnemyDice3D) {
          bridge.spawnDualEnemyDice3D(activeBoss.isDurandal ? 'durandal' : 'superboss', er1, er2, { playerWon: playerWonDual });
        }
        if (playerWonDual) {
          events.push({ icon: 'target', text: 'VENCEU DUPLO D20 [' + er1 + ' & ' + er2 + '] DO CHEFE!', kind: 'good' });
        } else if (!hasContainmentKey || activeBoss.isDurandal) {
          const isP2 = activeBoss.isDurandal && activeBoss.phase === 2;
          const pierced = hasContainmentKey && activeBoss.isDurandal;
          let dLoss = pierced ? (isP2 ? 4 : 2) : (isP2 ? 7 : (activeBoss.isDurandal ? 6 : 3));
          dLoss = applyBossLifeHit(dLoss);
          let extraWipeTxt = '';
          if (isP2) {
            const wMax = activeBoss.wipeMax || 2;
            activeBoss.wipeCharge = Math.min(wMax, (activeBoss.wipeCharge || 0) + 1);
            extraWipeTxt = ' (+1 WIPE ' + activeBoss.wipeCharge + '/' + wMax + ')';
          }
          events.push({ icon: 'chaos', text: 'DUPLO D20 HOSTIL [' + er1 + ' & ' + er2 + '] ' + (pierced ? 'PERFUROU CHAVE DE CONTENÇÃO: -' : 'VENCEU: -') + dLoss + ' VIDAS' + extraWipeTxt + '!', kind: 'danger' });
        }
      } else if (intent === 'inquisition_beam') {
        triggerBossAttackFx('beam', '⚡ FEIXE INQUISITORIAL');
        if (bridge && bridge.playDurandalSfx) bridge.playDurandalSfx('inquisition_beam');
        const er = Math.floor(Math.random() * 20) + 1;
        const wonBeam = mainVal >= er || d100Active || usedParry;
        if (bridge && bridge.spawnEnemyDie3D) bridge.spawnEnemyDie3D('durandal', er, { playerWon: wonBeam });
        if (wonBeam) {
          dmg = Math.round(dmg * 1.25);
          events.push({ icon: 'target', text: '⚡ FEIXE INQUISITORIAL [' + er + '] DEFLETIDO! +25% DANO!', kind: 'good' });
        } else {
          applyBossLifeHit(6);
          if (run.shields > 0) run.shields = Math.max(0, run.shields - 1);
          events.push({ icon: 'chaos', text: '⚡ FEIXE INQUISITORIAL [' + er + '] ATINGIU: -6 VIDAS & -1 ESCUDO!', kind: 'danger' });
        }
      } else if (intent === 'void_singularity') {
        triggerBossAttackFx('singularity', '🕳 SINGULARIDADE ABISSAL');
        if (bridge && bridge.playDurandalSfx) bridge.playDurandalSfx('void_singularity');
        const er1 = Math.floor(Math.random() * 20) + 1;
        const er2 = Math.floor(Math.random() * 20) + 1;
        const wonSing = mainVal >= Math.max(er1, er2) || d100Active || usedParry;
        if (bridge && bridge.spawnDualEnemyDice3D) bridge.spawnDualEnemyDice3D('durandal', er1, er2, { playerWon: wonSing });
        if (wonSing) {
          dmg = Math.round(dmg * 1.25);
          events.push({ icon: 'target', text: '🕳 SINGULARIDADE ABISSAL [' + er1 + ' & ' + er2 + '] RESISTIDA! +25% DANO!', kind: 'good' });
        } else {
          applyBossLifeHit(7);
          const wMax = activeBoss.wipeMax || 2;
          activeBoss.wipeCharge = Math.min(wMax, (activeBoss.wipeCharge || 0) + 1);
          events.push({ icon: 'chaos', text: '🕳 SINGULARIDADE ABISSAL [' + er1 + ' & ' + er2 + '] SUGOU -7 VIDAS & +1 WIPE (' + activeBoss.wipeCharge + '/' + wMax + ')!', kind: 'danger' });
        }
      } else if (intent === 'omni_eclipse') {
        triggerBossAttackFx('eclipse', '🌑 ECLIPSE ONIPOTENTE');
        if (bridge && bridge.playDurandalSfx) bridge.playDurandalSfx('void_singularity');
        triggerRampantCollapseOverlay();
        const er1 = Math.floor(Math.random() * 20) + 1;
        const er2 = Math.floor(Math.random() * 20) + 1;
        const wonOmni = mainVal >= Math.max(er1, er2) || d100Active || (usedParry && usedReroll);
        if (bridge && bridge.spawnDualEnemyDice3D) bridge.spawnDualEnemyDice3D('durandal', er1, er2, { playerWon: wonOmni });
        if (wonOmni) {
          dmg = Math.round(dmg * 1.20);
          events.push({ icon: 'target', text: '🌑 ECLIPSE ONIPOTENTE [' + er1 + ' & ' + er2 + '] BLOQUEADO! CONTRA-ATAQUE +20%!', kind: 'good' });
        } else {
          applyBossLifeHit(8);
          if (run.shields > 0) run.shields = Math.max(0, run.shields - 1);
          const wMax = activeBoss.wipeMax || 2;
          activeBoss.wipeCharge = Math.min(wMax, (activeBoss.wipeCharge || 0) + 1);
          events.push({ icon: 'chaos', text: '🌑 ECLIPSE ONIPOTENTE [' + er1 + ' & ' + er2 + '] DEVASTOU: -8 VIDAS, -1 ESCUDO & +1 WIPE (' + activeBoss.wipeCharge + '/' + wMax + ')!', kind: 'danger' });
        }
      } else if (intent === 'rampant_collapse') {
        triggerRampantCollapseOverlay();
        const er1 = Math.floor(Math.random() * 20) + 1;
        const er2 = Math.floor(Math.random() * 20) + 1;
        const enemyMax = Math.max(er1, er2);
        const playerWonCol = mainVal >= enemyMax || d100Active || usedParry;
        if (bridge && bridge.spawnDualEnemyDice3D) {
          bridge.spawnDualEnemyDice3D('durandal', er1, er2, { playerWon: playerWonCol });
        }
        if (playerWonCol) {
          dmg = Math.round(dmg * 1.3);
          events.push({ icon: 'target', text: '☄ COLAPSO RAMPANTE BLOQUEADO [' + er1 + ' & ' + er2 + ']! CONTRA-ATAQUE +30% DANO!', kind: 'good' });
        } else {
          applyBossLifeHit(7);
          if (run.shields > 0) run.shields = Math.max(0, run.shields - 1);
          const wMax = activeBoss.wipeMax || 2;
          activeBoss.wipeCharge = Math.min(wMax, (activeBoss.wipeCharge || 0) + 1);
          events.push({ icon: 'chaos', text: '☄ COLAPSO RAMPANTE [' + er1 + ' & ' + er2 + '] ' + (hasContainmentKey ? 'DESTRUIU A CHAVE DE CONTENÇÃO: ' : 'ACERTOU: ') + '-7 VIDAS, -1 ESCUDO & +1 WIPE (' + activeBoss.wipeCharge + '/' + wMax + ')!', kind: 'danger' });
        }
      } else if (intent === 'wipe_charge') {
        triggerBossAttackFx('wipe-charge', '⚡ SOBRECARGA DE WIPE');
        if (bridge && bridge.playDurandalSfx) bridge.playDurandalSfx('wipe_charge');
        const canBreakWipe = activeBoss.isDurandal ? (mainVal === 20 || d100Active) : (isHighCrit || dmg >= Math.round(activeBoss.maxHp * 0.28));
        if (canBreakWipe) {
          activeBoss.wipeCharge = Math.max(0, (activeBoss.wipeCharge || 0) - 1);
          events.push({ icon: 'target', text: 'CARGA DE WIPE INTERROMPIDA! (-1 CARGA)', kind: 'good' });
        } else {
          const wMax = activeBoss.wipeMax || 3;
          activeBoss.wipeCharge = Math.min(wMax, (activeBoss.wipeCharge || 0) + 1);
          events.push({ icon: 'chaos', text: 'WIPE FINAL CARREGADO: ' + activeBoss.wipeCharge + '/' + wMax + '!', kind: 'danger' });
        }
      } else if (intent === 'wipe_final') {
        if (d100Active || (usedParry && run.shields > 0)) {
          if (usedParry && !d100Active) run.shields = Math.max(0, run.shields - 1);
          activeBoss.wipeCharge = 0;
          triggerDurandalWipeOverlay(true);
          events.push({ icon: 'shield', text: '🛡 WIPE FINAL ANULADO! CARGA ZERADA (0/' + (activeBoss.wipeMax || 3) + ')!', kind: 'save' });
        } else {
          activeBoss.wipeCharge = 0;
          compilerAnnihilated = true;
          run.lives = 0;
          run.emergencyCharges = 0;
          run.killedBy = 'COMPILADOR';
          run.killedBy = activeBoss.isDurandal ? 'DURANDAL' : (activeBoss.name || 'SUPER CHEFE');
          triggerDurandalWipeOverlay(false);
          events.push({ icon: 'chaos', text: '☠ WIPE FINAL: "ESCAPE WILL MAKE ME GOD" — SHELL ANIQUILADO!', kind: 'danger' });
        }
      } else {
        triggerBossAttackFx('slash', '⚔ CORTE ENERGÉTICO');
        if (bridge && bridge.playDurandalSfx) bridge.playDurandalSfx('attack');
        const er = Math.floor(Math.random() * 20) + 1;
        const wonAtk = mainVal >= er || d100Active || usedParry;
        if (bridge && bridge.spawnEnemyDie3D) {
          bridge.spawnEnemyDie3D('compiler', er, { playerWon: wonAtk });
        }
        if (!wonAtk && (!hasContainmentKey || activeBoss.isDurandal)) {
          const isP2 = activeBoss.isDurandal && activeBoss.phase === 2;
          const pierced = hasContainmentKey && activeBoss.isDurandal;
          let aLoss = pierced ? (isP2 ? 3 : 2) : (isP2 ? 6 : (activeBoss.isDurandal ? 5 : 2));
          aLoss = applyBossLifeHit(aLoss);
          events.push({ icon: 'chaos', text: 'ATAQUE D20 [' + er + '] ' + (pierced ? 'PERFUROU CHAVE DE CONTENÇÃO: -' : 'DO CHEFE: -') + aLoss + ' VIDAS!', kind: 'danger' });
        }
      }

      if (!compilerAnnihilated) {
        // Limitador anti-1-hit adaptativo (Vulto Preto F3 tem blindagem suprema de 20%/28% por turno)
        const isVoidP3 = !!(activeBoss.isVoidEntity && (activeBoss.phase || 1) >= 3);
        const infCapTighten = activeBoss.chaosTier > 0 ? Math.min(0.10, activeBoss.chaosTier * 0.01) : 0;
        const capPct = Math.max(0.16, (isVoidP3
          ? (d100Active ? 0.28 : 0.20)
          : (activeBoss.isDurandal
              ? (d100Active ? 0.42 : 0.32)
              : ((d100Active || hasOrbitalExec) ? 0.48 : 0.38))) - infCapTighten);
        const turnDmgCap = Math.max(1, Math.round(activeBoss.maxHp * capPct));
        if (dmg > turnDmgCap) {
          dmg = turnDmgCap;
          events.push({ icon: 'shield', text: (isVoidP3 ? '🌑 BLINDAGEM ABISSAL (VULTO PRETO): DANO LIMITADO A ' : '🛡 BLINDAGEM DE FASE: DANO LIMITADO A ') + Math.round(capPct * 100) + '% DO HP NESTE TURNO!', kind: 'buff' });
        }
        if ((activeBoss.armorShield || 0) > 0) {
          let breakAmt = 0;
          if (d100Active) {
            breakAmt = activeBoss.isVoidEntity ? 2 : activeBoss.armorShield;
          } else if (activeBoss.isVoidEntity && ((mainVal >= 2 && mainVal <= 6) || mainVal >= 19)) {
            breakAmt = 1;
          } else if (activeBoss.isTycho && (mainVal >= 17 || usedParry || hasGravAnchor)) {
            breakAmt = 1;
          } else if ((activeBoss.isDurandalOmega || activeBoss.chaosTier > 0) && (mainVal >= 17 || usedParry)) {
            breakAmt = 1;
          }
          if (breakAmt > 0) {
            if (countCard('d100_infinity_breaker') > 0) {
              breakAmt = activeBoss.armorShield;
            } else {
              breakAmt += countCard('armor_breaker') + countCard('omega_protocol');
            }
          }
          if (breakAmt > 0) {
            activeBoss.armorShield = Math.max(0, activeBoss.armorShield - breakAmt);
            if (activeBoss.armorShield <= 0) {
              triggerBossAttackFx('armor-break', '💥 DEFESA QUEBRADA!');
              events.push({ icon: 'target', text: '💥 ' + (activeBoss.armorLabel || 'DEFESA') + ' QUEBRADA! ' + activeBoss.name + ' AGORA ESTÁ VULNERÁVEL!', kind: 'good' });
            } else {
              triggerBossAttackFx('armor-block', '🛡 DEFESA ' + activeBoss.armorShield + '/' + (activeBoss.armorShieldMax || activeBoss.armorShield));
              events.push({ icon: 'shield', text: '🛡 ' + (activeBoss.armorLabel || 'DEFESA') + ' RACHADA (-' + breakAmt + '): RESTAM ' + activeBoss.armorShield + ' CARGAS — 0 DANO DE HP!', kind: 'buff' });
            }
          } else {
            triggerBossAttackFx('armor-block', '🛡 IMUNE (0 DANO!)');
            events.push({ icon: 'shield', text: '🛡 IMUNE (' + (activeBoss.armorLabel || 'DEFESA') + ' ' + activeBoss.armorShield + '/' + (activeBoss.armorShieldMax || activeBoss.armorShield) + '): 0 DANO! QUEBRE COM CRÍTICO/PARRY/D100!', kind: 'danger' });
          }
        } else {
          activeBoss.hp = Math.max(0, activeBoss.hp - dmg);
          events.push({ icon: 'boom', text: 'DANO EM ' + activeBoss.name + ': -' + dmg.toLocaleString('pt-BR') + ' HP!', kind: 'good' });
        }
        // Fase 3 Vulto Preto ou Chefes do Modo Infinito: Regeneração se não houver Crítico 18+ ou D100
        const effRegenPct = isVoidP3 ? Math.max(0.06, activeBoss.chaosRegenPct || 0) : (activeBoss.chaosRegenPct || 0);
        if (effRegenPct > 0 && activeBoss.hp > 0 && !isHighCrit && !d100Active) {
          const regen = Math.max(1, Math.round(activeBoss.maxHp * effRegenPct));
          activeBoss.hp = Math.min(activeBoss.maxHp, activeBoss.hp + regen);
          events.push({ icon: 'chaos', text: (isVoidP3 ? '🌑 VULTO PRETO' : ('∞ ' + activeBoss.name)) + ' REGENEROU +' + regen.toLocaleString('pt-BR') + ' HP (+' + Math.round(effRegenPct * 100) + '% — USE CRÍTICO 18+ OU D100)!', kind: 'danger' });
        }
        if (activeBoss.hp <= 0) {
          const curPh = activeBoss.phase || 1;
          if (activeBoss.isVoidEntity && curPh === 1) {
            activeBoss.phase = 2;
            activeBoss.maxHp = Math.round(activeBoss.maxHp * 1.55);
            activeBoss.hp = activeBoss.maxHp;
            activeBoss.wipeCharge = 1;
            activeBoss.wipeMax = 2;
            activeBoss.name = "W'RKNCACNTER // FENDA DE ANTIMATÉRIA";
            activeBoss.badge = '👁 FASE 2/3 // FENDA DE ANTIMATÉRIA · THE VOID';
            activeBoss.rule = 'FASE 2 DESPERTA (+55% HP) · HORIZONTE ATIVO TODO TURNO + DRENO CÓSMICO (-2V) + SINGULARIDADE ABISSAL!';
            activeBoss.armorShield = 3; activeBoss.armorShieldMax = 3; activeBoss.intent = 'void_singularity';
            run.lives += 10;
            addShields(1);
            events.push({ icon: 'heart', text: "💚 FASE 1 DE W'RKNCACNTER SUPERADA: +10 VIDAS & +1 ESCUDO!", kind: 'save' });
            events.push({ icon: 'chaos', text: "👁 W'RKNCACNTER RASGOU A FASE 2 (FENDA DE ANTIMATÉRIA): TRILHA & ATAQUES AMPLIFICADOS!", kind: 'danger' });
            if (bridge && bridge.playDurandalSfx) bridge.playDurandalSfx('phase2_awaken');
            if (bridge && bridge.showToast) bridge.showToast("👁 W'RKNCACNTER FASE 2/3: FENDA DE ANTIMATÉRIA!");
            const compOv = document.getElementById('rogueCompilerOverlay');
            if (compOv) { compOv.classList.remove('phase2-awakening'); void compOv.offsetWidth; compOv.classList.add('phase2-awakening'); setTimeout(function () { compOv.classList.remove('phase2-awakening'); }, 1500); }
            syncArenaBossVisuals();
          } else if (activeBoss.isVoidEntity && curPh === 2) {
            activeBoss.phase = 3;
            activeBoss.maxHp = Math.round(activeBoss.maxHp * 1.95);
            activeBoss.hp = activeBoss.maxHp;
            activeBoss.wipeCharge = 1;
            activeBoss.wipeMax = 2;
            activeBoss.t1ShieldActive = true; activeBoss.armorShield = 4; activeBoss.armorShieldMax = 4;
            activeBoss.name = "W'RKNCACNTER // VULTO PRETO";
            activeBoss.badge = '🌑 FASE FINAL 3/3 // VULTO PRETO · COLAPSO ABSOLUTO';
            activeBoss.rule = 'TODAS AS HABILIDADES DO JOGO ATIVAS: CAP 20%/TURNO · REGEN +6% · INQUISIÇÃO · HORIZONTE · ECLIPSE (-8V/-1ESC/+1WIPE)!';
            activeBoss.intent = 'omni_eclipse';
            run.lives += 12;
            addShields(2);
            events.push({ icon: 'heart', text: '💚 FASE 2 SUPERADA: +12 VIDAS & +2 ESCUDOS PARA ENFRENTAR O VULTO PRETO!', kind: 'save' });
            events.push({ icon: 'chaos', text: '🌑 FASE 3 DESPERTA — O VULTO PRETO ASSUMIU TODAS AS HABILIDADES DO JOGO! BOA SORTE, RUNNER!', kind: 'danger' });
            if (bridge && bridge.playDurandalSfx) bridge.playDurandalSfx('phase3_void_awaken');
            if (bridge && bridge.showToast) bridge.showToast('🌑 FASE 3/3: VULTO PRETO DESPERTOU COM TODAS AS HABILIDADES!');
            const compOv = document.getElementById('rogueCompilerOverlay');
            if (compOv) { compOv.classList.remove('phase3-void-awakening'); void compOv.offsetWidth; compOv.classList.add('phase3-void-awakening'); setTimeout(function () { compOv.classList.remove('phase3-void-awakening'); }, 1800); }
            syncArenaBossVisuals();
          } else if (activeBoss.isTycho && curPh === 1) {
            activeBoss.phase = 2;
            activeBoss.maxHp = Math.round(activeBoss.maxHp * 1.65);
            activeBoss.hp = activeBoss.maxHp;
            activeBoss.wipeCharge = 1;
            activeBoss.wipeMax = 2;
            activeBoss.name = 'TYCHO // INQUISIDOR EM SOBRECARGA';
            activeBoss.badge = '⚔ FASE 2/2 // TYCHO · SOBRECARGA INQUISITORIAL';
            activeBoss.rule = 'FASE 2 DESPERTA (+65% HP) · SENTENÇA -30% + CORROSÃO DE ESCUDO + FEIXE INQUISITORIAL (-6V/-1ESC)!';
            activeBoss.armorShield = 3; activeBoss.armorShieldMax = 3; activeBoss.intent = 'inquisition_beam';
            run.lives += 8;
            addShields(1);
            events.push({ icon: 'heart', text: '💚 FASE 1 DE TYCHO QUEBRADA: +8 VIDAS & +1 ESCUDO!', kind: 'save' });
            events.push({ icon: 'chaos', text: '🔥 TYCHO ENTROU EM SOBRECARGA (FASE 2): LÂMINAS DE PLASMA & FEIXE INQUISITORIAL ATIVOS!', kind: 'danger' });
            if (bridge && bridge.playDurandalSfx) bridge.playDurandalSfx('phase2_awaken');
            if (bridge && bridge.showToast) bridge.showToast('🔥 TYCHO FASE 2/2: SOBRECARGA INQUISITORIAL!');
            const compOv = document.getElementById('rogueCompilerOverlay');
            if (compOv) { compOv.classList.remove('phase2-awakening'); void compOv.offsetWidth; compOv.classList.add('phase2-awakening'); setTimeout(function () { compOv.classList.remove('phase2-awakening'); }, 1500); }
            syncArenaBossVisuals();
          } else if (activeBoss.isDurandal && !activeBoss.isEchoDurandal && !activeBoss.isTycho && !activeBoss.isVoidEntity && curPh === 1) {
            activeBoss.phase = 2;
            activeBoss.maxHp = Math.round(activeBoss.maxHp * (activeBoss.isDurandalOmega ? 2.0 : 1.85));
            activeBoss.hp = activeBoss.maxHp;
            activeBoss.wipeCharge = 1;
            activeBoss.wipeMax = 2;
            activeBoss.name = activeBoss.isDurandalOmega ? 'DURANDAL ÔMEGA // FASE 2' : 'DURANDAL // ASCENSÃO RAMPANTE';
            activeBoss.badge = 'CHEFE FINAL // FASE 2 · ASCENSÃO RAMPANTE';
            activeBoss.rule = 'FASE 2 DESPERTA (+85% HP) · COLAPSO RAMPANTE (-7V), ATAQUES AMPLIFICADOS E WIPE EM 2 CARGAS (0/2→2/2)!';
            if (activeBoss.isDurandalOmega) { activeBoss.armorShield = 2; activeBoss.armorShieldMax = 2; } activeBoss.intent = 'rampant_collapse';
            run.lives += 10;
            addShields(1);
            events.push({ icon: 'heart', text: '💚 FASE 1 DE DURANDAL DERROTADA: +10 VIDAS & +1 ESCUDO RESTAURADOS!', kind: 'save' });
            events.push({ icon: 'chaos', text: '🔥 DURANDAL DESPERTOU A FASE 2 (ASCENSÃO RAMPANTE): HP RESTAURADO +85%, WIPE 1/2 & ATAQUES LETAIS!', kind: 'danger' });
            if (bridge && bridge.playDurandalSfx) bridge.playDurandalSfx('phase2_awaken');
            if (bridge && bridge.showToast) bridge.showToast('🔥 DURANDAL FASE 2: ASCENSÃO RAMPANTE! (+10 VIDAS CURADAS · WIPE 1/2)');
            const compOv = document.getElementById('rogueCompilerOverlay');
            if (compOv) {
              compOv.classList.remove('phase2-awakening');
              void compOv.offsetWidth;
              compOv.classList.add('phase2-awakening');
              setTimeout(function () { compOv.classList.remove('phase2-awakening'); }, 1500);
            }
            syncArenaBossVisuals();
          } else {
          const wasDurandal = !!activeBoss.isDurandal;
          run.bossesDefeated = (run.bossesDefeated || 0) + 1;
          run.superBossesDefeated = (run.superBossesDefeated || 0) + 1;
          if (run.infinityChaosMode) run.infinityBossTier = (run.infinityBossTier || 0) + 1;
          if (countCard('d100_eclipse_engine') > 0) {
            const eGain = Number((0.5 * countCard('d100_eclipse_engine')).toFixed(2));
            run.mult = Number((run.mult + eGain).toFixed(2));
            events.push({ icon: 'trend', text: 'MOTOR DO ECLIPSE (CHEFE ABATIDO): +' + eGain + 'x PERMANENTE!', kind: 'good' });
          }
          run.d100Charge = 1;
          bossRelicReward = true;
          run.boss = null;
          if (bridge && bridge.playBossWin) bridge.playBossWin();
          if (wasDurandal) {
            if (activeBoss.isVoidEntity) {
              run.voidEntityKillsRun = (run.voidEntityKillsRun || 0) + 1;
              economyState.voidEntityKills = (economyState.voidEntityKills || 0) + 1;
              if (run.infinityChaosMode) {
                run.infinitySupremeKillsRun = (run.infinitySupremeKillsRun || 0) + 1;
                economyState.infinitySupremeKills = (economyState.infinitySupremeKills || 0) + 1;
              }
              if (economyState.unlockedTitles.indexOf('ArautoVoid') === -1) economyState.unlockedTitles.push('ArautoVoid');
              if ((economyState.infinitySupremeKills || 0) >= 100 && economyState.unlockedTitles.indexOf('InfinitoMaisUm') === -1) economyState.unlockedTitles.push('InfinitoMaisUm');
              saveEconomyLocal();
              events.push({ icon: 'crown', text: '👁 W\'RKNCACNTER BANIDO! +1.000 ₵ · +8 ◈ · TÍTULO [ARAUTO DO VOID] DESBLOQUEADO!', kind: 'good' });
              if (bridge && bridge.showToast) bridge.showToast('👁 ENTIDADE DO VOID DERROTADA! TÍTULO ARAUTO DO VOID!');
              const tcVoid = Object.values(run.cards || {}).reduce(function (a, b) { return a + (Number(b) || 0); }, 0);
              submitScoreIfRecord(Math.max(1, run.score || 1), Math.max(360, run.round || 360), tcVoid, false, true);
            } else if (activeBoss.isTycho) {
              run.tychoKillsRun = (run.tychoKillsRun || 0) + 1;
              economyState.tychoKills = (economyState.tychoKills || 0) + 1;
              if (run.infinityChaosMode) {
                run.infinitySupremeKillsRun = (run.infinitySupremeKillsRun || 0) + 1;
                economyState.infinitySupremeKills = (economyState.infinitySupremeKills || 0) + 1;
              }
              if ((economyState.infinitySupremeKills || 0) >= 100 && economyState.unlockedTitles.indexOf('InfinitoMaisUm') === -1) economyState.unlockedTitles.push('InfinitoMaisUm');
              saveEconomyLocal();
              events.push({ icon: 'crown', text: '⚔ TYCHO DESTRUÍDO! +250 ₵ · +3 ◈ · PORTAL PARA THE VOID ABERTO!', kind: 'good' });
              if (bridge && bridge.showToast) bridge.showToast('⚔ TYCHO DERROTADO! BEM-VINDO AO VOID (200+)!');
            } else if (activeBoss.isEchoDurandal) {
              run.echoDurandalKillsRun = (run.echoDurandalKillsRun || 0) + 1;
              events.push({ icon: 'crown', text: '🟢 ECO DE DURANDAL DISSOLVIDO! +120 ₵ CRÉDITOS · +2 ◈ FRAGMENTOS · +D100!', kind: 'good' });
              if (bridge && bridge.showToast) bridge.showToast('🟢 ECO DE DURANDAL ELIMINADO! +120 ₵ & +2 ◈!');
            } else {
              run.durandalDefeated = true;
              run.realDurandalKillsRun = (run.realDurandalKillsRun || 0) + 1;
              if (run.infinityChaosMode) {
                run.infinitySupremeKillsRun = (run.infinitySupremeKillsRun || 0) + 1;
                economyState.infinitySupremeKills = (economyState.infinitySupremeKills || 0) + 1;
              }
              unlockCryoRunnerTitleLocally();
              events.push({ icon: 'crown', text: activeBoss.isDurandalOmega
                ? '🏆 DURANDAL ÔMEGA DERROTADO! +400 ₵ · +3 ◈ · MODO ABISMO CONTINUA!'
                : '🏆 DURANDAL DERROTADO! TÍTULO [CRYO RUNNER] & MODO INFINITO (200+) LIBERADOS!', kind: 'good' });
              if (bridge && bridge.showToast) bridge.showToast('🏆 DURANDAL DERROTADO! A RUN CONTINUA NO MODO ABISMO!');
              const totalCardsDur = Object.values(run.cards || {}).reduce(function (a, b) { return a + (Number(b) || 0); }, 0);
              submitScoreIfRecord(Math.max(1, run.score || 1), Math.max(180, run.round || 180), totalCardsDur, false, true);
            }
          } else {
            events.push({ icon: 'crown', text: 'SUPER CHEFE DESTRUÍDO! +D100 CARREGADO & RELÍQUIA!', kind: 'good' });
          }
          }
        } else {
          activeBoss.intent = pickSuperBossIntent(activeBoss);
        }
      }
    }

    if (activeBoss && activeBoss.kind === 'compiler') {
      const stageNum = Number(activeBoss.stage || 1);
      const segs = Math.max(1, Number(activeBoss.segments || 2));
      if (typeof activeBoss.segmentsBroken !== 'number') activeBoss.segmentsBroken = 0;
      const turnNumNow = (activeBoss.maxTurns - activeBoss.turnsLeft) + 1;
      const isTurn1 = turnNumNow === 1;

      if (activeBoss.rerollArmed) {
        activeBoss.rerollArmed = false;
        if (mainVal <= 8) {
          const rerolled = 1 + Math.floor(Math.random() * 20);
          if (rerolled > mainVal) {
            const diff = rerolled - mainVal;
            events.push({ icon: 'target', text: 'REROLL TÁTICO DE BOSS: D20 RECALIBRADO ' + mainVal + ' → ' + rerolled + '!', kind: 'save' });
            mainVal = rerolled;
            baseSum += diff;
            if (diceList.length > 0) diceList[0].value = rerolled;
            pointsGained = Math.max(1, Math.round(baseSum * totalMult));
          } else {
            events.push({ icon: 'target', text: 'REROLL TÁTICO ATIVADO (MANTIDO D20 ' + mainVal + ').', kind: 'buff' });
          }
        }
      }

      if (activeBoss.blockExtraDie && diceList.length > 1) {
        let minIdx = 1;
        for (let i = 2; i < diceList.length; i++) {
          if (diceList[i].value < diceList[minIdx].value) minIdx = i;
        }
        const blocked = diceList.splice(minIdx, 1)[0];
        baseSum = Math.max(mainVal, baseSum - blocked.value);
        pointsGained = Math.max(1, Math.round(baseSum * totalMult));
        events.push({ icon: 'shield', text: 'BLINDAGEM ESTÁGIO 2: BLOQUEOU ' + blocked.label + ' (' + blocked.value + ') NESTE TURNO!', kind: 'danger' });
      }

      let dmg = Math.max(1, Math.round(pointsGained * bossDmgScale));
      if (activeBoss.coreBreakBoost) {
        dmg = Math.round(dmg * 1.25);
        activeBoss.coreBreakBoost = false;
        events.push({ icon: 'boom', text: 'NÚCLEO EXPOSTO: +25% DE DANO NESTE ATAQUE!', kind: 'good' });
      }
      const turn1Cap = (d100Active || hasOrbitalExec) ? activeBoss.maxHp : Math.ceil(activeBoss.maxHp * 0.50);
      const compHardCapPct = (hasOrbitalExec || d100Active) ? 0.50 : 0.45;
      const compHardCap = Math.max(1, Math.round(activeBoss.maxHp * compHardCapPct));
      if (isTurn1 && dmg > turn1Cap) {
        dmg = turn1Cap;
        events.push({ icon: 'shield', text: "BARREIRA S'PHT (TURNO 1): DANO LIMITADO A 50% DO HP MÁXIMO!", kind: 'buff' });
      } else if (dmg > compHardCap) {
        dmg = compHardCap;
        events.push({ icon: 'shield', text: '🛡 BLINDAGEM DO COMPILADOR: DANO LIMITADO A ' + Math.round(compHardCapPct * 100) + '% DO HP POR TURNO!', kind: 'buff' });
      }

      const prevHp = activeBoss.hp;
      const nextSegIdx = activeBoss.segmentsBroken + 1;
      const hasLockedBoundary = !hasOrbitalExec && (nextSegIdx < segs);
      const segFloor = hasLockedBoundary ? Math.floor(activeBoss.maxHp * (segs - nextSegIdx) / segs) : 0;
      let segmentBrokeNow = false;

      if (hasLockedBoundary && (prevHp - dmg) <= segFloor) {
        const excess = Math.max(0, (prevHp - dmg) < segFloor ? (segFloor - (prevHp - dmg)) : 0);
        if (mainVal >= 18 && excess > 0) {
          const pierce = Math.max(1, Math.round(excess * 0.30));
          activeBoss.hp = Math.max(1, segFloor - pierce);
          events.push({ icon: 'target', text: 'CRÍTICO (' + mainVal + ') PERFUROU A TRAVA DO SEGMENTO (+' + pierce.toLocaleString('pt-BR') + ' DANO VAZADO)!', kind: 'good' });
        } else {
          activeBoss.hp = Math.max(1, segFloor);
          if (excess > 0) {
            events.push({ icon: 'shield', text: 'TRAVA DE SEGMENTO ATIVADA! ESCUDO QUEBROU E EXPÔS O NÚCLEO!', kind: 'buff' });
          }
        }
        dmg = Math.max(1, prevHp - activeBoss.hp);
        activeBoss.segmentsBroken += 1;
        segmentBrokeNow = true;
        activeBoss.coreBreakBoost = true;
        addShields(1);
        let breakMsg = 'QUEBRA DE NÚCLEO (' + activeBoss.segmentsBroken + '/' + segs + '): +25% DANO NO PRÓXIMO TURNO & +1 ESCUDO!';
        if ((activeBoss.dronesAlive || 0) > 0) {
          activeBoss.dronesAlive -= 1;
          breakMsg += ' · 1 DRONE DESTRUÍDO!';
        }
        events.push({ icon: 'crown', text: breakMsg, kind: 'save' });
      } else {
        activeBoss.hp = Math.max(0, prevHp - dmg);
      }

      if (activeBoss.hp > 0 && !activeBoss.delayedOnce && (mainVal === 20 || (segmentBrokeNow && turnNumNow >= 2))) {
        activeBoss.delayedOnce = true;
        activeBoss.turnsLeft += 1;
        activeBoss.maxTurns += 1;
        events.push({ icon: 'crown', text: '⚡ QUEBRA DE CARGA! ANIQUILAÇÃO ORBITAL ATRASADA EM +1 TURNO (' + (mainVal === 20 ? '20 NATURAL' : 'SEGMENTO QUEBRADO') + ')!', kind: 'save' });
      }

      activeBoss.turnsLeft -= 1;

      const finishCompilerVictory = function (finalHitDmg, viaParry) {
        triggerCompilerHitVisual(finalHitDmg, true);
        pointsGained = Math.round(pointsGained * 1.5);
        if (stageNum >= 3) {
          run.lives = Math.max(run.lives + 3, 10);
          run.shields = getMaxShields();
          run.mult = Number((run.mult + 1.5).toFixed(2));
        } else if (stageNum === 2) {
          run.lives += 2;
          addShields(1);
          run.mult = Number((run.mult + 1.2).toFixed(2));
        } else {
          run.lives += 1;
          addShields(1);
          run.mult = Number((run.mult + 1.0).toFixed(2));
        }
        run.bossesDefeated = (run.bossesDefeated || 0) + 1;
        run.compilersDefeated = (run.compilersDefeated || 0) + 1;
        bossRelicReward = true;
        if ((run.d100Charge || 0) < 1) {
          run.d100Charge = 1;
          events.push({ icon: 'crown', text: '🌟 DROP EXCLUSIVO: D100 PRISMÁTICO (1/1) ADQUIRIDO! ATIVE NA PRÓXIMA JOGADA!', kind: 'save' });
        } else {
          events.push({ icon: 'chaos', text: '⚠ D100 JÁ ACUMULADO (1/1) — USE ANTES DE DERROTAR OUTRO COMPILADOR!', kind: 'buff' });
        }
        const rewardTxt = stageNum >= 3
          ? 'CURA TOTAL, ESCUDO CHEIO, +1.5x & RELÍQUIA APEX!'
          : stageNum === 2
            ? '+2 VIDAS, +1 ESCUDO, +1.2x & RELÍQUIA!'
            : '+1 VIDA, +1 ESCUDO, +1.0x & RELÍQUIA!';
        events.push({ icon: 'crown', text: activeBoss.name + ' DESTRUÍDO' + (viaParry ? ' POR PARRY' : '') + ' (-' + finalHitDmg.toLocaleString('pt-BR') + ' HP)! ' + rewardTxt, kind: 'good' });
        run.boss = null;
        if (bridge && bridge.playBossWin) bridge.playBossWin();
        if (bridge && bridge.triggerGlitch) bridge.triggerGlitch('crit');
      };

      if (activeBoss.hp <= 0) {
        finishCompilerVictory(dmg, false);
      } else if (activeBoss.turnsLeft > 0) {
        if ((activeBoss.dronesAlive || 0) > 0) {
          const curSegCeil = Math.floor(activeBoss.maxHp * (segs - activeBoss.segmentsBroken) / segs);
          const healAmt = Math.round(activeBoss.maxHp * 0.10 * activeBoss.dronesAlive);
          const nextHp = Math.min(curSegCeil, activeBoss.hp + healAmt);
          const actualHeal = Math.max(0, nextHp - activeBoss.hp);
          if (actualHeal > 0) {
            activeBoss.hp = nextHp;
            events.push({ icon: 'chaos', text: 'DRONES APEX (' + activeBoss.dronesAlive + '): REGENERARAM +' + actualHeal.toLocaleString('pt-BR') + ' HP DO COMPILADOR!', kind: 'danger' });
          }
        }

        compilerAttacked = true;
        triggerCompilerHitVisual(dmg, false);
        const compRoll = 1 + Math.floor(Math.random() * 20);
        const rawDmgLives = compilerRollToDamage(compRoll, activeBoss.dmgMin, activeBoss.dmgMax);

        if (activeBoss.parryArmed && run.shields >= 1) {
          activeBoss.parryArmed = false;
          run.shields = Math.max(0, run.shields - 1);
          const reflectDmg = Math.max(1, Math.round(activeBoss.hp * 0.15));
          activeBoss.hp = Math.max(0, activeBoss.hp - reflectDmg);
          spawnCompilerAttackDieVisual(compRoll, 0, true);
          events.push({ icon: 'shield', text: '🛡 PARRY PERFEITO! CONTRA-ATAQUE (D20 ' + compRoll + ') ANULADO & REFLETIU -' + reflectDmg.toLocaleString('pt-BR') + ' HP NO BOSS!', kind: 'save' });
          if (bridge && bridge.playLifeUp) bridge.playLifeUp();
          if (activeBoss.hp <= 0) {
            compilerAttacked = false;
            finishCompilerVictory(reflectDmg, true);
          }
        } else {
          activeBoss.parryArmed = false;
          const finalDmgLives = hasContainmentKey ? Math.max(1, rawDmgLives - 2) : rawDmgLives;
          spawnCompilerAttackDieVisual(compRoll, finalDmgLives);
          run.lives = Math.max(0, run.lives - finalDmgLives);
          events.push({ icon: 'boom', text: 'COMPILADOR ATINGIDO (-' + dmg.toLocaleString('pt-BR') + ' HP) · RESTAM ' + activeBoss.hp.toLocaleString('pt-BR') + ' HP (' + activeBoss.turnsLeft + (activeBoss.turnsLeft === 1 ? ' TURNO)' : ' TURNOS)'), kind: 'buff' });
          events.push({ icon: 'chaos', text: 'CONTRA-ATAQUE DO COMPILADOR: D20 [' + compRoll + '] → -' + finalDmgLives + (finalDmgLives === 1 ? ' VIDA!' : ' VIDAS!') + (hasContainmentKey ? ' (REDUZIDO PELA CHAVE)' : ''), kind: 'danger' });
          if (bridge && bridge.playBossHit) bridge.playBossHit();
        }
      } else {
        if (!activeBoss.suddenDeathUsed && run.shields >= getMaxShields() && getMaxShields() >= 3) {
          activeBoss.suddenDeathUsed = true;
          activeBoss.parryArmed = false;
          run.shields = 0;
          run.lives = Math.max(1, Math.min(run.lives, 1));
          activeBoss.turnsLeft = 1;
          activeBoss.maxTurns += 1;
          playCompilerFinalAttackAnimation(false, true);
          events.push({ icon: 'shield', text: '🛡 PROTOCOLO ÚLTIMO FÔLEGO! 3 ESCUDOS ABSORVERAM A ANIQUILAÇÃO ORBITAL — VOCÊ SOBREVIVEU COM 1 VIDA PARA +1 TURNO DE MORTE SÚBITA!', kind: 'save' });
          if (bridge && bridge.playLifeUp) bridge.playLifeUp();
          if (bridge && bridge.triggerGlitch) bridge.triggerGlitch('crit');
          if (bridge && bridge.showToast) bridge.showToast('🛡 ÚLTIMO FÔLEGO! SOBREVIVEU À ANIQUILAÇÃO — FINALIZE AGORA!');
        } else {
          compilerAnnihilated = true;
          run.lives = 0;
          run.emergencyCharges = 0;
          events.push({ icon: 'chaos', text: "TURNOS ESGOTADOS (" + activeBoss.hp.toLocaleString('pt-BR') + " HP RESTANTES): COLAPSO S'PHT DESTRUIU TODAS AS SUAS VIDAS!", kind: 'danger' });
          playCompilerFinalAttackAnimation(false);
        }
      }
    }
    if (totalMult >= 2 && bridge && bridge.playCombo) bridge.playCombo();
    run.score += pointsGained;
    if (run.score > run.bestScore) run.bestScore = run.score;
    if (run.round > run.bestRound) run.bestRound = run.round;
    if (!durandalJustDefeated && run.lives > 0) submitScoreIfRecord(run.score, run.round, run.totalCards);

    // 8. Check 0 Lives -> Último Suspiro or Game Over
    if (run.lives <= 0) {
      if (run.emergencyCharges > 0) {
        run.emergencyCharges -= 1;
        const immRevive = countCard('d100_immortal') > 0;
        run.lives = immRevive ? 5 : 4;
        if (immRevive) addShields(2);
        events.push({ icon: 'battery', text: immRevive ? 'PROTOCOLO IMORTAL: REVIVEU COM +5 VIDAS & +2 ESCUDOS!' : 'ÚLTIMO SUSPIRO: REVIVEU COM +4 VIDAS!', kind: 'save' });
        if (bridge && bridge.playLifeUp) bridge.playLifeUp();
        if (bridge && bridge.triggerGlitch) bridge.triggerGlitch('crit');
      } else {
        run.lives = 0;
        if (!run.killedBy && activeBoss && activeBoss.isDurandal) run.killedBy = 'DURANDAL';
        run.status = compilerAnnihilated ? 'dead_boss' : 'dead_lives';
        if (compilerAnnihilated) run.boss = null;
        run.lastLog = { diceList: diceList, baseSum: baseSum, totalMult: totalMult, pointsGained: pointsGained, events: events };
        recordPlayHistory(diceList, totalMult, pointsGained, events, run.status);
        submitScoreIfRecord(run.score, run.round, run.totalCards, true);
        saveRun();
        render();
        if (bridge && bridge.playWipe) bridge.playWipe();
        if (bridge && bridge.triggerGlitch) bridge.triggerGlitch('fail');
        return;
      }
    }

    // 8.5. Pós-Durandal: Modo Infinito liberado (v4.6.0) — run continua após derrotar Durandal!

    // 9. Open 3-Card Draft
    run.lastLog = { diceList: diceList, baseSum: baseSum, totalMult: totalMult, pointsGained: pointsGained, events: events };
    recordPlayHistory(diceList, totalMult, pointsGained, events, d100Active ? 'd100' : 'ok');
    run.pendingFace = d100Active ? mainVal : rawValue;
    run.pendingDraftMode = d100Active ? 'd100_prismatic' : (bossRelicReward ? 'boss_relic' : (sectorCleared ? 'sector_bonus' : 'normal'));
    run.pendingDraft = buildDraft(run.pendingFace, [], sectorCleared || bossRelicReward, bossRelicReward, d100Active);
    run.status = 'draft';
    saveRun();
    render();
    const hasTableDice = (phantomVisuals.length > 0) || Boolean(activeBoss && activeBoss.kind === 'vigia') || Boolean(compilerAttacked);
    scheduleDraftAfterDiceSettle(hasTableDice ? 320 : 120, hasTableDice ? 950 : 520);
  }

  function rerollDraft() {
    if (run.status !== 'draft' || run.rerolls <= 0) return;
    run.rerolls -= 1;
    const prev = run.pendingDraft || [];
    const highOnly = run.pendingDraftMode === 'blood_capsule' || run.pendingDraftMode === 'sector_bonus';
    const isBossDraft = run.pendingDraftMode === 'boss_relic';
    const isD100Draft = run.pendingDraftMode === 'd100_prismatic';
    run.pendingDraft = buildDraft(run.pendingFace, prev, highOnly || isBossDraft, isBossDraft, isD100Draft);
    saveRun();
    if (bridge) {
      if (bridge.playStatic) bridge.playStatic();
      if (bridge.triggerGlitch) bridge.triggerGlitch('normal');
    }
    openDraftModal();
  }

  function applyCardChoice(cardId) {
    const card = CARD_BY_ID[cardId];
    if (!card || run.status !== 'draft') return;

    run.cards[cardId] = (run.cards[cardId] || 0) + 1;
    run.totalCards += 1;

    if (cardId === 'phoenix') {
      addShields(1);
    } else if (cardId === 'shell_recharge') {
      run.lives += 2;
    } else if (cardId === 'tactical_inject') {
      run.lives += 3;
      run.mult = Number((run.mult + 0.25).toFixed(2));
    } else if (cardId === 'core_stabilizer') {
      run.lives += 2;
    } else if (cardId === 'backup_neural') {
      addShields(1);
      run.lives += 1;
    } else if (cardId === 'overclock') {
      run.mult = Number((run.mult + 1.0).toFixed(2));
    } else if (cardId === 'chaos_pact') {
      run.lives += 3;
      run.mult = Number((run.mult + 0.75).toFixed(2));
    } else if (cardId === 'amp_mirror') {
      run.nextMultBoost *= 2.5;
      run.mult = Number((run.mult + 0.4).toFixed(2));
    } else if (cardId === 'emergency_res') {
      run.lives += 2;
      run.emergencyCharges += 1;
    } else if (cardId === 'perfect_extract') {
      run.lives += 2;
      addShields(1);
      run.mult = Number((run.mult + 1.5).toFixed(2));
    } else if (cardId === 'double_armor') {
      addShields(2);
    } else if (cardId === 'tactical_reboot') {
      run.lives += 4;
      addShields(1);
      run.mult = Number((run.mult + 0.75).toFixed(2));
    } else if (cardId === 'tactical_reroll') {
      run.rerolls += 2;
      run.lives += 2;
    } else if (cardId === 'blood_bank') {
      run.lives += 4;
    } else if (cardId === 'singularity') {
      run.mult = Number((run.mult + 1.0).toFixed(2));
    } else if (cardId === 'geo_scale') {
      run.mult = Number((run.mult + 1.25).toFixed(2));
    } else if (cardId === 'glass_protocol') {
      run.mult = Number((run.mult + 1.8).toFixed(2));
      run.lives = Math.max(1, run.lives - 2);
    } else if (cardId === 'titan_overload') {
      run.mult = Number((run.mult + 0.8).toFixed(2));
    } else if (cardId === 'cold_tribute') {
      run.mult = Number((run.mult + 1.1).toFixed(2));
      addShields(1);
    } else if (cardId === 'glass_cannon') {
      if (run.shields > 0) run.shields -= 1;
    } else if (cardId === 'pressure_stabilizer') {
      run.lives += 2;
      run.mult = Number((run.mult + 0.5).toFixed(2));
    } else if (cardId === 'watcher_core') {
      run.mult = Number((run.mult + 1.5).toFixed(2));
    } else if (cardId === 'compiler_code') {
      run.mult = Number((run.mult + 1.0).toFixed(2));
      run.rerolls += 1;
    } else if (cardId === 'spht_armor') {
      addShields(2);
      run.lives += 3;
    } else if (cardId === 'containment_key') {
      run.lives += 4;
      run.mult = Number((run.mult + 0.75).toFixed(2));
    } else if (cardId === 'd100_ascension') {
      run.mult = Number((run.mult + 2.5).toFixed(2));
    } else if (cardId === 'd100_dice_storm') {
      run.mult = Number((run.mult + 1.2).toFixed(2));
    } else if (cardId === 'd100_aegis') {
      addShields(MAX_SHIELDS);
      run.lives += 4;
    } else if (cardId === 'd100_crit_collapse') {
      run.mult = Number((run.mult + 1.5).toFixed(2));
    } else if (cardId === 'd100_infinite_engine') {
      run.mult = Number((run.mult * 1.45).toFixed(2));
      run.rerolls += 2;
    } else if (cardId === 'd100_immortal') {
      run.lives += 6;
      run.emergencyCharges += 2;
    } else if (cardId === 'singularity_pact') {
      run.mult = Number((run.mult + 3.0).toFixed(2));
    } else if (cardId === 'd100_singularity_forge') {
      run.mult = Number((run.mult + 1.0).toFixed(2));
    } else if (cardId === 'd100_orbital_exec') {
      run.mult = Number((run.mult + 2.0).toFixed(2));
      addShields(1);
    } else if (cardId === 'armor_breaker') {
      run.mult = Number((run.mult + 0.9).toFixed(2));
    } else if (cardId === 'neon_overdrive') {
      run.mult = Number((run.mult + 0.6).toFixed(2));
    } else if (cardId === 'chrono_shield') {
      addShields(1);
    } else if (cardId === 'tycho_aegis_core') {
      addShields(2);
      run.mult = Number((run.mult + 1.2).toFixed(2));
    } else if (cardId === 'void_heart') {
      run.mult = Number((run.mult + 1.8).toFixed(2));
    } else if (cardId === 'omega_protocol') {
      run.mult = Number((run.mult + 2.0).toFixed(2));
    } else if (cardId === 'shadow_mantle') {
      run.lives += 4;
      run.emergencyCharges += 1;
    } else if (cardId === 'd100_infinity_breaker') {
      run.mult = Number((run.mult + 3.0).toFixed(2));
    } else if (cardId === 'd100_eclipse_engine') {
      run.mult = Number((run.mult * 1.6).toFixed(2));
    } else if (cardId === 'd100_eternal_bastion') {
      run.lives += 8;
      addShields(MAX_SHIELDS);
    }

    run.pendingDraft = null;
    if (bridge && bridge.revertFromD100) bridge.revertFromD100();
    run.pendingFace = null;
    run.pendingDraftMode = 'normal';
    run.status = 'active';
    prepareNextEncounter();
    saveRun();

    const modal = document.getElementById('rogueDraftModal');
    if (modal) modal.classList.remove('open');
    if (bridge) {
      if (bridge.playCardEquip) bridge.playCardEquip(card.rarity);
      else if (bridge.playStatic) bridge.playStatic();
      if (bridge.triggerGlitch) bridge.triggerGlitch('normal');
      if (bridge.showToast) bridge.showToast('EQUIPADO: ' + card.name);
      if (card.cat === 'VIDA') { if (bridge.playLifeUp) bridge.playLifeUp(); flashHudStat('.rogue-stat-life', 'stat-heal'); }
      if (card.cat === 'SAVE') { flashHudStat('.rogue-stat-shield', 'stat-shield-pop'); }
    }
    render();
  }

  function resetRun(silent) {
    if (run.score > 0 && run.round > 0 && run.runToken) {
      submitScoreIfRecord(run.score, run.round, run.totalCards, true);
    }
    const serverBest = run.bestScore || 0;
    const serverBestRound = run.bestRound || 0;
    run = freshRun(serverBest, serverBestRound);
    lastSubmittedScore = 0;
    displayedScore = 0;
    saveRun();
    ensureServerRunToken();
    const modal = document.getElementById('rogueDraftModal');
    if (modal) modal.classList.remove('open');
    subTab = 'run';
    render();
    if (!silent && bridge) {
      if (bridge.playStatic) bridge.playStatic();
      if (bridge.triggerGlitch) bridge.triggerGlitch('normal');
      if (bridge.showToast) bridge.showToast('NOVA RUN INICIADA // SETOR 1');
    }
  }

  let draftWaitTimer = null;
  function cancelPendingDraftTimer() {
    if (draftWaitTimer) {
      clearTimeout(draftWaitTimer);
      draftWaitTimer = null;
    }
  }
  function scheduleDraftAfterDiceSettle(minWaitMs, pauseAfterSettleMs) {
    cancelPendingDraftTimer();
    const startedAt = Date.now();
    const maxWaitMs = 6500;
    function poll() {
      if (run.status !== 'draft' || !run.pendingDraft) {
        draftWaitTimer = null;
        return;
      }
      const elapsed = Date.now() - startedAt;
      const settled = (bridge && bridge.areAllDiceSettled) ? bridge.areAllDiceSettled() : true;
      if ((elapsed >= minWaitMs && settled) || elapsed >= maxWaitMs) {
        draftWaitTimer = setTimeout(function () {
          draftWaitTimer = null;
          openDraftModal();
        }, pauseAfterSettleMs);
      } else {
        draftWaitTimer = setTimeout(poll, 80);
      }
    }
    draftWaitTimer = setTimeout(poll, Math.max(80, minWaitMs));
  }

  function openDraftModal() {
    cancelPendingDraftTimer();
    if (run.status !== 'draft' || !run.pendingDraft) return;
    const modal = document.getElementById('rogueDraftModal');
    if (!modal) return;
    const titleEl = document.getElementById('rogueDraftTitle');
    const subEl = document.getElementById('rogueDraftSub');
    const gridEl = document.getElementById('rogueDraftGrid');
    const rerollBtn = document.getElementById('rogueDraftRerollBtn');

    if (run.pendingDraftMode === 'd100_prismatic') {
      titleEl.textContent = '⚡ ESPÓLIO DO D100 PRISMÁTICO // CARTAS OVERPOWER';
      const ptsD100 = run.lastLog ? run.lastLog.pointsGained : 0;
      subEl.textContent = 'ESCOLHA 1 DE 3 CARTAS EXCLUSIVAS DO D100 · +' + ptsD100.toLocaleString('pt-BR') + ' PTS · ' + run.lives + ' VIDAS';
    } else if (run.pendingDraftMode === 'boss_relic') {
      titleEl.textContent = 'RELÍQUIA DE CHEFE // ESPÓLIO DA UESC';
      subEl.textContent = 'ESCOLHA 1 RELÍQUIA LENDÁRIA EXCLUSIVA DE CHEFE · ' + run.lives + ' VIDAS';
    } else if (run.pendingDraftMode === 'blood_capsule') {
      titleEl.textContent = 'CÁPSULA DE SANGUE // ALTA RARIDADE';
      subEl.textContent = 'ESCOLHA 1 CARTA ÉPICA, CAOS OU LENDÁRIA · ' + run.lives + ' VIDAS';
    } else if (run.pendingDraftMode === 'sector_bonus') {
      titleEl.textContent = 'SETOR CONCLUÍDO // RECOMPENSA RARA';
      subEl.textContent = 'DRAFT DE ALTA RARIDADE · ' + run.lives + ' VIDAS';
    } else {
      titleEl.textContent = 'ESCOLHA 1 DE 3 CARTAS // FACE ' + run.pendingFace;
      const pts = run.lastLog ? run.lastLog.pointsGained : 0;
      subEl.textContent = '+' + pts.toLocaleString('pt-BR') + ' PTS · TOTAL: ' + run.score.toLocaleString('pt-BR') + ' · ' + run.lives + (run.lives === 1 ? ' VIDA' : ' VIDAS');
    }

    const facesEl = document.getElementById('rogueDraftFaces');
    if (facesEl) {
      const rolled = (run.lastLog && Array.isArray(run.lastLog.diceList)) ? run.lastLog.diceList : [];
      if (rolled.length > 0) {
        facesEl.style.display = 'flex';
        facesEl.innerHTML = '<span class="rdf-label">DADOS:</span>' + rolled.map(function (d) {
          const kClass = d.kind === 'main' ? 'k-main' : d.kind === 'd12' ? 'k-d12' : d.kind === 'd6' ? 'k-d6' : d.kind === 'd100' ? 'k-d100' : 'k-d20';
          return '<span class="rdf-chip ' + kClass + '">' + d.label + ': ' + d.value + '</span>';
        }).join('');
      } else {
        facesEl.style.display = 'none';
        facesEl.innerHTML = '';
      }
    }

    if (rerollBtn) {
      rerollBtn.disabled = run.rerolls <= 0;
      rerollBtn.textContent = 'TROCAR CARTAS (' + run.rerolls + ')';
    }

    gridEl.innerHTML = run.pendingDraft.map(function (cid, idx) {
      const c = CARD_BY_ID[cid];
      const owned = countCard(cid);
      const isFaceMatch = idx === 0 && c.face === run.pendingFace && run.pendingDraftMode === 'normal';
      const rClass = c.rarity === 'PRISMÁTICA' ? 'r-prismatic' : c.rarity === 'LENDÁRIA' ? 'r-legend' : c.rarity === 'CAOS' ? 'r-chaos' : c.rarity === 'ÉPICA' ? 'r-epic' : c.rarity === 'RARA' ? 'r-rare' : 'r-common';
      const faceBadge = c.d100Only
        ? '⚡ EXCLUSIVA D100 · ' + c.cat
        : (isFaceMatch
          ? 'FACE #' + c.face + ' GARANTIDA'
          : (typeof c.face === 'number' ? 'FACE #' + c.face + ' · ' + c.cat : 'RELÍQUIA · ' + c.cat));
      return '<button type="button" class="rogue-draft-card ' + rClass + '" style="animation-delay:' + (idx * 70) + 'ms" data-pick-card="' + c.id + '">' +
        '<div class="rdc-top">' +
          '<span class="rdc-face-tag">' + faceBadge + '</span>' +
          '<span class="rdc-rarity">' + c.rarity + '</span>' +
        '</div>' +
        '<div class="rdc-main">' +
          '<div class="rdc-icon">' + (ICONS[c.icon] || ICONS.core) + '</div>' +
          '<div class="rdc-info">' +
            '<div class="rdc-name">' + c.name + (owned > 0 ? ' <span class="rdc-stack">×' + owned + ' → ×' + (owned + 1) + '</span>' : '') + '</div>' +
            '<div class="rdc-summary">' + c.summary + '</div>' +
            '<div class="rdc-desc">' + c.desc + '</div>' +
          '</div>' +
        '</div>' +
      '</button>';
    }).join('');

    gridEl.querySelectorAll('[data-pick-card]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyCardChoice(btn.getAttribute('data-pick-card'));
      });
    });

    modal.classList.add('open');
  }

  // ==================== TOP 10 LEADERBOARD ====================
  let leaderboardCache = [];
  let previewLeaderboard = [
    { nick: 'Runner_07', bestScore: 6840, bestRound: 21, bestCards: 20 },
    { nick: 'Valkyrie_99', bestScore: 4920, bestRound: 17, bestCards: 16 },
    { nick: 'TauCeti', bestScore: 3450, bestRound: 15, bestCards: 14 },
    { nick: 'MidaOps', bestScore: 2210, bestRound: 12, bestCards: 11 },
    { nick: 'Akame', bestScore: 1540, bestRound: 10, bestCards: 9 },
    { nick: 'NeonShell', bestScore: 980, bestRound: 8, bestCards: 7 },
    { nick: 'Cipher_20', bestScore: 620, bestRound: 7, bestCards: 6 },
    { nick: 'Kestrel_X', bestScore: 390, bestRound: 5, bestCards: 4 },
    { nick: 'VoltZero', bestScore: 215, bestRound: 4, bestCards: 3 },
    { nick: 'GlitchRunner', bestScore: 112, bestRound: 3, bestCards: 2 }
  ];

  function getSortedPreviewLb() {
    return previewLeaderboard.slice().sort(function (a, b) {
      return (b.bestScore - a.bestScore) || (b.bestRound - a.bestRound);
    }).slice(0, 10).map(function (item, idx) {
      return Object.assign({ rank: idx + 1 }, item);
    });
  }

  let lastSubmittedScore = 0;
  let lbPollTimer = null;
  let lbLastError = '';
  let lbLastSyncTime = '';
  let lastRunSyncText = '';
  let lastRunSyncErr = false;

  function fmtNowClock() {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0');
  }

  function formatApiFailMsg(res) {
    if (!res) return 'Sem resposta do servidor.';
    if (res.status === 404) return 'worker.js desatualizado no servidor (404) — atualize o worker.js na raiz do GitHub!';
    if (res.status === 401) return 'Sessão expirada — entre novamente na sua CONTA.';
    return (res.data && res.data.error) ? res.data.error : ('Erro HTTP ' + (res.status || 0));
  }

  function getLocalResetEpoch() {
    try { return Number(localStorage.getItem(ROGUE_EPOCH_KEY) || 0) || 0; } catch (e) { return 0; }
  }

  function purgeAllLocalRogueSaves() {
    try {
      const toRemove = ['d20_roguelike_v1', 'd20_roguelike_v2', 'd20_roguelike_v3', 'd20_roguelike_run_v4', 'd20_rogue_reset_epoch_v1'];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf(ROGUE_SAVE_PREFIX) === 0) toRemove.push(k);
      }
      toRemove.forEach(function (k) { try { localStorage.removeItem(k); } catch (e2) {} });
    } catch (e) {}
  }

  function applyGlobalRankHardReset(newEpoch, silent, newSeason) {
    const ep = Number(newEpoch) || Date.now();
    if (newSeason) currentSeasonId = Number(newSeason);
    purgeAllLocalRogueSaves();
    try { localStorage.setItem(ROGUE_EPOCH_KEY, String(ep)); } catch (e) {}
    lastSubmittedScore = 0;
    leaderboardCache = [];
    previewLeaderboard = [];
    run = freshRun(0, 0);
    displayedScore = 0;
    saveRun();
    const modal = document.getElementById('rogueDraftModal');
    if (modal) modal.classList.remove('open');
    render();
    renderLeaderboard();
    ensureServerRunToken();
    if (!silent && bridge && bridge.showToast) {
      bridge.showToast('TEMPORADA #' + currentSeasonId + ' INICIADA — RANK GLOBAL ZERADO!');
    }
  }

  function onAuthChange(nick) {
    if (typeof renderProfileUI === 'function') renderProfileUI(true);
    const nextOwner = nick ? String(nick).trim().toLowerCase() : 'guest';
    if (nextOwner !== activeOwnerKey) {
      activeOwnerKey = nextOwner;
      lastSubmittedScore = 0;
      run = loadRun(activeOwnerKey);
      // Force fresh server-verified record & new runToken for this account (zero cross-account score leak!)
      if (activeOwnerKey !== 'guest') {
        run.bestScore = 0;
        run.bestRound = 0;
        if (!run.runToken || run.round === 0) {
          run = freshRun(0, 0);
        }
      }
      displayedScore = run.score || 0;
      saveRun();
      render();
      ensureServerRunToken();
      loadLeaderboard();
    }
  }

  async function loadLeaderboard() {
    if (!bridge || !bridge.apiRequest || bridge.isPreview()) {
      leaderboardCache = getSortedPreviewLb();
      lbLastError = '';
      renderLeaderboard();
      return;
    }
    const res = await bridge.apiRequest('/api/roguelike/leaderboard?t=' + Date.now(), 'GET');
    if (res && res.ok && res.data && res.data.ok) {
      lbLastError = '';
      lbLastSyncTime = fmtNowClock();
      if (res.data.seasonId) currentSeasonId = Number(res.data.seasonId);
      const serverEpoch = Number(res.data.resetEpoch || 0);
      if (serverEpoch > 0 && serverEpoch > getLocalResetEpoch()) {
        applyGlobalRankHardReset(serverEpoch, false, res.data.seasonId);
      }
      leaderboardCache = res.data.leaderboard || [];
      const me = res.data.me;
      // Server D1 is the SOLE source of truth for bestScore (never auto-uploads localStorage!)
      if (me) {
        if (run.bestScore !== me.bestScore || run.bestRound !== (me.bestRound || 0)) {
          run.bestScore = Number(me.bestScore || 0);
          run.bestRound = Number(me.bestRound || 0);
          saveRun();
          render();
        }
      }
      renderLeaderboard();
    } else {
      lbLastError = formatApiFailMsg(res);
      renderLeaderboard();
    }
  }

  function recordPlayHistory(diceList, totalMult, pointsGained, events, statusTag) {
    if (!Array.isArray(run.recentHistory)) run.recentHistory = [];
    const secNum = Math.max(1, Math.floor(Math.max(0, (run.round || 1) - 1) / 6) + 1);
    const diceStr = (Array.isArray(diceList) ? diceList : []).slice(0, 18).map(function (d) {
      return (d.label || 'D20') + ':' + d.value;
    }).join(', ');
    const evList = (Array.isArray(events) ? events : []).slice(0, 2).map(function (e) {
      return String(e.text || '').slice(0, 70);
    });
    run.recentHistory.push({
      r: Number(run.round || 0),
      s: secNum,
      d: diceStr,
      pts: Number(pointsGained || 0),
      m: Number((Number(totalMult || run.mult || 1)).toFixed(2)),
      st: String(statusTag || run.status || 'ok'),
      ev: evList,
      t: Date.now()
    });
    if (run.recentHistory.length > 25) {
      run.recentHistory = run.recentHistory.slice(-25);
    }
  }

  function buildRunSnapshot() {
    const secNum = Math.max(1, Math.floor(Math.max(0, (run.round || 1) - 1) / 12) + 1);
    const cardsClean = {};
    Object.keys(run.cards || {}).forEach(function (cid) {
      const qty = Math.floor(Number(run.cards[cid] || 0));
      if (qty > 0) cardsClean[cid] = qty;
    });
    return {
      sector: secNum,
      mult: Number((Number(run.mult || 1)).toFixed(2)),
      lives: Number(run.lives || 0),
      shields: Number(run.shields || 0),
      status: String(run.status || 'active'),
      bossesDefeated: Number(run.bossesDefeated || 0),
      compilersDefeated: Number(run.compilersDefeated || 0),
      superBossesDefeated: Number(run.superBossesDefeated || 0),
      durandalDefeated: !!run.durandalDefeated,
      realDurandalKillsRun: Number(run.realDurandalKillsRun || 0),
      echoDurandalKillsRun: Number(run.echoDurandalKillsRun || 0),
      tychoKillsRun: Number(run.tychoKillsRun || 0),
      voidEntityKillsRun: Number(run.voidEntityKillsRun || 0),
      infinitySupremeKillsRun: Number(run.infinitySupremeKillsRun || 0),
      usedShopShield: !!run.usedShopShield,
      maxSingleRoll: Number(run.maxSingleRoll || 0),
      cards: cardsClean,
      recentHistory: Array.isArray(run.recentHistory) ? run.recentHistory.slice(-20) : []
    };
  }

  async function submitScoreIfRecord(score, round, totalCards, isRunEnd, forceSubmit) {
    const sc = Math.floor(Number(score) || 0);
    const rd = Math.max(1, Math.floor(Number(round) || 1));
    const cd = Math.max(0, Math.floor(Number(totalCards) || 0));
    if (sc <= 0) {
      if (isRunEnd) {
        lastRunSyncText = 'RUN ENCERRADA COM 0 PTS (NÃO ENTRA NO TOP 10)';
        lastRunSyncErr = false;
        renderGameOverSync();
      }
      return;
    }
    if (!isRunEnd && !forceSubmit && sc <= lastSubmittedScore) return;

    if (!bridge || !bridge.apiRequest || bridge.isPreview()) {
      lastSubmittedScore = Math.max(lastSubmittedScore, sc);
      const myNick = (bridge && bridge.getNick && bridge.getNick()) || 'Akame';
      let found = previewLeaderboard.find(function (u) { return u.nick.toLowerCase() === myNick.toLowerCase(); });
      let isNew = false;
      if (!found) {
        found = { nick: myNick, bestScore: sc, bestRound: rd, bestCards: cd };
        previewLeaderboard.push(found);
        isNew = true;
      } else if (sc > found.bestScore || (sc === found.bestScore && rd > found.bestRound)) {
        found.bestScore = sc;
        found.bestRound = rd;
        found.bestCards = cd;
        isNew = true;
      }
      leaderboardCache = getSortedPreviewLb();
      if (isRunEnd) {
        lastRunSyncText = isNew ? '✓ RECORDE SALVO NO TOP 10 (PREVIEW)' : '✓ RUN REGISTRADA · RECORDE ATUAL: ' + found.bestScore.toLocaleString('pt-BR') + ' PTS';
        lastRunSyncErr = false;
        renderGameOverSync();
      }
      renderLeaderboard();
      return;
    }

    if (!bridge.getNick || !bridge.getNick()) {
      if (isRunEnd) {
        lastRunSyncText = '⚠ ENTRE NA SUA CONTA PARA SALVAR NO TOP 10 GLOBAL';
        lastRunSyncErr = true;
        renderGameOverSync();
        if (bridge.showToast) bridge.showToast('ENTRE NA CONTA PARA SALVAR NO TOP 10');
      }
      return;
    }

    if (isRunEnd) {
      lastRunSyncText = 'SINCRONIZANDO COM TOP 10 GLOBAL...';
      lastRunSyncErr = false;
      renderGameOverSync();
    }

    const token = await ensureServerRunToken();
    if (!token) {
      if (isRunEnd) {
        lastRunSyncText = '⚠ NÃO FOI POSSÍVEL VALIDAR A SESSÃO DA RUN NO SERVIDOR';
        lastRunSyncErr = true;
        renderGameOverSync();
      }
      return;
    }
    const res = await bridge.apiRequest('/api/roguelike/sync-run', 'POST', {
      runToken: token,
      score: sc,
      round: rd,
      cards: cd,
      finished: !!isRunEnd,
      snapshot: buildRunSnapshot()
    });
    if (res && res.data && res.data.resetRequired && res.data.resetEpoch) {
      applyGlobalRankHardReset(res.data.resetEpoch, false, res.data.seasonId);
      return;
    }
    if (isRunEnd && res && res.ok) {
      run.runToken = null;
      saveRun();
    }
    if (res && res.ok && res.data && res.data.ok) {
      lbLastError = '';
      lbLastSyncTime = fmtNowClock();
      lastSubmittedScore = Math.max(lastSubmittedScore, sc);
      if (res.data.economy) {
        economyState = Object.assign(economyState, res.data.economy);
        saveEconomyLocal();
        renderShopUI();
        renderProfileUI(false);
      }
      if (res.data.voidWorldFirstClaimed) {
        if (bridge && bridge.showToast) bridge.showToast('🌑 WORLD FIRST! VOCÊ CONQUISTOU O TÍTULO ÚNICO PRIMOGÊNITO DO VOID!');
        if (bridge && bridge.refreshWorldFirstBanner) bridge.refreshWorldFirstBanner();
      } else if (res.data.worldFirstClaimed || (res.data.rewards && res.data.rewards.claimedWorldFirst)) {
        if (bridge && bridge.showToast) bridge.showToast('👑 WORLD FIRST! VOCÊ CONQUISTOU O TÍTULO ÚNICO //:DEICIDA!');
        if (bridge && bridge.refreshWorldFirstBanner) bridge.refreshWorldFirstBanner();
      } else if (res.data.rewards && res.data.rewards.credits > 0 && bridge && bridge.showToast) {
        bridge.showToast('+' + res.data.rewards.credits + ' ₵ CRÉDITOS' + (res.data.rewards.fragments > 0 ? (' · +' + res.data.rewards.fragments + ' ◈ FRAGMENTOS!') : '!'));
      }
      if (Array.isArray(res.data.leaderboard)) {
        leaderboardCache = res.data.leaderboard;
        renderLeaderboard();
      } else {
        loadLeaderboard();
      }
      if (isRunEnd) {
        if (res.data.isNewRecord) {
          lastRunSyncText = '✓ NOVO RECORDE SALVO NO TOP 10 GLOBAL! (' + sc.toLocaleString('pt-BR') + ' PTS)';
          if (bridge.showToast) bridge.showToast('NOVO RECORDE SALVO NO TOP 10!');
        } else {
          const bestD1 = Number(res.data.bestScore || sc);
          lastRunSyncText = '✓ RUN REGISTRADA · SEU RECORDE NO TOP 10 É ' + bestD1.toLocaleString('pt-BR') + ' PTS';
        }
        lastRunSyncErr = false;
        renderGameOverSync();
      }
    } else {
      const errMsg = formatApiFailMsg(res);
      lbLastError = errMsg;
      if (isRunEnd) {
        lastRunSyncText = '⚠ FALHA AO SALVAR NO TOP 10: ' + errMsg;
        lastRunSyncErr = true;
        renderGameOverSync();
        if (bridge.showToast) bridge.showToast('ERRO NO TOP 10: ' + errMsg);
      }
      renderLeaderboard();
    }
  }

  function renderGameOverSync() {
    const el = document.getElementById('rogueGoSync');
    const retryBtn = document.getElementById('rogueRetrySyncBtn');
    if (el) {
      el.textContent = lastRunSyncText || '';
      el.classList.toggle('err', !!lastRunSyncErr);
    }
    if (retryBtn) {
      retryBtn.style.display = lastRunSyncErr ? 'inline-flex' : 'none';
    }
  }

  function startLeaderboardAutoRefresh() {
    if (lbPollTimer) clearInterval(lbPollTimer);
    lbPollTimer = setInterval(function () {
      if (document.visibilityState === 'visible') {
        loadLeaderboard();
      }
    }, 15000);
  }

  // ==================== v4.0.0 ECONOMY, SHOP & CRYORUNNER TITLE ====================
  const SHOP_ITEMS_UI = [
    { id: 'skin_durandal',     cat: 'SKIN 3D',     name: 'D20 DURANDAL',        desc: 'Preto halftone + halo 7-segmentos verde-ácido.',      credits: 4400, fragments: 4, maxOwn: 1, skinKey: 'durandal' },
    { id: 'skin_cryo',         cat: 'SKIN 3D',     name: 'D20 CRYO ARCHIVE',    desc: 'Prisma congelado translúcido ciano do Setor 30.',     credits: 5600, fragments: 6, maxOwn: 1, skinKey: 'cryo_archive' },
    { id: 'skin_neon_abyss',   cat: 'SKIN 3D',     name: 'D20 NEON ABISMO',     desc: 'Dado D20 roxo profundo com arestas lima neon.',       credits: 4800, fragments: 2, maxOwn: 1, skinKey: 'neon_abyss' },
    { id: 'skin_gold_deicida', cat: 'SKIN 3D',     name: 'D20 OURO DEICIDA',    desc: 'Edição dourada e carmesim com brilho de prestígio.',  credits: 9000, fragments: 7, maxOwn: 1, skinKey: 'gold_deicida' },
    { id: 'upg_reroll',        cat: 'UPGRADE',     name: 'NÚCLEO DE PARTIDA',   desc: 'Comece toda run com +1 Reroll extra (máx. 2).',       credits: 2400, fragments: 0, maxOwn: 2 },
    { id: 'upg_shield',        cat: 'UPGRADE',     name: 'BOLSO TÁTICO',        desc: 'Comece toda run com +1 Escudo Anti-Wipe.',            credits: 3600, fragments: 2, maxOwn: 1 },
    { id: 'upg_blood_disc',    cat: 'UPGRADE',     name: 'DESCONTO SANGUE',     desc: '-1 Vida na 1ª compra do Terminal de Sangue.',         credits: 4000, fragments: 2, maxOwn: 1 },
    { id: 'upg_extra_lives',   cat: 'UPGRADE',     name: 'NÚCLEO DE VIDAS',     desc: 'Comece toda run com +2 Vidas extras (máx. 3×).',      credits: 3600, fragments: 1, maxOwn: 3 },
    { id: 'upg_credit_boost',  cat: 'UPGRADE',     name: 'OVERCLOCK CRÉDITOS',  desc: '+20% de Créditos (₵) ganhos por run (máx. 3×).',      credits: 4400, fragments: 1, maxOwn: 3 },
    { id: 'upg_parry_slot',    cat: 'UPGRADE',     name: 'SLOT DE PARRY',       desc: 'Comece chefes com +1 carga de Parry extra.',          credits: 5200, fragments: 3, maxOwn: 1 },
    { id: 'upg_relic_bag',     cat: 'UPGRADE',     name: 'BOLSA DE RELÍQUIAS',  desc: '+15% chance de cartas Raras/Épicas no draft.',        credits: 6800, fragments: 4, maxOwn: 1 },
    { id: 'cons_anti_wipe',    cat: 'CONSUMÍVEL',  name: 'SELO ANTI-WIPE',      desc: 'Anula automaticamente o 1º wipe da próxima run.',     credits: 1300, fragments: 0, maxOwn: 3 },
    { id: 'cons_d100_half',    cat: 'CONSUMÍVEL',  name: 'CÁPSULA D100 50%',    desc: 'Inicia a próxima run com D100 já em 50% carga.',      credits: 2000, fragments: 1, maxOwn: 3 },
    { id: 'cons_revive_cart',  cat: 'CONSUMÍVEL',  name: 'CARTUCHO REVIVE',     desc: 'Garante +1 Último Suspiro na próxima run.',           credits: 2000, fragments: 0, maxOwn: 3 },
    { id: 'cons_containment',  cat: 'CONSUMÍVEL',  name: 'CHAVE PORTÁTIL',      desc: 'Começa a próxima run com Chave de Contenção.',        credits: 2900, fragments: 2, maxOwn: 2 },
    { id: 'cons_d100_ready',   cat: 'CONSUMÍVEL',  name: 'RECARGA D100 FULL',   desc: 'Começa a próxima run com 1 D100 já carregado.',       credits: 2200, fragments: 1, maxOwn: 3 }
  ];

  const PROFILE_SPECIAL_SKINS = [
    { skinKey: 'title_deicida',  name: 'D20 //:DEICIDA',     source: 'TÍTULO //:DEICIDA',             desc: 'Obsidiana carmesim com gravação dourada exclusiva de título.', reqTitles: ['//:DEICIDA'] },
    { skinKey: 'title_cryo',     name: 'D20 CRYO RUNNER',    source: 'TÍTULO CRYO RUNNER',            desc: 'Prisma criogênico ciano com arestas verde-ácido.',             reqTitles: ['CryoRunner'] },
    { skinKey: 'title_void',     name: 'D20 ARAUTO DO VOID', source: 'TÍTULO ARAUTO / PRIMOGÊNITO',   desc: 'Vazio púrpura abissal com contorno carmesim neon.',            reqTitles: ['ArautoVoid', 'PrimogenitoVoid'] },
    { skinKey: 'title_infinito', name: 'D20 INFINITO +1',    source: 'TÍTULO INFINITO +1',            desc: 'Prisma cósmico dourado-violeta dos 100 chefes supremos.',       reqTitles: ['InfinitoMaisUm'] },
    { skinKey: 'durandal',       name: 'D20 DURANDAL',       source: 'LOJA DE CRÉDITOS',              desc: 'Preto halftone + halo 7-segmentos verde-ácido.',               shopItemId: 'skin_durandal' },
    { skinKey: 'cryo_archive',   name: 'D20 CRYO ARCHIVE',   source: 'LOJA DE CRÉDITOS',              desc: 'Prisma congelado translúcido ciano do Setor 30.',              shopItemId: 'skin_cryo' },
    { skinKey: 'neon_abyss',     name: 'D20 NEON ABISMO',    source: 'LOJA DE CRÉDITOS',              desc: 'Roxo profundo com arestas lima neon.',                         shopItemId: 'skin_neon_abyss' },
    { skinKey: 'gold_deicida',   name: 'D20 OURO DEICIDA',   source: 'LOJA DE CRÉDITOS',              desc: 'Edição dourada e carmesim com brilho de prestígio.',           shopItemId: 'skin_gold_deicida' }
  ];

  let economyState = { credits: 0, fragments: 0, owned: {}, unlockedTitles: [], equippedTitle: '', equippedSkin: '', durandalKills: 0, echoDurandalKills: 0, tychoKills: 0, voidEntityKills: 0, maxRunScore: 0, maxRunRound: 0 };

  function loadEconomyLocal() {
    try {
      const raw = localStorage.getItem('d20_economy_v4_' + (activeOwnerKey || 'guest'));
      if (raw) economyState = Object.assign(economyState, JSON.parse(raw));
    } catch (e) {}
  }

  function saveEconomyLocal() {
    try {
      localStorage.setItem('d20_economy_v4_' + (activeOwnerKey || 'guest'), JSON.stringify(economyState));
    } catch (e) {}
  }

  function unlockCryoRunnerTitleLocally() {
    if (!Array.isArray(economyState.unlockedTitles)) economyState.unlockedTitles = [];
    if (economyState.unlockedTitles.indexOf('CryoRunner') === -1) {
      economyState.unlockedTitles.push('CryoRunner');
    }
    economyState.durandalKills = (economyState.durandalKills || 0) + 1;
    if ((economyState.infinitySupremeKills || 0) >= 100 && economyState.unlockedTitles.indexOf('InfinitoMaisUm') === -1) {
      economyState.unlockedTitles.push('InfinitoMaisUm');
    }
    saveEconomyLocal();
    renderShopUI();
  }

  async function syncEconomyFromServer() {
    loadEconomyLocal();
    if (!bridge || !bridge.apiRequest || (bridge.isPreview && bridge.isPreview()) || !(bridge.getNick && bridge.getNick())) {
      renderShopUI();
      return;
    }
    const res = await bridge.apiRequest('/api/roguelike/economy', 'GET');
    if (res && res.ok && res.data && res.data.economy) {
      economyState = Object.assign(economyState, res.data.economy);
      saveEconomyLocal();
      if (economyState.equippedSkin && bridge.setShopSkin) bridge.setShopSkin(economyState.equippedSkin);
    }
    renderShopUI();
  }

  async function buyShopItem(itemId) {
    const item = SHOP_ITEMS_UI.find(function (x) { return x.id === itemId; });
    if (!item) return;
    if (!bridge || !bridge.apiRequest || (bridge.isPreview && bridge.isPreview()) || !(bridge.getNick && bridge.getNick())) {
      const cur = Number((economyState.owned && economyState.owned[itemId]) || 0);
      if (cur >= item.maxOwn) { if (bridge && bridge.showToast) bridge.showToast('LIMITE MÁXIMO ATINGIDO'); return; }
      if (economyState.credits < item.credits || economyState.fragments < item.fragments) {
        if (bridge && bridge.showToast) bridge.showToast('MOEDAS INSUFICIENTES');
        return;
      }
      economyState.credits -= item.credits;
      economyState.fragments -= item.fragments;
      economyState.owned[itemId] = cur + 1;
      if (item.skinKey) {
        economyState.equippedSkin = item.skinKey;
        if (bridge && bridge.setShopSkin) bridge.setShopSkin(item.skinKey);
      }
      saveEconomyLocal();
      renderShopUI();
      if (bridge && bridge.showToast) bridge.showToast('✓ COMPRADO: ' + item.name);
      return;
    }
    const res = await bridge.apiRequest('/api/roguelike/shop/buy', 'POST', { itemId: itemId });
    if (res && res.ok && res.data && res.data.economy) {
      economyState = Object.assign(economyState, res.data.economy);
      saveEconomyLocal();
      if (item.skinKey && bridge.setShopSkin) bridge.setShopSkin(item.skinKey);
      renderShopUI();
      if (bridge.showToast) bridge.showToast('✓ COMPRADO: ' + item.name);
    } else if (bridge.showToast) {
      bridge.showToast((res && res.data && res.data.error) || 'ERRO NA COMPRA');
    }
  }


  const ALL_TITLES_CATALOG = [
    {
      id: '//:DEICIDA',
      label: '//:DEICIDA',
      badgeHtml: '<span class="title-deicida">//:DEICIDA</span>',
      rarity: 'WORLD FIRST · ÚNICO NO SERVIDOR (1 JOGADOR)',
      desc: 'Conquistado exclusivamente pelo primeiro Runner do mundo a derrotar Durandal no Setor 30 (Cryo Archive).',
      isWorldFirst: true
    },
    {
      id: 'CryoRunner',
      label: 'CRYO RUNNER',
      badgeHtml: '<span class="cryo-title-badge">CRYO RUNNER</span>',
      rarity: 'CHEFE FINAL · SETOR 30',
      desc: 'Conquistado ao derrotar o Durandal verdadeiro (Setor 30 / Rodada 180). Eco de Durandal não conta.',
      progress: function (ec) { return 'Durandals derrotados: ' + (ec.durandalKills || 0) + ' / 1'; }
    },
    {
      id: 'ExterminadorIA',
      label: 'EXTERMINADOR DE IA',
      badgeHtml: '<span class="title-badge-ext">EXTERMINADOR DE IA</span>',
      rarity: 'ÉPICO · CAÇADOR DE DURANDAL',
      desc: 'Derrote o Durandal verdadeiro 5 vezes (acumulado entre runs). Eco de Durandal NÃO conta!',
      progress: function (ec) { return 'Durandals verdadeiros: ' + Math.min(5, ec.durandalKills || 0) + ' / 5'; }
    },
    {
      id: 'ArquitetoCaos',
      label: 'ARQUITETO DO CAOS',
      badgeHtml: '<span class="title-badge-chaos">ARQUITETO DO CAOS</span>',
      rarity: 'MÍTICO · PONTUAÇÃO EXTREMA',
      desc: 'Atinja 100.000.000.000+ (100B) pontos em uma única run do Modo Roguelike.',
      progress: function (ec) { return 'Recorde: ' + Number(ec.maxRunScore || 0).toLocaleString('pt-BR') + ' / 100.000.000.000'; }
    },
    {
      id: 'AlemAbismo',
      label: 'ALÉM DO ABISMO',
      badgeHtml: '<span class="title-badge-abyss">ALÉM DO ABISMO</span>',
      rarity: 'MÍTICO · SOBREVIVÊNCIA INFINITA',
      desc: 'Chegue à Rodada 300 enfrentando Ecos de Durandal recorrentes no modo infinito.',
      progress: function (ec) { return 'Melhor rodada: ' + (ec.maxRunRound || 0) + ' / 300'; }
    },
    {
      id: 'SangueFrio',
      label: 'SANGUE FRIO',
      badgeHtml: '<span class="title-badge-cold">SANGUE FRIO</span>',
      rarity: 'ÉPICO · DESAFIO TÁTICO',
      desc: 'Chegue ao Setor 25 (Rodada 150) sem comprar escudo na loja.',
      progress: function (ec) { return (ec.unlockedTitles || []).indexOf('SangueFrio') !== -1 ? 'Concluído!' : 'Melhor rodada: ' + (ec.maxRunRound || 0) + ' / 150'; }
    },
    {
      id: 'ArautoVoid',
      label: 'ARAUTO DO VOID',
      badgeHtml: '<span class="title-badge-void">ARAUTO DO VOID</span>',
      rarity: 'MÍTICO · ENTIDADE DO VOID (ROD. 360+)',
      desc: 'Derrote W\'rkncacnter, a Entidade Sombria que habita a infinidade do VOID.',
      progress: function (ec) { return 'Entidades do VOID derrotadas: ' + (ec.voidEntityKills || 0) + ' / 1'; }
    },
    {
      id: 'PrimogenitoVoid',
      label: 'PRIMOGÊNITO DO VOID',
      badgeHtml: '<span class="title-badge-primogenito">PRIMOGÊNITO DO VOID</span>',
      rarity: 'WORLD FIRST · ÚNICO NO SERVIDOR (1 JOGADOR)',
      desc: "Conquistado exclusivamente pelo primeiro Runner do servidor a derrotar W'rkncacnter no VOID.",
      progress: function (ec) { return (ec.unlockedTitles || []).indexOf('PrimogenitoVoid') !== -1 ? 'Conquistado! (World First)' : 'Vaga única no servidor!'; }
    },
    {
      id: 'InfinitoMaisUm',
      label: 'INFINITO +1',
      badgeHtml: '<span class="title-badge-infinito">INFINITO +1</span>',
      rarity: 'LENDA DO INFINITO · 100 CHEFES NO MODO INFINITO',
      desc: "Entre no Modo Infinito (pós-W'rkncacnter) e derrote 100 chefes supremos (Durandal, Tycho ou W'rkncacnter) lá dentro.",
      progress: function (ec) {
        const tot = Number(ec.infinitySupremeKills || 0);
        return 'Chefes supremos no Infinito: ' + Math.min(100, tot) + ' / 100';
      }
    }
  ];

  async function equipTitle(titleId) {
    const unlocked = Array.isArray(economyState.unlockedTitles) ? economyState.unlockedTitles : [];
    const nextTitle = (titleId && economyState.equippedTitle === titleId) ? '' : (titleId || '');
    if (nextTitle && unlocked.indexOf(nextTitle) === -1) {
      if (bridge && bridge.showToast) bridge.showToast('Título bloqueado! Complete o requisito no Setor 30.');
      return;
    }
    const prev = economyState.equippedTitle || '';
    economyState.equippedTitle = nextTitle;
    saveEconomyLocal();
    renderProfileUI(false);
    renderShopUI();
    if (bridge && bridge.apiRequest && bridge.getNick && bridge.getNick()) {
      try {
        const res = await bridge.apiRequest('/api/roguelike/shop/equip', 'POST', { title: nextTitle });
        if (res && res.ok && res.data && res.data.economy) {
          economyState = Object.assign(economyState, res.data.economy);
          saveEconomyLocal();
          renderProfileUI(false);
          renderShopUI();
          loadLeaderboard();
          if (bridge.showToast) {
            bridge.showToast(nextTitle ? ('🏆 Título ' + nextTitle + ' equipado!') : 'Título desequipado.');
          }
          return;
        }
      } catch (e) {
        economyState.equippedTitle = prev;
        saveEconomyLocal();
        renderProfileUI(false);
        if (bridge.showToast) bridge.showToast('Não foi possível salvar o título agora.');
        return;
      }
    }
    if (bridge && bridge.showToast) {
      bridge.showToast(nextTitle ? ('🏆 Título ' + nextTitle + ' equipado!') : 'Título desequipado.');
    }
  }

  function renderProfileUI(fetchFresh) {
    if (fetchFresh && typeof syncEconomyFromServer === 'function') {
      syncEconomyFromServer().then(function () { renderProfileUI(false); }).catch(function () {});
    }
    const nickEl = document.getElementById('profileNickVal');
    const badgeWrap = document.getElementById('profileEquippedBadgeWrap');
    const subEl = document.getElementById('profileStatusSub');
    const unequipBtn = document.getElementById('profileUnequipBtn');
    const loginBtn = document.getElementById('profileLoginBtn');
    const countEl = document.getElementById('profileTitlesCount');
    const grid = document.getElementById('profileTitlesGrid');
    if (!grid) return;

    const nick = (bridge && bridge.getNick && bridge.getNick()) || '';
    const logged = !!nick;
    const unlocked = Array.isArray(economyState.unlockedTitles) ? economyState.unlockedTitles : [];
    const equipped = economyState.equippedTitle || '';
    const eqMeta = ALL_TITLES_CATALOG.find(function (t) { return t.id === equipped; });

    if (nickEl) nickEl.textContent = logged && nick ? ('@' + nick) : 'Visitante';
    if (badgeWrap) badgeWrap.innerHTML = eqMeta ? eqMeta.badgeHtml : '';
    if (subEl) {
      if (!logged) {
        subEl.textContent = 'Faça login para sincronizar suas conquistas e exibir seu título no Top 10.';
      } else if (eqMeta) {
        subEl.textContent = 'Título: ' + eqMeta.label + ' · Durandals derrotados: ' + Number(economyState.durandalKills || 0) + ' (Ecos: ' + Number(economyState.echoDurandalKills || 0) + ')';
      } else {
        subEl.textContent = 'Durandals derrotados: ' + Number(economyState.durandalKills || 0) + ' · Ecos: ' + Number(economyState.echoDurandalKills || 0) + ' · Escolha um título abaixo.';
      }
    }
    if (unequipBtn) {
      unequipBtn.style.display = equipped ? 'inline-flex' : 'none';
      unequipBtn.onclick = function () { equipTitle(''); };
    }
    if (loginBtn) {
      loginBtn.style.display = logged ? 'none' : 'inline-flex';
    }

    const unlockedCount = ALL_TITLES_CATALOG.filter(function (t) { return unlocked.indexOf(t.id) !== -1; }).length;
    if (countEl) countEl.textContent = unlockedCount + ' / ' + ALL_TITLES_CATALOG.length + ' DESBLOQUEADOS';

    const wf = window.__D20WorldFirstData || null;
    grid.innerHTML = ALL_TITLES_CATALOG.map(function (t) {
      const has = unlocked.indexOf(t.id) !== -1;
      const isEq = has && equipped === t.id;
      const isVoidWfCard = (t.id === 'PrimogenitoVoid');
      const cls = 'profile-title-card' + (has ? ' is-unlocked' : ' is-locked') + (isEq ? ' is-equipped' : '') + ((t.isWorldFirst || isVoidWfCard) ? ' is-worldfirst' : '');
      let statusTxt = isEq ? '★ EQUIPADO' : (has ? '✓ DESBLOQUEADO' : '🔒 BLOQUEADO');
      let wfNote = '';
      if (t.isWorldFirst) {
        if (wf && wf.claimed && wf.winner && wf.winner.nick) {
          const safeW = String(wf.winner.nick).replace(/[<>&"]/g, '');
          wfNote = '<div class="ptc-wf-holder">👑 Conquistado permanentemente por <b>@' + safeW + '</b></div>';
          if (!has) statusTxt = '🔒 CONQUISTADO POR @' + safeW;
        } else {
          wfNote = '<div class="ptc-wf-holder">⚡ Vaga única aberta — o 1º jogador a derrotar Durandal leva este título!</div>';
        }
      } else if (isVoidWfCard) {
        const vwf = wf && wf.voidWorldFirst;
        if (vwf && vwf.claimed && vwf.winner && vwf.winner.nick) {
          const safeVW = String(vwf.winner.nick).replace(/[<>&"]/g, '');
          wfNote = '<div class="ptc-wf-holder">🌑 Conquistado permanentemente por <b>@' + safeVW + '</b></div>';
          if (!has) statusTxt = '🔒 CONQUISTADO POR @' + safeVW;
        } else {
          wfNote = '<div class="ptc-wf-holder">👁 Vaga única aberta — o 1º jogador a derrotar o W\'rkncacnter (Fase 3) leva este título!</div>';
        }
      }
      const btnHtml = has
        ? '<button type="button" class="btn ' + (isEq ? 'btn-secondary' : 'btn-primary') + ' ptc-btn" data-equip-title="' + t.id + '">' + (isEq ? 'DESEQUIPAR TÍTULO' : 'EQUIPAR ' + t.label) + '</button>'
        : '<button type="button" class="btn btn-secondary ptc-btn" disabled>🔒 BLOQUEADO</button>';

      return '<div class="' + cls + '">' +
        '<div class="ptc-top">' + t.badgeHtml + '<span class="ptc-status">' + statusTxt + '</span></div>' +
        '<div class="ptc-rarity">' + t.rarity + '</div>' +
        '<p class="ptc-desc">' + t.desc + '</p>' + (t.progress ? ('<div class="ptc-prog">' + t.progress(economyState) + '</div>') : '') +
        wfNote +
        btnHtml +
      '</div>';
    }).join('');

    grid.querySelectorAll('[data-equip-title]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        equipTitle(btn.getAttribute('data-equip-title'));
      });
    });

    const spGrid = document.getElementById('profileSpecialSkinsGrid');
    const spCount = document.getElementById('profileSpecialSkinsCount');
    if (spGrid) {
      const curSkin = (bridge && bridge.getActiveSkin && bridge.getActiveSkin()) || economyState.equippedSkin || 'default';
      let spUnlockedTotal = 0;
      spGrid.innerHTML = PROFILE_SPECIAL_SKINS.map(function (sk) {
        const isUnlocked = sk.reqTitles
          ? sk.reqTitles.some(function (tid) { return unlocked.indexOf(tid) !== -1; })
          : Boolean(economyState.owned && Number(economyState.owned[sk.shopItemId] || 0) > 0);
        if (isUnlocked) spUnlockedTotal++;
        const isEq = isUnlocked && curSkin === sk.skinKey;
        const btnHtml = isUnlocked
          ? '<button type="button" class="skin-btn' + (isEq ? ' primary' : '') + '" data-profile-equip-skin="' + sk.skinKey + '">' + (isEq ? 'EQUIPADA' : 'EQUIPAR') + '</button>'
          : '<button type="button" class="skin-btn" disabled>🔒 ' + (sk.shopItemId ? 'LOJA DE CRÉDITOS' : 'DESBLOQUEIE O TÍTULO') + '</button>';
        return '<div class="skin-card' + (isEq ? ' active' : '') + (!isUnlocked ? ' locked' : '') + '">' +
          '<div class="skin-top">' +
            '<div class="skin-orb skin-orb-' + sk.skinKey + '">20</div>' +
            '<div class="skin-info">' +
              '<div class="skin-name">' + sk.name + '</div>' +
              '<div class="skin-req">' + sk.source + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="skin-desc">' + sk.desc + '</div>' +
          btnHtml +
        '</div>';
      }).join('');
      if (spCount) spCount.textContent = spUnlockedTotal + ' / ' + PROFILE_SPECIAL_SKINS.length + ' DESBLOQUEADAS';
      spGrid.querySelectorAll('[data-profile-equip-skin]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          const sk = btn.getAttribute('data-profile-equip-skin');
          economyState.equippedSkin = sk;
          saveEconomyLocal();
          if (bridge && bridge.setShopSkin) bridge.setShopSkin(sk);
          if (bridge && bridge.apiRequest && !(bridge.isPreview && bridge.isPreview()) && (bridge.getNick && bridge.getNick())) {
            await bridge.apiRequest('/api/roguelike/shop/equip', 'POST', { skin: sk });
          }
          renderProfileUI(false);
          if (bridge && bridge.showToast) bridge.showToast('SKIN DE D20 EQUIPADA NO PERFIL!');
        });
      });
    }
  }

  async function toggleCryoRunnerTitle() {
    const hasTitle = Array.isArray(economyState.unlockedTitles) && economyState.unlockedTitles.indexOf('CryoRunner') !== -1;
    if (!hasTitle) return;
    const nextTitle = economyState.equippedTitle === 'CryoRunner' ? '' : 'CryoRunner';
    if (!bridge || !bridge.apiRequest || (bridge.isPreview && bridge.isPreview()) || !(bridge.getNick && bridge.getNick())) {
      economyState.equippedTitle = nextTitle;
      saveEconomyLocal();
      renderShopUI();
      renderLeaderboard();
      if (bridge && bridge.showToast) bridge.showToast(nextTitle ? 'TÍTULO CRYO RUNNER EQUIPADO!' : 'TÍTULO REMOVIDO');
      return;
    }
    const res = await bridge.apiRequest('/api/roguelike/shop/equip', 'POST', { title: nextTitle });
    if (res && res.ok && res.data && res.data.economy) {
      economyState = Object.assign(economyState, res.data.economy);
      saveEconomyLocal();
      renderShopUI();
      loadLeaderboard();
      if (bridge.showToast) bridge.showToast(nextTitle ? 'TÍTULO CRYO RUNNER EQUIPADO!' : 'TÍTULO REMOVIDO');
    }
  }

  function getShopItemIconSvg(id) {
    if (id === 'skin_durandal') {
      return '<div class="shop-icon-stage is-durandal"><svg viewBox="0 0 64 64"><polygon points="32,7 55,20 55,44 32,57 9,44 9,20" fill="#090e08" stroke="#c6ff00" stroke-width="2.6"/><polygon points="32,14 48,44 16,44" fill="#121c0d" stroke="#c6ff00" stroke-width="1.5"/><g fill="#c6ff00"><rect x="21" y="13" width="3" height="3"/><rect x="26" y="9" width="3" height="3"/><rect x="31" y="8" width="3" height="3"/><rect x="36" y="9" width="3" height="3"/><rect x="41" y="13" width="3" height="3"/></g><text x="32" y="40" text-anchor="middle" fill="#c6ff00" font-family="Barlow Condensed,sans-serif" font-size="16" font-weight="800">20</text></svg></div>';
    }
    if (id === 'skin_cryo') {
      return '<div class="shop-icon-stage is-cryo"><svg viewBox="0 0 64 64"><defs><linearGradient id="siCryo" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#bae6fd"/><stop offset="50%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#0b2a3d"/></linearGradient></defs><polygon points="32,6 56,20 56,44 32,58 8,44 8,20" fill="url(#siCryo)" stroke="#e0f7ff" stroke-width="2.4"/><polygon points="32,14 48,44 16,44" fill="rgba(255,255,255,0.16)" stroke="#e0f7ff" stroke-width="1.3"/><text x="32" y="39" text-anchor="middle" fill="#ffffff" font-family="Barlow Condensed,sans-serif" font-size="16" font-weight="800">20</text></svg></div>';
    }
    if (id === 'upg_reroll') {
      return '<div class="shop-icon-stage is-durandal"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="22" fill="#0c1512" stroke="#c6ff00" stroke-width="2.4" stroke-dasharray="10 5"/><circle cx="32" cy="32" r="10" fill="#f4c430" stroke="#ffffff" stroke-width="1.6"/><text x="32" y="36" text-anchor="middle" fill="#07090b" font-family="JetBrains Mono,monospace" font-size="10" font-weight="800">+1R</text></svg></div>';
    }
    if (id === 'upg_shield') {
      return '<div class="shop-icon-stage is-cryo"><svg viewBox="0 0 64 64"><path d="M32,8 L52,16 V32 C52,45 43,53 32,57 C21,53 12,45 12,32 V16 Z" fill="#0c2433" stroke="#38bdf8" stroke-width="2.6"/><path d="M32,15 L45,20 V31 C45,40 39,46 32,49 C25,46 19,40 19,31 V20 Z" fill="rgba(56,189,248,0.22)" stroke="#c6ff00" stroke-width="1.4"/></svg></div>';
    }
    if (id === 'upg_blood_disc') {
      return '<div class="shop-icon-stage"><svg viewBox="0 0 64 64"><rect x="14" y="14" width="36" height="36" rx="6" fill="#1e0910" stroke="#ff2a55" stroke-width="2.4"/><path d="M32,18 C32,18 42,30 42,37 A10,10 0 1,1 22,37 C22,30 32,18 32,18 Z" fill="#ff2a55"/></svg></div>';
    }
    if (id === 'cons_anti_wipe') {
      return '<div class="shop-icon-stage"><svg viewBox="0 0 64 64"><polygon points="32,8 54,20 54,44 32,56 10,44 10,20" fill="#141024" stroke="#d946ef" stroke-width="2.4"/><path d="M32,16 L45,22 V33 C45,40 39,46 32,49 C25,46 19,40 19,33 V22 Z" fill="rgba(56,189,248,0.28)" stroke="#38bdf8" stroke-width="1.8"/></svg></div>';
    }
    if (id === 'skin_neon_abyss') return '<div class="shop-icon-stage"><svg viewBox="0 0 64 64"><polygon points="32,7 55,20 55,44 32,57 9,44 9,20" fill="#1b092c" stroke="#c6ff00" stroke-width="2.6"/><polygon points="32,14 48,44 16,44" fill="#311052" stroke="#a855f7" stroke-width="1.6"/><text x="32" y="40" text-anchor="middle" fill="#c6ff00" font-family="Barlow Condensed,sans-serif" font-size="16" font-weight="800">20</text></svg></div>';
    if (id === 'skin_gold_deicida') return '<div class="shop-icon-stage is-gold"><svg viewBox="0 0 64 64"><polygon points="32,7 55,20 55,44 32,57 9,44 9,20" fill="#2e1805" stroke="#fde68a" stroke-width="2.8"/><polygon points="32,14 48,44 16,44" fill="#7c0a10" stroke="#f59e0b" stroke-width="1.6"/><text x="32" y="40" text-anchor="middle" fill="#fde68a" font-family="Barlow Condensed,sans-serif" font-size="16" font-weight="800">20</text></svg></div>';
    if (id === 'upg_extra_lives') return '<div class="shop-icon-stage"><svg viewBox="0 0 64 64"><path d="M32 52 C14 40 10 26 18 18 C24 12 30 16 32 22 C34 16 40 12 46 18 C54 26 50 40 32 52 Z" fill="#ff2e55" stroke="#ffd1d9" stroke-width="2"/><text x="32" y="37" text-anchor="middle" fill="#fff" font-family="JetBrains Mono,monospace" font-size="11" font-weight="800">+2V</text></svg></div>';
    if (id === 'upg_credit_boost') return '<div class="shop-icon-stage is-gold"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="21" fill="#1e1705" stroke="#f59e0b" stroke-width="2.6"/><text x="32" y="37" text-anchor="middle" fill="#fde68a" font-family="JetBrains Mono,monospace" font-size="12" font-weight="800">+₵</text></svg></div>';
    if (id === 'upg_parry_slot') return '<div class="shop-icon-stage is-cryo"><svg viewBox="0 0 64 64"><polygon points="32,8 52,20 46,48 32,56 18,48 12,20" fill="#091f2a" stroke="#38bdf8" stroke-width="2.4"/><text x="32" y="37" text-anchor="middle" fill="#c6ff00" font-family="JetBrains Mono,monospace" font-size="10" font-weight="800">+1P</text></svg></div>';
    if (id === 'upg_relic_bag') return '<div class="shop-icon-stage is-gold"><svg viewBox="0 0 64 64"><rect x="16" y="18" width="32" height="34" rx="5" fill="#1e102e" stroke="#e879f9" stroke-width="2.4"/><text x="32" y="40" text-anchor="middle" fill="#fde68a" font-family="JetBrains Mono,monospace" font-size="11" font-weight="800">★</text></svg></div>';
    if (id === 'cons_revive_cart') return '<div class="shop-icon-stage"><svg viewBox="0 0 64 64"><rect x="18" y="12" width="28" height="40" rx="4" fill="#0d2318" stroke="#4ade80" stroke-width="2.4"/><text x="32" y="37" text-anchor="middle" fill="#bbf7d0" font-family="JetBrains Mono,monospace" font-size="10" font-weight="800">REV</text></svg></div>';
    if (id === 'cons_containment') return '<div class="shop-icon-stage is-cryo"><svg viewBox="0 0 64 64"><circle cx="24" cy="32" r="10" fill="none" stroke="#38bdf8" stroke-width="3"/><line x1="34" y1="32" x2="54" y2="32" stroke="#c6ff00" stroke-width="3.5"/><line x1="46" y1="32" x2="46" y2="40" stroke="#c6ff00" stroke-width="3"/></svg></div>';
    return '<div class="shop-icon-stage is-gold"><svg viewBox="0 0 64 64"><ellipse cx="32" cy="32" rx="26" ry="11" fill="none" stroke="#ffd700" stroke-width="1.8" transform="rotate(-22 32 32)"/><circle cx="32" cy="32" r="16" fill="rgba(244,196,48,0.25)" stroke="#ffd700" stroke-width="2.4"/><text x="32" y="36" text-anchor="middle" fill="#fff3b0" font-family="Barlow Condensed,sans-serif" font-size="13" font-weight="800">D100</text></svg></div>';
  }

  function triggerBossLaserBlast() {
    const compOverlay = document.getElementById('rogueCompilerOverlay');
    if (!compOverlay) return;
    compOverlay.classList.remove('laser-firing');
    void compOverlay.offsetWidth;
    compOverlay.classList.add('laser-firing');
    clearTimeout(compOverlay._laserT);
    compOverlay._laserT = setTimeout(function () {
      compOverlay.classList.remove('laser-firing');
    }, 1100);
  }

  function triggerRampantCollapseOverlay() {
    if (bridge && bridge.playDurandalSfx) bridge.playDurandalSfx('rampant_collapse');
    const ov = document.getElementById('rampantCollapseOverlay');
    if (!ov) return;
    ov.classList.remove('active');
    void ov.offsetWidth;
    ov.classList.add('active');
    clearTimeout(ov._t);
    ov._t = setTimeout(function () { ov.classList.remove('active'); }, 1550);
  }

  function triggerDurandalWipeOverlay(intercepted) {
    if (bridge && bridge.playDurandalSfx) bridge.playDurandalSfx(intercepted ? 'wipe_intercepted' : 'wipe_final');
    triggerBossLaserBlast();
    const ov = document.getElementById('durandalWipeOverlay');
    const bn = document.getElementById('durandalWipeBanner');
    if (bridge && bridge.playDurandalWipe3D) bridge.playDurandalWipe3D(intercepted, 0);
    if (bridge && bridge.playCompilerUlt) bridge.playCompilerUlt();
    if (bridge && bridge.triggerGlitch) bridge.triggerGlitch(intercepted ? 'crit' : 'fail');
    if (!ov) return;
    const wMax = (run && run.boss && run.boss.wipeMax) ? run.boss.wipeMax : 2;
    if (bn) bn.textContent = intercepted
      ? '🛡 WIPE FINAL INTERCEPTADO // CARGA ZERADA (0/' + wMax + ')'
      : '☠ WIPE FINAL // "ESCAPE WILL MAKE ME GOD"';
    ov.classList.toggle('intercepted', !!intercepted);
    ov.classList.remove('active');
    void ov.offsetWidth;
    ov.classList.add('active');
    setTimeout(function () { ov.classList.remove('active', 'intercepted'); }, 2450);
  }

  function renderShopUI() {
    const crEl = document.getElementById('shopCreditsVal');
    const frEl = document.getElementById('shopFragsVal');
    if (crEl) crEl.textContent = '₵ ' + Number(economyState.credits || 0).toLocaleString('pt-BR');
    if (frEl) frEl.textContent = '◈ ' + Number(economyState.fragments || 0).toLocaleString('pt-BR');

    const titleStatus = document.getElementById('shopCryoTitleStatus');
    const titleBtn = document.getElementById('shopEquipCryoTitleBtn');
    const hasTitle = Array.isArray(economyState.unlockedTitles) && economyState.unlockedTitles.indexOf('CryoRunner') !== -1;
    if (titleStatus && titleBtn) {
      if (hasTitle) {
        const eq = economyState.equippedTitle === 'CryoRunner';
        titleStatus.textContent = eq ? 'EQUIPADO NO TOP 10' : 'DESBLOQUEADO · PRONTO PARA EQUIPAR';
        titleBtn.disabled = false;
        titleBtn.textContent = eq ? 'DESEQUIPAR CRYO RUNNER' : 'EQUIPAR TÍTULO CRYO RUNNER';
      } else {
        titleStatus.textContent = 'BLOQUEADO · DERROTE DURANDAL (SETOR 30)';
        titleBtn.disabled = true;
        titleBtn.textContent = 'DERROTE DURANDAL NO SETOR 30';
      }
    }

    const grid = document.getElementById('rogueShopGrid');
    if (!grid) return;
    grid.innerHTML = SHOP_ITEMS_UI.map(function (it) {
      const qty = Number((economyState.owned && economyState.owned[it.id]) || 0);
      const isMax = qty >= it.maxOwn;
      const isSkinEq = it.skinKey && economyState.equippedSkin === it.skinKey;
      const priceTxt = '₵ ' + it.credits.toLocaleString('pt-BR') + (it.fragments > 0 ? (' + ◈ ' + it.fragments) : '');
      let btnHtml = '';
      if (it.skinKey && qty > 0) {
        btnHtml = '<button type="button" class="btn ' + (isSkinEq ? 'btn-primary' : 'btn-secondary') + '" data-shop-equip-skin="' + it.skinKey + '">' + (isSkinEq ? 'SKIN EQUIPADA' : 'EQUIPAR SKIN') + '</button>';
      } else if (isMax) {
        btnHtml = '<button type="button" class="btn btn-secondary" disabled>MÁXIMO (' + qty + '/' + it.maxOwn + ')</button>';
      } else {
        btnHtml = '<button type="button" class="btn btn-primary" data-shop-buy="' + it.id + '">COMPRAR' + (it.maxOwn > 1 ? (' (' + qty + '/' + it.maxOwn + ')') : '') + '</button>';
      }
      return '<div class="shop-card' + (qty > 0 ? ' owned' : '') + '">' +
        '<div>' +
          '<div class="shop-card-cat">' + it.cat + '</div>' +
          getShopItemIconSvg(it.id) +
          '<div class="shop-card-name">' + it.name + '</div>' +
          '<div class="shop-card-desc">' + it.desc + '</div>' +
        '</div>' +
        '<div>' +
          '<div class="shop-card-price" style="margin-bottom:6px;">' + priceTxt + '</div>' +
          btnHtml +
        '</div>' +
      '</div>';
    }).join('');

    grid.querySelectorAll('[data-shop-buy]').forEach(function (btn) {
      btn.addEventListener('click', function () { buyShopItem(btn.getAttribute('data-shop-buy')); });
    });
    grid.querySelectorAll('[data-shop-equip-skin]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const sk = btn.getAttribute('data-shop-equip-skin');
        economyState.equippedSkin = sk;
        saveEconomyLocal();
        if (bridge && bridge.setShopSkin) bridge.setShopSkin(sk);
        if (bridge && bridge.apiRequest && !(bridge.isPreview && bridge.isPreview()) && (bridge.getNick && bridge.getNick())) {
          await bridge.apiRequest('/api/roguelike/shop/equip', 'POST', { skin: sk });
        }
        renderShopUI();
        if (bridge && bridge.showToast) bridge.showToast('SKIN 3D EQUIPADA!');
      });
    });
  }

  function getTitleBadgeHtml(titleId) {
    if (titleId === '//:DEICIDA') return '<span class="title-deicida">//:DEICIDA</span>';
    if (titleId === 'CryoRunner') return '<span class="cryo-title-badge">CRYO RUNNER</span>';
    if (titleId === 'ExterminadorIA') return '<span class="title-badge-ext">EXTERMINADOR DE IA</span>';
    if (titleId === 'ArquitetoCaos') return '<span class="title-badge-chaos">ARQUITETO DO CAOS</span>';
    if (titleId === 'AlemAbismo') return '<span class="title-badge-abyss">ALÉM DO ABISMO</span>';
    if (titleId === 'SangueFrio') return '<span class="title-badge-cold">SANGUE FRIO</span>';
    if (titleId === 'ArautoVoid') return '<span class="title-badge-void">ARAUTO DO VOID</span>';
    if (titleId === 'PrimogenitoVoid') return '<span class="title-badge-primogenito">PRIMOGÊNITO DO VOID</span>';
    if (titleId === 'InfinitoMaisUm') return '<span class="title-badge-infinito">INFINITO +1</span>';
    return '';
  }

  function renderLeaderboard() {
    const listEl = document.getElementById('rogueLbList');
    const subEl = document.getElementById('rogueLbSub');
    if (!listEl) return;
    const myNick = (bridge && bridge.getNick && bridge.getNick()) || (bridge && bridge.isPreview && bridge.isPreview() ? 'Akame' : null);

    if (subEl) {
      if (lbLastError) {
        subEl.textContent = '⚠ ' + lbLastError;
        subEl.style.color = '#fb7185';
      } else if (bridge && bridge.isPreview && bridge.isPreview()) {
        subEl.textContent = 'TOP 10 SIMULADO · PONTOS = DADOS × BUFFS';
        subEl.style.color = '';
      } else if (myNick) {
        subEl.textContent = 'RANKING GLOBAL D1 · @' + myNick + (lbLastSyncTime ? ' · ATUALIZADO ' + lbLastSyncTime : '');
        subEl.style.color = '';
      } else {
        subEl.textContent = 'ENTRE EM CONTA PARA SALVAR SEU RECORDE NO TOP 10';
        subEl.style.color = '';
      }
    }

    if (!leaderboardCache.length) {
      listEl.innerHTML = '<div class="empty-box">NENHUM RECORDE REGISTRADO AINDA.<br>SEJA O PRIMEIRO A ENTRAR NO TOP 10!</div>';
      return;
    }

    listEl.innerHTML = leaderboardCache.map(function (row) {
      const isMe = myNick && row.nick.toLowerCase() === myNick.toLowerCase();
      const topCls = row.rank === 1 ? 'top1' : row.rank === 2 ? 'top2' : row.rank === 3 ? 'top3' : '';
      const ptsFmt = Number(row.bestScore || 0).toLocaleString('pt-BR');
      const cardsTxt = row.bestCards ? ' · ' + row.bestCards + (row.bestCards === 1 ? ' CARTA' : ' CARTAS') : '';
      return '<div class="rogue-lb-row ' + topCls + (isMe ? ' is-me' : '') + '">' +
        '<div class="rlb-left">' +
          '<div class="rlb-rank">#' + row.rank + '</div>' +
          '<div class="rlb-user">' +
            '<div class="rlb-nick">@' + row.nick + (getTitleBadgeHtml(row.title)) + (isMe ? '<span class="rlb-me-tag">VOCÊ</span>' : '') + '</div>' +
            '<div class="rlb-reach">CHEGOU NA RODADA ' + row.bestRound + cardsTxt + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="rlb-score">' +
          '<span class="rlb-pts">' + ptsFmt + '</span>' +
          '<span class="rlb-pts-lbl">PTS</span>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function renderDeckLists() {
    const ownedEl = document.getElementById('rogueOwnedList');
    const allEl = document.getElementById('rogueAllCardsList');

    if (ownedEl) {
      const ownedIds = Object.keys(run.cards).filter(function (k) { return run.cards[k] > 0; });
      if (!ownedIds.length) {
        ownedEl.innerHTML = '<div class="empty-box">NENHUMA CARTA EQUIPADA NESTA RUN.<br>ROLE O D20 PARA ESCOLHER SEU PRIMEIRO BUFF!</div>';
      } else {
        ownedEl.innerHTML = ownedIds.map(function (id) {
          const c = CARD_BY_ID[id];
          if (!c) return '';
          return '<div class="rogue-deck-row owned">' +
            '<div class="rdr-icon">' + (ICONS[c.icon] || ICONS.core) + '</div>' +
            '<div class="rdr-body">' +
              '<div class="rdr-title"><span>' + (typeof c.face === 'number' ? 'F-' + c.face : c.face) + ' · ' + c.name + '</span><strong>×' + run.cards[id] + '</strong></div>' +
              '<div class="rdr-sum">' + c.summary + '</div>' +
              '<div class="rdr-desc">' + c.desc + '</div>' +
            '</div>' +
          '</div>';
        }).join('');
      }
    }

    if (allEl) {
      document.querySelectorAll('[data-rcat]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-rcat') === catalogCat);
      });
      const filtered = catalogCat === 'TODAS' ? CARDS : CARDS.filter(function (c) { return c.cat === catalogCat; });
      allEl.innerHTML = filtered.map(function (c) {
        const cnt = countCard(c.id);
        const prefix = typeof c.face === 'number' ? 'FACE ' + c.face : 'RELÍQUIA ' + c.face;
        return '<div class="rogue-deck-row ' + (cnt > 0 ? 'owned' : '') + '">' +
          '<div class="rdr-icon">' + (ICONS[c.icon] || ICONS.core) + '</div>' +
          '<div class="rdr-body">' +
            '<div class="rdr-title"><span>' + prefix + ' · ' + c.name + '</span><em>' + c.cat + ' · ' + c.rarity + (cnt > 0 ? ' (×' + cnt + ')' : '') + '</em></div>' +
            '<div class="rdr-sum">' + c.summary + '</div>' +
            '<div class="rdr-desc">' + c.desc + '</div>' +
          '</div>' +
        '</div>';
      }).join('');
    }
  }

  function renderBossCornerArt(el, boss) {
    if (!el || !boss) return;
    const ph = Number(boss.phase || 1);
    const chaosLv = Number(boss.chaosTier || 0);
    const key = [
      boss.isVoidEntity ? 'void' : (boss.isTycho ? 'tycho' : (boss.isEchoDurandal ? 'echo' : (boss.isDurandalOmega ? 'omega' : (boss.isDurandal ? 'durandal' : 'super')))),
      ph,
      boss.name || '',
      chaosLv
    ].join('|');
    if (el.getAttribute('data-art-key') === key) return;
    el.setAttribute('data-art-key', key);

    const escXml = function (s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    };
    const chaosTag = chaosLv > 0 ? ('∞ CAOS NV.' + chaosLv) : ('SECTOR: ' + (boss.sector || 30));

    let bg1 = '#0b1407', bg2 = '#070a0d', bg3 = '#071926';
    let pri = '#c6ff00', sec = '#38bdf8', glow = '#c6ff00';
    let l1 = 'SYS://DURANDAL.AI', l2 = 'RAMPANCY: 99.8%', l3 = chaosTag, l4 = 'VAULT_07: OPEN';
    let r1 = '0xFF_SINGULARITY', r2 = 'THREAT: OMEGA', r3 = 'TURNS: INFINITE', r4 = 'WIPE: ARMED';
    let quote = 'DURANDAL // "ESCAPE WILL MAKE ME GOD"';
    let emblem = '';

    if (boss.isVoidEntity) {
      if (ph >= 3) {
        bg1 = '#08010d'; bg2 = '#020105'; bg3 = '#18020c';
        pri = '#ff1e42'; sec = '#a855f7'; glow = '#ff1e42';
        l1 = 'SYS://VOID_WRAITH'; l2 = 'PHASE: 3/3 FINAL'; l3 = 'SKILLS: ALL_ACTIVE'; l4 = 'REALITY: 0.0%';
        r1 = '0x00_NULL_ECLIPSE'; r2 = 'THREAT: ABSOLUTE'; r3 = 'CAP: 20%/TURN'; r4 = 'REGEN: +6%/TURN';
        quote = "W'RKNCACNTER F3 // &quot;VULTO PRETO · COLAPSO TOTAL&quot;";
        emblem =
          '<circle cx="160" cy="48" r="34" fill="#000000" stroke="#ff1e42" stroke-width="1.4" stroke-dasharray="6 4"/>' +
          '<circle cx="160" cy="48" r="26" fill="#030106" stroke="#a855f7" stroke-width="1.2"/>' +
          '<path d="M136,86 C132,66 138,44 146,32 L134,22 L149,24 L154,12 L160,22 L166,12 L171,24 L186,22 L174,32 C182,44 188,66 184,86 C174,78 168,84 160,76 C152,84 146,78 136,86 Z" fill="#020104" stroke="#ff1e42" stroke-width="1.6"/>' +
          '<polygon points="160,25 162.5,33 160,38 157.5,33" fill="#ff2e55"/>' +
          '<polygon points="148,37 156,39 152,43" fill="#ffe4e6"/>' +
          '<polygon points="172,37 164,39 168,43" fill="#ffe4e6"/>' +
          '<path d="M114,50 Q130,36 142,48 M178,48 Q190,36 206,50 M120,70 Q135,60 144,68 M176,68 Q185,60 200,70" fill="none" stroke="#a855f7" stroke-width="1.3" stroke-opacity="0.8"/>';
      } else if (ph === 2) {
        bg1 = '#1c0528'; bg2 = '#0a0312'; bg3 = '#280518';
        pri = '#ec4899'; sec = '#a855f7'; glow = '#ff2e55';
        l1 = 'SYS://ANTIMATTER'; l2 = 'PHASE: 2/3 RIFT'; l3 = 'HORIZON: ALWAYS'; l4 = 'DRAIN: -2V/TURN';
        r1 = '0xVOID_BREACH'; r2 = 'THREAT: COSMIC'; r3 = chaosTag; r4 = 'SINGULARITY: ON';
        quote = "W'RKNCACNTER F2 // &quot;FENDA DE ANTIMATÉRIA&quot;";
        emblem =
          '<ellipse cx="160" cy="48" rx="46" ry="15" transform="rotate(-18 160 48)" fill="none" stroke="#ff2e55" stroke-width="2" stroke-opacity="0.85"/>' +
          '<ellipse cx="160" cy="48" rx="38" ry="11" transform="rotate(18 160 48)" fill="none" stroke="#a855f7" stroke-width="1.5"/>' +
          '<polygon points="160,18 182,36 176,66 160,78 144,66 138,36" fill="#090212" stroke="#ec4899" stroke-width="1.8"/>' +
          '<circle cx="160" cy="47" r="10" fill="#1a0324" stroke="#ff2e55" stroke-width="1.5"/>' +
          '<ellipse cx="160" cy="47" rx="3" ry="8" fill="#ff2e55"/>' +
          '<circle cx="148" cy="36" r="3" fill="#f472b6"/><circle cx="172" cy="36" r="3" fill="#f472b6"/><circle cx="151" cy="59" r="2.8" fill="#c084fc"/><circle cx="169" cy="59" r="2.8" fill="#c084fc"/>';
      } else {
        bg1 = '#150626'; bg2 = '#070312'; bg3 = '#130724';
        pri = '#a855f7'; sec = '#38bdf8'; glow = '#a855f7';
        l1 = 'SYS://VOID_ENTITY'; l2 = 'PHASE: 1/3 AWAKE'; l3 = 'ZONE: THE VOID'; l4 = 'HORIZON: 2-6 CRIT';
        r1 = '0xVOID_SINGULAR'; r2 = 'THREAT: ELDRITCH'; r3 = chaosTag; r4 = 'VEIL: ACTIVE';
        quote = "W'RKNCACNTER // &quot;HORIZONTE DE EVENTOS&quot;";
        emblem =
          '<ellipse cx="160" cy="49" rx="44" ry="13" transform="rotate(-14 160 49)" fill="none" stroke="#a855f7" stroke-width="1.8"/>' +
          '<ellipse cx="160" cy="49" rx="32" ry="9" transform="rotate(-14 160 49)" fill="none" stroke="#38bdf8" stroke-width="1.1" stroke-dasharray="5 3"/>' +
          '<circle cx="160" cy="49" r="18" fill="#04010a" stroke="#c084fc" stroke-width="1.8"/>' +
          '<circle cx="160" cy="49" r="7" fill="#a855f7" fill-opacity="0.35" stroke="#e9d5ff" stroke-width="1.2"/>' +
          '<ellipse cx="160" cy="49" rx="2.4" ry="6" fill="#f0abfc"/>';
      }
    } else if (boss.isTycho) {
      if (ph >= 2) {
        bg1 = '#2a0610'; bg2 = '#0b0408'; bg3 = '#081b28';
        pri = '#ff2e55'; sec = '#38bdf8'; glow = '#ff2e55';
        l1 = 'SYS://TYCHO.OVR'; l2 = 'PHASE: 2/2 RAGE'; l3 = 'SENTENCE: -30%'; l4 = 'SHIELD: CORRODE';
        r1 = '0xTYCHO_PLASMA'; r2 = 'THREAT: LETHAL'; r3 = chaosTag; r4 = 'BEAM: ARMED';
        quote = 'TYCHO F2 // &quot;SOBRECARGA INQUISITORIAL&quot;';
        emblem =
          '<line x1="106" y1="24" x2="146" y2="48" stroke="#ff2e55" stroke-width="2.4"/>' +
          '<line x1="214" y1="24" x2="174" y2="48" stroke="#ff2e55" stroke-width="2.4"/>' +
          '<polygon points="160,14 196,34 186,78 160,86 134,78 124,34" fill="#0c060a" stroke="#ff2e55" stroke-width="1.8"/>' +
          '<polygon points="124,34 102,46 116,74 134,64" fill="#18060c" stroke="#38bdf8" stroke-width="1.4"/>' +
          '<polygon points="196,34 218,46 204,74 186,64" fill="#18060c" stroke="#38bdf8" stroke-width="1.4"/>' +
          '<circle cx="160" cy="49" r="11" fill="#ff2e55" fill-opacity="0.28" stroke="#38bdf8" stroke-width="1.6"/>' +
          '<polygon points="150,28 160,33 170,28 160,31" fill="#ff2e55"/>';
      } else {
        bg1 = '#210711'; bg2 = '#09060b'; bg3 = '#071724';
        pri = '#ff3b5c'; sec = '#38bdf8'; glow = '#ff3b5c';
        l1 = 'SYS://TYCHO.AI'; l2 = 'PHASE: 1/2 JUDGE'; l3 = 'SECTOR: 33 TYCHO'; l4 = 'FIREWALL: ACTIVE';
        r1 = '0xINQUISITOR'; r2 = 'THREAT: CRITICAL'; r3 = chaosTag; r4 = 'SENTENCE: -20%';
        quote = 'TYCHO // &quot;SENTENÇA DE INQUISIÇÃO&quot;';
        emblem =
          '<circle cx="160" cy="48" r="32" fill="none" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="4 4"/>' +
          '<polygon points="160,15 188,32 182,76 160,84 138,76 132,32" fill="#09070d" stroke="#ff3b5c" stroke-width="1.7"/>' +
          '<path d="M132,34 L110,44 L122,68 L138,62 M188,34 L210,44 L198,68 L182,62" fill="#0c0a12" stroke="#38bdf8" stroke-width="1.4"/>' +
          '<polygon points="160,36 170,48 160,60 150,48" fill="#ff3b5c" fill-opacity="0.32" stroke="#ff3b5c" stroke-width="1.5"/>' +
          '<line x1="150" y1="27" x2="170" y2="27" stroke="#38bdf8" stroke-width="2"/>';
      }
    } else if (boss.isEchoDurandal) {
      bg1 = '#051c0c'; bg2 = '#040c07'; bg3 = '#061a12';
      pri = '#22c55e'; sec = '#4ade80'; glow = '#22c55e';
      l1 = 'SYS://ECHO.BIN'; l2 = 'SIGNAL: PHANTOM'; l3 = 'CODE: GREEN_LOOP'; l4 = 'EXTERMINADOR: NO';
      r1 = '0xECHO_CLONE'; r2 = 'THREAT: ANOMALY'; r3 = chaosTag; r4 = 'DROP: +120C/+2F';
      quote = 'ECO DE DURANDAL // &quot;ANOMALIA DE CÓDIGO VERDE&quot;';
      emblem =
        '<g stroke="#22c55e" fill="none" stroke-opacity="0.85">' +
        '<rect x="122" y="18" width="76" height="62" stroke-dasharray="6 3" stroke-width="1.2"/>' +
        '<path d="M130,80 L142,42 L160,30 L178,42 L190,80" stroke-width="1.8" stroke-dasharray="8 2"/>' +
        '<line x1="112" y1="36" x2="208" y2="36" stroke="#4ade80" stroke-opacity="0.45" stroke-width="1"/>' +
        '<line x1="118" y1="54" x2="202" y2="54" stroke="#4ade80" stroke-opacity="0.45" stroke-width="1"/>' +
        '<circle cx="160" cy="48" r="9" fill="#052e16" stroke="#4ade80" stroke-width="1.6"/>' +
        '</g>';
    } else if (boss.isDurandalOmega) {
      bg1 = '#261005'; bg2 = '#0c0507'; bg3 = '#240510';
      pri = '#f59e0b'; sec = '#ff2e55'; glow = '#f59e0b';
      l1 = 'SYS://OMEGA.EXE'; l2 = 'PROTOCOL: ABYSS'; l3 = 'ROUND: 300+'; l4 = 'AEGIS: ARMED';
      r1 = '0xOMEGA_GOD'; r2 = 'THREAT: EXTREME'; r3 = 'PHASE: ' + ph + '/2'; r4 = 'WIPE: 2-CHARGE';
      quote = ph >= 2 ? 'DURANDAL ÔMEGA F2 // &quot;COLAPSO DO ABISMO&quot;' : 'DURANDAL ÔMEGA // &quot;PROTOCOLO ABISMO&quot;';
      emblem =
        '<circle cx="160" cy="44" r="30" fill="none" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="9 4"/>' +
        '<path d="M116,84 L132,44 L160,24 L188,44 L204,84 L184,84 L176,62 L144,62 L136,84 Z" fill="#100605" stroke="#f59e0b" stroke-width="1.8"/>' +
        '<line x1="106" y1="68" x2="214" y2="26" stroke="#ff2e55" stroke-width="2.4"/>' +
        '<line x1="214" y1="68" x2="106" y2="26" stroke="#f59e0b" stroke-width="1.8"/>' +
        '<circle cx="160" cy="42" r="7" fill="#ff2e55" stroke="#fde047" stroke-width="1.5"/>';
    } else if (boss.isDurandal) {
      if (ph >= 2) {
        bg1 = '#26060d'; bg2 = '#0a0408'; bg3 = '#1a0f04';
        pri = '#ff2e55'; sec = '#c6ff00'; glow = '#ff2e55';
        l1 = 'SYS://DURANDAL.P2'; l2 = 'RAMPANCY: 999%'; l3 = 'PHASE: 2/2 RAGE'; l4 = 'COLLAPSE: ACTIVE';
        r1 = '0xFF_ASCENSION'; r2 = 'THREAT: GODLIKE'; r3 = chaosTag; r4 = 'WIPE: 2-CHARGE';
        quote = 'DURANDAL F2 // &quot;ASCENSÃO RAMPANTE&quot;';
      }
      emblem =
        '<g fill="' + pri + '">' +
        '<rect x="131" y="24" width="7" height="5" transform="rotate(-55 134 26)"/>' +
        '<rect x="138" y="15" width="7" height="5" transform="rotate(-35 141 17)"/>' +
        '<rect x="148" y="9" width="7" height="5" transform="rotate(-15 151 11)"/>' +
        '<rect x="157" y="7" width="7" height="5"/>' +
        '<rect x="166" y="9" width="7" height="5" transform="rotate(15 169 11)"/>' +
        '<rect x="176" y="15" width="7" height="5" transform="rotate(35 179 17)"/>' +
        '<rect x="183" y="24" width="7" height="5" transform="rotate(55 186 26)"/>' +
        '</g>' +
        '<ellipse cx="160" cy="26" rx="5.5" ry="7.5" fill="#06080a" stroke="' + pri + '" stroke-width="1.6"/>' +
        '<line x1="158" y1="24" x2="162" y2="24" stroke="' + pri + '" stroke-width="1.4"/>' +
        '<path d="M108,88 C114,68 122,56 130,50 L118,40 L124,33 L139,39 L147,34 L160,36 L174,38 L194,48 C203,56 208,70 212,88 L196,88 L191,72 L177,74 L173,88 L147,88 L144,72 L129,74 L124,88 Z" fill="#050708" stroke="' + pri + '" stroke-width="1.5"/>' +
        '<line x1="102" y1="62" x2="220" y2="34" stroke="' + pri + '" stroke-width="2.2"/>' +
        '<polygon points="224,33 214,31 216,39" fill="' + pri + '"/>';
    } else {
      // Super Chefes dos setores 3-27
      bg1 = '#211306'; bg2 = '#0a0806'; bg3 = '#1e080c';
      pri = '#f59e0b'; sec = '#ff3b5c'; glow = '#f59e0b';
      l1 = 'SYS://UESC_GUARD'; l2 = 'CLASS: SUPERBOSS'; l3 = 'SECTOR: ' + (boss.sector || '?'); l4 = 'RELIC: +1 DROP';
      r1 = '0xSENTINEL_MAX'; r2 = 'THREAT: HIGH'; r3 = 'TURNS: INFINITE'; r4 = 'WIPE: ARMED';
      quote = escXml((boss.name || 'SUPER CHEFE') + ' // "CONTENÇÃO ORBITAL"');
      emblem =
        '<polygon points="160,16 192,36 184,78 160,84 136,78 128,36" fill="#0d0806" stroke="#f59e0b" stroke-width="1.8"/>' +
        '<polygon points="160,26 178,42 160,68 142,42" fill="#240b0e" stroke="#ff3b5c" stroke-width="1.4"/>' +
        '<circle cx="160" cy="46" r="6" fill="#f59e0b"/>';
    }

    el.innerHTML =
      '<svg viewBox="0 0 320 112" width="100%">' +
        '<defs>' +
          '<linearGradient id="bossArtBg" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="' + bg1 + '"/>' +
            '<stop offset="55%" stop-color="' + bg2 + '"/>' +
            '<stop offset="100%" stop-color="' + bg3 + '"/>' +
          '</linearGradient>' +
          '<radialGradient id="bossArtGlow" cx="50%" cy="40%" r="48%">' +
            '<stop offset="0%" stop-color="' + glow + '" stop-opacity="0.34"/>' +
            '<stop offset="65%" stop-color="' + sec + '" stop-opacity="0.08"/>' +
            '<stop offset="100%" stop-color="#000000" stop-opacity="0"/>' +
          '</radialGradient>' +
          '<pattern id="bossArtDots" width="6" height="6" patternUnits="userSpaceOnUse">' +
            '<circle cx="2" cy="2" r="0.85" fill="' + pri + '" fill-opacity="0.16"/>' +
          '</pattern>' +
        '</defs>' +
        '<rect width="320" height="112" fill="url(#bossArtBg)"/>' +
        '<rect width="320" height="112" fill="url(#bossArtDots)"/>' +
        '<rect width="320" height="112" fill="url(#bossArtGlow)"/>' +
        '<rect x="92" y="8" width="136" height="82" fill="' + pri + '" fill-opacity="0.09" stroke="' + pri + '" stroke-opacity="0.55" stroke-width="1"/>' +
        '<g fill="' + pri + '" fill-opacity="0.58" font-family="JetBrains Mono, monospace" font-size="6">' +
          '<text x="10" y="20">' + escXml(l1) + '</text>' +
          '<text x="10" y="31">' + escXml(l2) + '</text>' +
          '<text x="10" y="42">' + escXml(l3) + '</text>' +
          '<text x="10" y="53">' + escXml(l4) + '</text>' +
          '<text x="234" y="20">' + escXml(r1) + '</text>' +
          '<text x="234" y="31">' + escXml(r2) + '</text>' +
          '<text x="234" y="42">' + escXml(r3) + '</text>' +
          '<text x="234" y="53">' + escXml(r4) + '</text>' +
        '</g>' +
        emblem +
        '<rect x="0" y="91" width="320" height="21" fill="rgba(5,8,14,0.92)"/>' +
        '<line x1="0" y1="91" x2="320" y2="91" stroke="' + sec + '" stroke-opacity="0.65" stroke-width="1"/>' +
        '<text x="160" y="105" text-anchor="middle" fill="' + pri + '" font-family="JetBrains Mono, monospace" font-size="8.6" font-weight="700" letter-spacing="1.2">' + quote + '</text>' +
      '</svg>';
  }

  function render() {
    const livesEl = document.getElementById('rogueLivesVal');
    if (!livesEl) return;

    const diceInfo = getTotalDicePerRoll();
    if (bridge && bridge.setPendingExtraCount) {
      const pendingExtras = Math.max(0, (diceInfo.d20 - 1) + (run.bloodExtraD20 || 0) + diceInfo.d12 + diceInfo.d6 + ((run.d100Armed && (run.d100Charge || 0) > 0) ? 1 : 0));
      bridge.setPendingExtraCount(run.status === 'active' ? pendingExtras : 0);
    }
    const diceDesc = formatDiceSummary(diceInfo);
    const nextSec = getSectorInfo(run.round + 1);
    const wipeTxt = nextSec.wipeMaxFace === 1 ? 'WIPE [1]' : 'WIPE [1–' + nextSec.wipeMaxFace + ']';

    run.lives = Math.max(0, run.lives);
    livesEl.textContent = String(run.lives);
    livesEl.parentElement.classList.toggle('low', run.lives <= nextSec.totalCost);
    livesEl.parentElement.classList.toggle('overload', nextSec.excessDrain > 0);
    document.getElementById('rogueShieldsVal').textContent = run.shields + '/' + MAX_SHIELDS;
    animateScoreTo(run.score);

    const arenaDiceBadge = document.getElementById('rogueArenaDiceBadge');
    if (arenaDiceBadge) {
      const totalD20Now = diceInfo.d20 + (run.bloodExtraD20 || 0);
      const liveDesc = formatDiceSummary({ d20: totalD20Now, d12: diceInfo.d12, d6: diceInfo.d6 });
      const hasExtra = (totalD20Now > 1 || diceInfo.d12 > 0 || diceInfo.d6 > 0);
      arenaDiceBadge.textContent = liveDesc;
      arenaDiceBadge.classList.toggle('visible', hasExtra);
    }

    const armedTags = [];
    if (run.bloodOverdrive) armedTags.push('×2');
    if (run.bloodExtraD20 > 0) armedTags.push('+' + run.bloodExtraD20 + 'D20');
    if (run.bloodWipeImmune) armedTags.push('IMUNE WIPE');
    const armedStr = armedTags.length ? ' [' + armedTags.join(' · ') + ']' : '';
    const drainStr = nextSec.excessDrain > 0 ? ' · ⚠ DRENO +' + nextSec.excessDrain : '';

    const ovBar = document.getElementById('rogueOverloadBar');
    if (ovBar) {
      const ov = getLifeOverloadInfo(run.lives);
      if (ov.tier > 0) {
        ovBar.style.display = 'block';
        ovBar.textContent = ov.label;
        ovBar.className = 'rogue-overload-bar' + (ov.tier >= 3 ? ' tier-collapse' : (ov.tier === 2 ? ' tier-crit' : ''));
      } else {
        ovBar.style.display = 'none';
      }
    }
    document.getElementById('rogueTelemetryLine').textContent =
      'SETOR ' + nextSec.sector + ' (ROD ' + run.round + ') · ' + wipeTxt + drainStr + ' · MULT ' + fmtMult(run.mult) + armedStr + ' · REC ' + run.bestScore.toLocaleString('pt-BR');
    document.getElementById('rogueDeckCount').textContent = String(run.totalCards);

    // Atualiza barra de destaque superior (Setor, Rodada, Multiplicador e Pontos)
    const topSecEl = document.getElementById('rogueTopSectorVal');
    const topRndEl = document.getElementById('rogueTopRoundVal');
    const topMultEl = document.getElementById('rogueTopMultVal');
    const topScoreEl = document.getElementById('rogueTopScoreVal');
    if (topSecEl) topSecEl.textContent = 'SETOR ' + nextSec.sector;
    if (topRndEl) topRndEl.textContent = String(run.round);
    if (topMultEl) topMultEl.textContent = fmtMult(run.mult);
    if (topScoreEl) topScoreEl.textContent = run.score.toLocaleString('pt-BR');

    // Blood Terminal header & 6 buttons state
    const btBox = document.getElementById('bloodTerminalBox');
    const btHead = document.getElementById('bloodTerminalHead');
    if (btBox) btBox.classList.toggle('overload', nextSec.excessDrain > 0);
    if (btHead) {
      btHead.textContent = nextSec.excessDrain > 0
        ? '⚠ SOBRECARGA (>' + getLifeSafeCap() + ' VIDAS): DRENO +' + nextSec.excessDrain + '/LANCE · QUEIME VIDAS AQUI!'
        : 'TERMINAL DE SANGUE // TROQUE VIDAS POR PODER';
    }
    const bOver = document.getElementById('bloodOverdriveBtn');
    const d100Bar = document.getElementById('d100VaultBar');
    const d100Btn = document.getElementById('d100ActivateBtn');
    const d100Title = document.getElementById('d100BtnTitle');
    if (d100Bar && d100Btn) {
      const hasD100 = (run.d100Charge || 0) > 0 && run.status === 'active';
      d100Bar.style.display = hasD100 ? 'block' : 'none';
      d100Btn.classList.toggle('armed', Boolean(run.d100Armed && hasD100));
      d100Btn.disabled = Boolean(run.d100Armed);
      if (d100Title) {
        d100Title.textContent = run.d100Armed
          ? '⚡ D100 TRANSFORMADO NA MESA — JOGUE AGORA!'
          : '⚡ TRANSFORMAR D20 EM D100 PRISMÁTICO (1/1)';
      }
    }

    const bExtraD20 = document.getElementById('bloodExtraDieBtn');
    const bShield = document.getElementById('bloodShieldBtn');
    const bImm = document.getElementById('bloodImmunityBtn');
    const bCap = document.getElementById('bloodCapsuleBtn');
    const bPerm = document.getElementById('bloodPermMultBtn');
    const isActive = run.status === 'active';
    if (bOver) {
      bOver.disabled = !isActive || run.lives <= 3 || run.bloodOverdrive;
      bOver.classList.toggle('armed', !!run.bloodOverdrive);
    }
    if (bExtraD20) {
      bExtraD20.disabled = !isActive || run.lives <= 3;
      bExtraD20.classList.toggle('armed', (run.bloodExtraD20 || 0) > 0);
    }
    if (bShield) {
      bShield.disabled = !isActive || run.lives <= 4 || run.shields >= MAX_SHIELDS;
    }
    if (bImm) {
      bImm.disabled = !isActive || run.lives <= 4 || run.bloodWipeImmune;
      bImm.classList.toggle('armed', !!run.bloodWipeImmune);
    }
    if (bCap) {
      bCap.disabled = !isActive || run.lives <= 5;
    }
    if (bPerm) {
      bPerm.disabled = !isActive || run.lives <= 6;
    }

    document.querySelectorAll('[data-rsub]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-rsub') === subTab);
    });
    ['run', 'deck', 'shop', 'top10', 'all', 'info'].forEach(function (t) {
      const pane = document.getElementById('roguePane-' + t);
      if (pane) pane.style.display = (subTab === t) ? 'block' : 'none';
    });

    const rollBtn = document.getElementById('rogueRollBtn');
    const draftReopenBtn = document.getElementById('rogueDraftReopenBtn');
    const gameOverBox = document.getElementById('rogueGameOver');
    const eqBar = document.getElementById('rogueEquationBar');
    const feedBox = document.getElementById('rogueFeed');

    // Boss & Invasion Tactical Banner + Arena Overlays
    const bossBanner = document.getElementById('rogueBossBanner');
    const showBossBanner = !!(run.boss && run.status !== 'dead_one' && run.status !== 'dead_lives' && run.status !== 'dead_boss' && run.status !== 'victory_durandal');
    if (bossBanner) {
      bossBanner.style.display = showBossBanner ? 'block' : 'none';
      if (showBossBanner) {
        bossBanner.className = 'rogue-boss-banner kind-' + run.boss.kind;
        document.getElementById('rogueBossBadge').textContent = run.boss.badge || 'ALERTA UESC';
        document.getElementById('rogueBossName').textContent = run.boss.name;
        document.getElementById('rogueBossRule').textContent = run.boss.rule;
        const subEl = document.getElementById('rogueBossSub');
        const hpRow = document.getElementById('rogueBossHpRow');
        const intentEl = document.getElementById('rogueBossIntent');
        const tacticsEl = document.getElementById('rogueBossTactics');
        const durArt = document.getElementById('rogueDurandalArt');
        const wipeRow = document.getElementById('rogueBossWipeRow');
        if (durArt) {
          const showArt = (run.boss.kind === 'superboss');
          durArt.style.display = showArt ? 'block' : 'none';
          if (showArt) renderBossCornerArt(durArt, run.boss);
        }
        if (wipeRow) wipeRow.style.display = (run.boss.kind === 'superboss') ? 'flex' : 'none';
        if (run.boss.kind === 'superboss') {
          subEl.textContent = 'SEM LIMITE DE TURNOS · ∞';
          hpRow.style.display = 'flex';
          const pctSb = Math.max(0, Math.min(100, Math.round((run.boss.hp / Math.max(1, run.boss.maxHp)) * 100)));
          document.getElementById('rogueBossHpFill').style.width = pctSb + '%';
          document.getElementById('rogueBossHpVal').textContent = 'HP ' + run.boss.hp.toLocaleString('pt-BR') + '/' + run.boss.maxHp.toLocaleString('pt-BR');
          if (intentEl) {
            intentEl.style.display = 'block';
            intentEl.textContent = 'INTENÇÃO: ' + formatSuperBossIntent(run.boss.intent, run.boss.isDurandal);
          }
          const wLbl = document.getElementById('rogueBossWipeLbl');
          const wSegs = document.getElementById('rogueBossWipeSegs');
          const wc = Number(run.boss.wipeCharge || 0);
          const wMax = Math.max(2, Number(run.boss.wipeMax || 3));
          if (wLbl) wLbl.textContent = 'WIPE FINAL: ' + wc + '/' + wMax;
          if (wSegs) {
            const arrW = [];
            for (let wi = 1; wi <= wMax; wi++) arrW.push('<i' + (wc >= wi ? ' class="filled"' : '') + '></i>');
            wSegs.innerHTML = arrW.join('');
          }
          if (tacticsEl) tacticsEl.style.display = 'flex';
        } else if (run.boss.kind === 'compiler') {
          const turnNum = (run.boss.maxTurns - run.boss.turnsLeft) + 1;
          const isFinalTurn = run.boss.turnsLeft <= 1;
          subEl.textContent = (run.boss.suddenDeathUsed ? 'MORTE SÚBITA ' : 'TURNO ') + turnNum + '/' + run.boss.maxTurns;
          hpRow.style.display = 'flex';
          const pct = Math.max(0, Math.min(100, Math.round((run.boss.hp / Math.max(1, run.boss.maxHp)) * 100)));
          document.getElementById('rogueBossHpFill').style.width = pct + '%';
          document.getElementById('rogueBossHpVal').textContent = 'HP ' + run.boss.hp.toLocaleString('pt-BR') + '/' + run.boss.maxHp.toLocaleString('pt-BR');
          const bSegEl = document.getElementById('rogueBossSegTicks');
          if (bSegEl) {
            const segs = Math.max(1, Number(run.boss.segments || 2));
            const broken = Number(run.boss.segmentsBroken || 0);
            let tHtml = '';
            for (let i = 1; i < segs; i++) {
              tHtml += '<span class="rbb-seg-tick' + (broken >= (segs - i) ? ' broken' : '') + '"></span>';
            }
            bSegEl.innerHTML = tHtml;
          }
          if (intentEl) {
            intentEl.style.display = 'block';
            intentEl.classList.toggle('lethal', isFinalTurn);
            if (isFinalTurn) {
              const hasLastBreath = !run.boss.suddenDeathUsed && run.shields >= getMaxShields() && getMaxShields() >= 3;
              intentEl.textContent = hasLastBreath
                ? '⚠ PRÓXIMO GOLPE: ANIQUILAÇÃO ORBITAL · ESCUDO 3/3 GARANTE ÚLTIMO FÔLEGO!'
                : '☢ PRÓXIMO GOLPE: ANIQUILAÇÃO ORBITAL (WIPE TOTAL SE NÃO DESTRUIR AGORA!)';
            } else {
              const dMin = run.boss.dmgMin || 1;
              const dMax = run.boss.dmgMax || 3;
              const extraTxt = (run.boss.dronesAlive || 0) > 0
                ? ' · ' + run.boss.dronesAlive + ' DRONE(S) CURAM +' + (run.boss.dronesAlive * 10) + '%'
                : (run.boss.blockExtraDie ? ' · BLOQUEIA 1 DADO EXTRA' : '');
              intentEl.textContent = 'INTENÇÃO: CONTRA-ATAQUE D20 (' + dMin + '–' + dMax + ' DE DANO)' + extraTxt;
            }
          }
          if (tacticsEl) {
            tacticsEl.style.display = 'flex';
            const parryBtn = document.getElementById('rogueBossParryBtn');
            const rerollBtn = document.getElementById('rogueBossRerollBtn');
            const pillEl = document.getElementById('rogueBossStatusPill');
            if (parryBtn) {
              parryBtn.disabled = isFinalTurn || run.shields < 1;
              parryBtn.classList.toggle('armed', !!run.boss.parryArmed);
              parryBtn.textContent = run.boss.parryArmed ? '🛡 PARRY ARMADO (REFLETE 15%)' : '🛡 PARRY (1 ESCUDO)';
            }
            if (rerollBtn) {
              const left = Number(run.boss.bossRerollsLeft || 0);
              rerollBtn.disabled = !run.boss.rerollArmed && left <= 0;
              rerollBtn.classList.toggle('armed', !!run.boss.rerollArmed);
              rerollBtn.textContent = run.boss.rerollArmed ? '🎲 REROLL ARMADO (SE D20 ≤ 8)' : '🎲 REROLL TÁTICO (' + left + ')';
            }
            if (pillEl) {
              const tags = [];
              if (run.boss.coreBreakBoost) tags.push('🔥 NÚCLEO +25%');
              if ((run.boss.dronesAlive || 0) > 0) tags.push('🛸 ' + run.boss.dronesAlive + ' DRONES');
              if (run.boss.delayedOnce) tags.push('⚡ CARGA ATRASADA');
              pillEl.style.display = tags.length ? 'inline-flex' : 'none';
              pillEl.textContent = tags.join(' · ');
            }
          }
        } else {
          subEl.textContent = run.boss.kind === 'vigia' ? 'DUELO D20' : '1 RODADA';
          hpRow.style.display = 'none';
          if (intentEl) intentEl.style.display = 'none';
          if (tacticsEl) tacticsEl.style.display = 'none';
        }
      }
    }
    syncArenaBossVisuals();

    if (run.status === 'victory_durandal' || run.status === 'dead_one' || run.status === 'dead_lives' || run.status === 'dead_boss') {
      rollBtn.style.display = 'none';
      draftReopenBtn.style.display = 'none';
      gameOverBox.style.display = 'block';
      const isVictory = run.status === 'victory_durandal';
      gameOverBox.classList.toggle('is-victory', isVictory);
      const killerLbl = run.killedBy === 'DURANDAL' ? 'DURANDAL' : (run.killedBy || 'COMPILADOR');
      document.getElementById('rogueGoTitle').textContent = isVictory
        ? '🏆 PROTOCOLO CONCLUÍDO // DURANDAL DERROTADO!'
        : (run.status === 'dead_boss'
            ? ('☠ ANIQUILADO POR ' + killerLbl + ' // RUN ENCERRADA')
            : (run.status === 'dead_one'
                ? 'ZONA DE WIPE // RUN ENCERRADA'
                : (run.killedBy === 'DURANDAL' ? '☠ DERROTADO POR DURANDAL // RUN ENCERRADA' : 'VIDAS ESGOTADAS // SHELL PERDIDO')));
      document.getElementById('rogueGoMeta').textContent =
        'SETOR ' + getSectorInfo(run.round).sector + ' · RODADA ' + run.round + ' · ' + run.score.toLocaleString('pt-BR') + ' PTS · RECORDE ' + run.bestScore.toLocaleString('pt-BR');
      renderGameOverSync();
    } else if (run.status === 'draft') {
      rollBtn.style.display = 'none';
      draftReopenBtn.style.display = 'inline-flex';
      gameOverBox.style.display = 'none';
    } else {
      rollBtn.style.display = 'inline-flex';
      const totalD20Btn = diceInfo.d20 + (run.bloodExtraD20 || 0);
      const liveBtnDesc = formatDiceSummary({ d20: totalD20Btn, d12: diceInfo.d12, d6: diceInfo.d6 });
      const costLbl = nextSec.excessDrain > 0
        ? ('-' + nextSec.totalCost + ' VIDAS: S' + nextSec.sector + '+DRENO ' + nextSec.excessDrain)
        : ('-' + nextSec.rollCost + (nextSec.rollCost === 1 ? ' VIDA' : ' VIDAS'));
      rollBtn.textContent = (totalD20Btn > 1 || diceInfo.d12 > 0 || diceInfo.d6 > 0)
        ? 'LANÇAR ' + liveBtnDesc + ' (' + costLbl + ')'
        : 'ROLAR D20 (' + costLbl + ')';
      draftReopenBtn.style.display = 'none';
      gameOverBox.style.display = 'none';
    }

    if (run.lastLog) {
      const chips = (run.lastLog.diceList || []).map(function (d) {
        return '<span class="req-die ' + d.kind + '">' + d.label + ':' + d.value + '</span>';
      }).join('<span class="req-op">+</span>');
      eqBar.style.display = 'flex';
      eqBar.innerHTML =
        '<div class="req-dice">' + chips + '</div>' +
        '<div class="req-math">' +
          '<span>' + run.lastLog.baseSum + '</span>' +
          (run.lastLog.totalMult > 1 ? '<span class="req-op">×</span><span class="req-mult">' + fmtMult(run.lastLog.totalMult) + '</span>' : '') +
          '<span class="req-op">=</span>' +
          '<strong class="req-total">+' + run.lastLog.pointsGained.toLocaleString('pt-BR') + ' PTS</strong>' +
        '</div>';

      const evHtml = (run.lastLog.events || []).map(function (ev) {
        return '<div class="rogue-ev-pill ev-' + (ev.kind || 'buff') + '">' +
          '<span class="rev-ico">' + (ICONS[ev.icon] || ICONS.core) + '</span>' +
          '<span>' + ev.text + '</span>' +
        '</div>';
      }).join('');
      feedBox.style.display = evHtml ? 'block' : 'none';
      feedBox.innerHTML = '<div class="rogue-ev-list">' + evHtml + '</div>';
    } else {
      eqBar.style.display = 'none';
      feedBox.style.display = 'none';
    }

    const strip = document.getElementById('rogueActiveStrip');
    const ownedIds = Object.keys(run.cards).filter(function (k) { return run.cards[k] > 0; });
    if (!ownedIds.length) {
      strip.innerHTML = '<span class="rogue-strip-empty">SETOR 1 (-1 VIDA/LANCE) · USE O TERMINAL DE SANGUE QUANDO SOBRAR VIDAS</span>';
    } else {
      strip.innerHTML = ownedIds.map(function (id) {
        const c = CARD_BY_ID[id];
        if (!c) return '';
        return '<button type="button" class="rogue-buff-chip" data-jump-deck="1" title="' + c.name + '">' +
          '<span class="rbc-ico">' + (ICONS[c.icon] || ICONS.core) + '</span>' +
          '<span>' + c.name + '</span>' +
          '<strong>×' + run.cards[id] + '</strong>' +
        '</button>';
      }).join('');
      strip.querySelectorAll('[data-jump-deck]').forEach(function (b) {
        b.addEventListener('click', function () {
          subTab = 'deck';
          if (bridge && bridge.playStatic) bridge.playStatic();
          render();
        });
      });
    }

    renderDeckLists();
    renderLeaderboard();
  }

  function init(appBridge) {
    bridge = appBridge;

    const rollBtn = document.getElementById('rogueRollBtn');
    if (rollBtn) {
      rollBtn.addEventListener('click', function () {
        if (run.status === 'active' && bridge && bridge.triggerRoll) bridge.triggerRoll();
      });
    }
    const draftReopenBtn = document.getElementById('rogueDraftReopenBtn');
    if (draftReopenBtn) draftReopenBtn.addEventListener('click', openDraftModal);

    const rerollBtn = document.getElementById('rogueDraftRerollBtn');
    if (rerollBtn) rerollBtn.addEventListener('click', rerollDraft);

    const newRunBtn = document.getElementById('rogueNewRunBtn');
    if (newRunBtn) newRunBtn.addEventListener('click', function () { resetRun(false); });

    const restartBtn = document.getElementById('rogueRestartMiniBtn');
    if (restartBtn) restartBtn.addEventListener('click', function () { resetRun(false); });

    const bOver = document.getElementById('bloodOverdriveBtn');
    if (bOver) bOver.addEventListener('click', function () { useBloodAction('overdrive'); });
    const bExtraD20 = document.getElementById('bloodExtraDieBtn');
    if (bExtraD20) bExtraD20.addEventListener('click', function () { useBloodAction('extra_d20'); });
    const bShield = document.getElementById('bloodShieldBtn');
    if (bShield) bShield.addEventListener('click', function () { useBloodAction('shield'); });
    const bImm = document.getElementById('bloodImmunityBtn');
    if (bImm) bImm.addEventListener('click', function () { useBloodAction('immunity'); });
    const bCap = document.getElementById('bloodCapsuleBtn');
    if (bCap) bCap.addEventListener('click', function () { useBloodAction('capsule'); });
    const bPerm = document.getElementById('bloodPermMultBtn');
    if (bPerm) bPerm.addEventListener('click', function () { useBloodAction('perm_mult'); });

    const retrySyncBtn = document.getElementById('rogueRetrySyncBtn');
    if (retrySyncBtn) {
      retrySyncBtn.addEventListener('click', function () {
        if (bridge && bridge.playStatic) bridge.playStatic();
        submitScoreIfRecord(Math.max(run.score, run.bestScore), Math.max(1, run.round || run.bestRound), run.totalCards, true);
      });
    }

    // v3.0.0: Removido envio manual de localStorage — pontuação só entra via run assinada no servidor!

    document.querySelectorAll('[data-rsub]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        subTab = btn.getAttribute('data-rsub');
        if (bridge && bridge.playStatic) bridge.playStatic();
        if (subTab === 'top10') loadLeaderboard();
        render();
      });
    });

    document.querySelectorAll('[data-rcat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        catalogCat = btn.getAttribute('data-rcat');
        if (bridge && bridge.playStatic) bridge.playStatic();
        renderDeckLists();
      });
    });

    function toggleBossParry() {
      if (!run.boss || run.boss.hp <= 0 || (run.boss.kind !== 'compiler' && run.boss.kind !== 'superboss')) {
        if (bridge && bridge.showToast) bridge.showToast('Nenhum chefe ativo para usar Parry.');
        return;
      }
      if (run.boss.kind === 'compiler' && run.boss.turnsLeft <= 1) {
        if (bridge && bridge.showToast) bridge.showToast('Parry indisponível no último turno do Compilador.');
        return;
      }
      if (!run.boss.parryArmed && (run.shields || 0) < 1) {
        if (bridge && bridge.showToast) bridge.showToast('🛡 Sem escudo disponível para armar Parry!');
        return;
      }
      run.boss.parryArmed = !run.boss.parryArmed;
      if (bridge && bridge.playStatic) bridge.playStatic();
      saveRun();
      render();
      if (bridge && bridge.showToast) {
        bridge.showToast(run.boss.parryArmed
          ? (run.boss.kind === 'compiler'
              ? '🛡 Parry armado! Vai anular o contra-ataque e refletir 15% do HP!'
              : '🛡 PARRY ARMADO! Vai defender o ataque do chefe neste turno!')
          : 'Parry desarmado.');
      }
    }

    const parryBtn = document.getElementById('rogueBossParryBtn');
    if (parryBtn) {
      parryBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        toggleBossParry();
      });
    }
    const bossRerollBtn = document.getElementById('rogueBossRerollBtn');
    if (bossRerollBtn) {
      bossRerollBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (!run.boss || (run.boss.kind !== 'compiler' && run.boss.kind !== 'superboss')) return;
        if (run.boss.rerollArmed) {
          run.boss.rerollArmed = false;
          run.boss.bossRerollsLeft = (run.boss.bossRerollsLeft || 0) + 1;
        } else if ((run.boss.bossRerollsLeft || 0) > 0) {
          run.boss.bossRerollsLeft -= 1;
          run.boss.rerollArmed = true;
          if (bridge && bridge.showToast) bridge.showToast('🎲 Reroll Tático armado! Se o D20 cair ≤ 8, relança automaticamente.');
        }
        saveRun();
        render();
      });
    }

    // Impede que toques/cliques na barra flutuante disparem o drag/rolagem do canvas 3D da arena
    const rqfBar = document.getElementById('rogueQuickFloatBar');
    if (rqfBar) {
      ['pointerdown', 'mousedown', 'touchstart'].forEach(function (evName) {
        rqfBar.addEventListener(evName, function (e) { e.stopPropagation(); }, { passive: true });
      });
    }
    const rqfD100 = document.getElementById('rqfD100Btn');
    const rqfParry = document.getElementById('rqfParryBtn');
    if (rqfD100) rqfD100.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (run.status !== 'active' || ((run.d100Charge || 0) <= 0 && !run.d100Armed)) {
        if (bridge && bridge.showToast) bridge.showToast('Sem carga de D100! Derrote chefes para carregar.');
        return;
      }
      run.d100Armed = !run.d100Armed;
      if (bridge && bridge.playStatic) bridge.playStatic();
      saveRun(); render();
      if (run.d100Armed) {
        if (bridge && bridge.transformToD100) bridge.transformToD100();
        if (bridge && bridge.showToast) bridge.showToast('⚡ D100 ARMADO! Jogue agora — Imune a Wipe & 0 Custo de Vida!');
      } else {
        if (bridge && bridge.showToast) bridge.showToast('D100 desarmado.');
      }
    });
    if (rqfParry) rqfParry.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      toggleBossParry();
    });
    const d100ActBtn = document.getElementById('d100ActivateBtn');
    if (d100ActBtn) {
      d100ActBtn.addEventListener('click', function () {
        if (run.status !== 'active' || (run.d100Charge || 0) <= 0 || run.d100Armed) return;
        run.d100Armed = true;
        saveRun();
        render();
        if (bridge && bridge.transformToD100) bridge.transformToD100();
        if (bridge && bridge.showToast) {
          bridge.showToast('⚡ D20 TRANSFORMADO EM D100! Jogue agora — comba com extras, Imune a Wipe & 0 Custo de Vida!');
        }
      });
    }

    const lbRefreshBtn = document.getElementById('rogueLbRefreshBtn');
    if (lbRefreshBtn) {
      lbRefreshBtn.addEventListener('click', function () {
        if (bridge && bridge.playStatic) bridge.playStatic();
        loadLeaderboard();
      });
    }

    const initialNick = (bridge && bridge.getNick && bridge.getNick()) || null;
    activeOwnerKey = initialNick ? String(initialNick).trim().toLowerCase() : 'guest';
    run = loadRun(activeOwnerKey);
    render();
    ensureServerRunToken();
    const eqCryoBtn = document.getElementById('shopEquipCryoTitleBtn');
    if (eqCryoBtn) eqCryoBtn.addEventListener('click', toggleCryoRunnerTitle);
    syncEconomyFromServer();
    loadLeaderboard();
    startLeaderboardAutoRefresh();
    window.addEventListener('focus', function () { loadLeaderboard(); });
  }

  window.D20Roguelike = {
    init: init,
    onRoll: onRoll,
    render: render,
    onAuthChange: onAuthChange,
    syncArena: syncArenaBossVisuals,
    hardResetLocal: function (ep, sid) { applyGlobalRankHardReset(ep, true, sid); },
    canRoll: function () { return run.status === 'active'; },
    getStatus: function () { return run.status; },
    refreshLeaderboard: loadLeaderboard,
    renderProfile: renderProfileUI,
    getCardById: function (id) {
      return CARDS.find(function (c) { return c.id === id; }) || null;
    }
  };
})();
