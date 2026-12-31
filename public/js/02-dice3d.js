(function () {
  const THEME_PALETTES = {
    volt:    { bg: 0x0e1013, face: '#14171c', faceAlt: '#0f1216', edge: '#343c47', edgeHi: '#c2ff00', num: '#f3f4ef', accent: '#c2ff00' },
    cobalt:  { bg: 0xffffff, face: '#eeeee7', faceAlt: '#e4e4dc', edge: '#a5a79e', edgeHi: '#1232ff', num: '#0a0b0e', accent: '#1232ff' },
    signal:  { bg: 0x111317, face: '#181b21', faceAlt: '#13151a', edge: '#3a404c', edgeHi: '#ff3b1f', num: '#f5f5f2', accent: '#ff3b1f' },
    mono:    { bg: 0x131519, face: '#1b1e24', faceAlt: '#15181d', edge: '#3d434e', edgeHi: '#e8eae4', num: '#f0f1ee', accent: '#e8eae4' },
    tauceti: { bg: 0x0b131b, face: '#111d29', faceAlt: '#0d1721', edge: '#2a455d', edgeHi: '#00f0ff', num: '#eef7fb', accent: '#00f0ff' },
    glitch:  { bg: 0x130e19, face: '#1c1425', faceAlt: '#16101e', edge: '#46335b', edgeHi: '#ff2a85', num: '#f7f1fb', accent: '#ff2a85' },
    mida:    { bg: 0x15120d, face: '#1f1a13', faceAlt: '#19150f', edge: '#4d4230', edgeHi: '#ffb000', num: '#f7f3eb', accent: '#ffb000' },
    lab:     { bg: 0xffffff, face: '#edf1e7', faceAlt: '#e3e8dc', edge: '#9ea892', edgeHi: '#7ec800', num: '#0c0e11', accent: '#7ec800' }
  };

  function createFaceTexture(num, palette, alt, skinKey) {
    const skin = skinKey || 'default';
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const isExtreme = (num === 20 || num === 1);

    function triPath(inset) {
      const k = inset || 0;
      ctx.beginPath();
      ctx.moveTo(size * 0.5, size * (0.06 + k));
      ctx.lineTo(size * (0.06 + k), size * (0.86 - k * 0.65));
      ctx.lineTo(size * (0.94 - k), size * (0.86 - k * 0.65));
      ctx.closePath();
    }

    if (skin === 'carbon') {
      // Tactical Carbon Fiber weave + Brushed Titanium frame + rivets
      ctx.fillStyle = alt ? '#101318' : '#151920';
      ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 12) {
        for (let x = 0; x < size; x += 12) {
          const odd = ((x / 12 + y / 12) % 2) === 0;
          ctx.fillStyle = odd ? 'rgba(255,255,255,0.065)' : 'rgba(0,0,0,0.34)';
          ctx.fillRect(x, y, 6, 6);
          ctx.fillStyle = odd ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.04)';
          ctx.fillRect(x + 6, y + 6, 6, 6);
        }
      }
      triPath(0);
      ctx.strokeStyle = '#9aa4b2';
      ctx.lineWidth = 14;
      ctx.stroke();
      triPath(0.035);
      ctx.strokeStyle = isExtreme ? palette.accent : '#4a5568';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Titanium corner rivets
      [[0.5, 0.14], [0.16, 0.81], [0.84, 0.81]].forEach(function (pt) {
        ctx.beginPath();
        ctx.arc(size * pt[0], size * pt[1], 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#cbd5e1';
        ctx.fill();
      });
      ctx.fillStyle = palette.accent;
      ctx.font = '800 94px "Barlow Condensed", "JetBrains Mono", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), size * 0.5, size * 0.585);
      if (num === 6 || num === 9) {
        ctx.fillRect(size * 0.5 - 16, size * 0.745, 32, 5);
      }
    } else if (skin === 'durandal') {
      // Durandal Rampant AI: Pitch black halftone + acid-lime #C6FF00 + 7-segment halo
      ctx.fillStyle = alt ? '#07090b' : '#0b0e12';
      ctx.fillRect(0, 0, size, size);
      for (let y = 16; y < size; y += 14) {
        for (let x = 16; x < size; x += 14) {
          ctx.fillStyle = 'rgba(198, 255, 0, 0.08)';
          ctx.fillRect(x, y, 3, 3);
        }
      }
      triPath(0);
      ctx.strokeStyle = '#c6ff00';
      ctx.lineWidth = 10;
      ctx.stroke();
      triPath(0.055);
      ctx.strokeStyle = isExtreme ? '#ff2a55' : 'rgba(198, 255, 0, 0.42)';
      ctx.lineWidth = 3;
      ctx.stroke();
      // 7-segment Durandal halo arc at top
      for (let s = 0; s < 7; s++) {
        const ang = Math.PI + (s / 6) * Math.PI;
        const hx = size * 0.5 + Math.cos(ang) * 26;
        const hy = size * 0.34 + Math.sin(ang) * 18;
        ctx.fillStyle = '#c6ff00';
        ctx.fillRect(hx - 3, hy - 3, 6, 6);
      }
      // Glossy diagonal specular sheen on face
      const sheenD = ctx.createLinearGradient(0, 0, size, size);
      sheenD.addColorStop(0, 'rgba(255,255,255,0.22)');
      sheenD.addColorStop(0.35, 'rgba(198,255,0,0.06)');
      sheenD.addColorStop(0.6, 'rgba(0,0,0,0)');
      sheenD.addColorStop(1, 'rgba(198,255,0,0.14)');
      ctx.fillStyle = sheenD;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = isExtreme ? '#ff2a55' : '#c6ff00';
      ctx.font = '800 94px "Barlow Condensed", "JetBrains Mono", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), size * 0.5, size * 0.60);
      if (num === 6 || num === 9) {
        ctx.fillRect(size * 0.5 - 16, size * 0.76, 32, 5);
      }
    } else if (skin === 'cryo_archive') {
      // Cryo Archive Frozen Prism: translucent glacial cyan + ice fracture lines
      const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, 10, size * 0.5, size * 0.5, size * 0.68);
      grad.addColorStop(0, alt ? '#60d6ff' : '#7ae3ff');
      grad.addColorStop(0.45, '#195f82');
      grad.addColorStop(1, '#081e2c');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      triPath(0);
      ctx.strokeStyle = '#e0f7ff';
      ctx.lineWidth = 10;
      ctx.stroke();
      triPath(0.06);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(size * 0.5, size * 0.1);
      ctx.lineTo(size * 0.35, size * 0.52);
      ctx.lineTo(size * 0.72, size * 0.8);
      ctx.stroke();
      const sheenC = ctx.createLinearGradient(0, 0, size, size);
      sheenC.addColorStop(0, 'rgba(255,255,255,0.42)');
      sheenC.addColorStop(0.32, 'rgba(186,230,253,0.14)');
      sheenC.addColorStop(0.65, 'rgba(0,0,0,0)');
      sheenC.addColorStop(1, 'rgba(56,189,248,0.24)');
      ctx.fillStyle = sheenC;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 12;
      ctx.font = '800 94px "Barlow Condensed", "JetBrains Mono", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), size * 0.5, size * 0.59);
      ctx.shadowBlur = 0;
      if (num === 6 || num === 9) {
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(size * 0.5 - 16, size * 0.75, 32, 5);
      }
    } else if (skin === 'cryo') {
      // Cryogenic Frosted Glass + internal geometric holocore lines
      const grad = ctx.createRadialGradient(size * 0.5, size * 0.55, 10, size * 0.5, size * 0.55, size * 0.65);
      grad.addColorStop(0, alt ? '#36687d' : '#437c94');
      grad.addColorStop(0.55, '#1a3a4c');
      grad.addColorStop(1, '#0d202c');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      // Internal geometric crystal grid
      ctx.strokeStyle = 'rgba(186, 244, 255, 0.28)';
      ctx.lineWidth = 2;
      triPath(0.11);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(size * 0.5, size * 0.17);
      ctx.lineTo(size * 0.5, size * 0.78);
      ctx.moveTo(size * 0.23, size * 0.56);
      ctx.lineTo(size * 0.77, size * 0.56);
      ctx.stroke();
      triPath(0);
      ctx.strokeStyle = isExtreme ? '#e0fbff' : '#8ae6ff';
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#f2fdff';
      ctx.font = '800 94px "Barlow Condensed", "JetBrains Mono", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), size * 0.5, size * 0.585);
      if (num === 6 || num === 9) {
        ctx.fillStyle = '#7cf3ff';
        ctx.fillRect(size * 0.5 - 16, size * 0.745, 32, 5);
      }
      ctx.shadowBlur = 0;
    } else if (skin === 'obsidian') {
      // Polished Black Obsidian + Brushed Gold geometric double inlays
      const grad = ctx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, alt ? '#0a0a0c' : '#121216');
      grad.addColorStop(0.5, '#191714');
      grad.addColorStop(1, '#070709');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      // Subtle obsidian mineral veins
      ctx.strokeStyle = 'rgba(245, 197, 66, 0.12)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(size * 0.25, size * 0.35);
      ctx.lineTo(size * 0.48, size * 0.45);
      ctx.lineTo(size * 0.68, size * 0.72);
      ctx.stroke();
      triPath(0);
      ctx.strokeStyle = '#d4a234';
      ctx.lineWidth = 10;
      ctx.stroke();
      triPath(0.055);
      ctx.strokeStyle = isExtreme ? '#ffe082' : '#9c7320';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = isExtreme ? '#ffe082' : '#e6b84c';
      ctx.font = '800 94px "Barlow Condensed", "JetBrains Mono", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), size * 0.5, size * 0.585);
      if (num === 6 || num === 9) {
        ctx.fillRect(size * 0.5 - 16, size * 0.745, 32, 5);
      }
    } else if (skin === 'glitch') {
      // Quantum Glitch Singularity: Dark Iridescent Chrome + RGB prism borders + chromatic numeral
      const grad = ctx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, '#130b1f');
      grad.addColorStop(0.5, alt ? '#101824' : '#191326');
      grad.addColorStop(1, '#09181f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      const edgeGrad = ctx.createLinearGradient(0, 0, size, size);
      edgeGrad.addColorStop(0, '#ff2a85');
      edgeGrad.addColorStop(0.5, '#00f0ff');
      edgeGrad.addColorStop(1, '#c2ff00');
      triPath(0);
      ctx.strokeStyle = edgeGrad;
      ctx.lineWidth = 10;
      ctx.stroke();
      triPath(0.06);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Chromatic aberration numeral
      ctx.font = '800 94px "Barlow Condensed", "JetBrains Mono", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 42, 133, 0.85)';
      ctx.fillText(String(num), size * 0.5 - 3, size * 0.585);
      ctx.fillStyle = 'rgba(0, 240, 255, 0.85)';
      ctx.fillText(String(num), size * 0.5 + 3, size * 0.585);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(String(num), size * 0.5, size * 0.585);
      if (num === 6 || num === 9) {
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(size * 0.5 - 16, size * 0.745, 32, 5);
      }
    } else if (skin === 'neon_abyss' || skin === 'title_void') {
      const isVoidT = (skin === 'title_void');
      const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, 10, size * 0.5, size * 0.5, size * 0.68);
      grad.addColorStop(0, isVoidT ? '#2e064a' : '#3b0764');
      grad.addColorStop(1, '#040208');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = isVoidT ? '#ff1e42' : '#c6ff00';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(size * 0.5, size * 0.08);
      ctx.lineTo(size * 0.90, size * 0.86);
      ctx.lineTo(size * 0.10, size * 0.86);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = isVoidT ? '#fda4af' : '#e9d5ff';
      ctx.font = '800 98px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), size * 0.5, size * 0.58);
    } else if (skin === 'gold_deicida' || skin === 'title_deicida' || skin === 'title_infinito') {
      const isInf = (skin === 'title_infinito');
      const grad = ctx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, isInf ? '#3b0764' : (skin === 'title_deicida' ? '#1c0508' : '#2a1604'));
      grad.addColorStop(0.5, isInf ? '#7e22ce' : '#5c1414');
      grad.addColorStop(1, '#090608');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(size * 0.5, size * 0.08);
      ctx.lineTo(size * 0.90, size * 0.86);
      ctx.lineTo(size * 0.10, size * 0.86);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 98px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), size * 0.5, size * 0.58);
    } else if (skin === 'title_cryo') {
      const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, 10, size * 0.5, size * 0.5, size * 0.68);
      grad.addColorStop(0, '#38bdf8');
      grad.addColorStop(1, '#071a2b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = '#c6ff00';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(size * 0.5, size * 0.08);
      ctx.lineTo(size * 0.90, size * 0.86);
      ctx.lineTo(size * 0.10, size * 0.86);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 98px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), size * 0.5, size * 0.58);
    } else {
      // Default UESC Matte Graphic Realism
      ctx.fillStyle = alt ? palette.faceAlt : palette.face;
      ctx.fillRect(0, 0, size, size);
      triPath(0);
      ctx.strokeStyle = isExtreme ? palette.edgeHi : palette.edge;
      ctx.lineWidth = isExtreme ? 6 : 4;
      ctx.stroke();
      ctx.fillStyle = isExtreme ? palette.accent : palette.edge;
      ctx.fillRect(size * 0.5 - 3, size * 0.16, 6, 12);
      ctx.fillStyle = isExtreme ? palette.accent : palette.num;
      ctx.font = '800 94px "Barlow Condensed", "JetBrains Mono", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), size * 0.5, size * 0.585);
      if (num === 6 || num === 9) {
        ctx.fillStyle = palette.accent;
        ctx.fillRect(size * 0.5 - 16, size * 0.745, 32, 5);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  function createSimplePolyFaceTexture(num, bgHex, borderHex, textHex, shape) {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 10;
    if (shape === 'square') {
      ctx.strokeRect(14, 14, size - 28, size - 28);
      ctx.strokeStyle = borderHex;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 3;
      ctx.strokeRect(28, 28, size - 56, size - 56);
      ctx.globalAlpha = 1;
    } else {
      ctx.beginPath();
      ctx.moveTo(size * 0.5, size * 0.1);
      ctx.lineTo(size * 0.9, size * 0.84);
      ctx.lineTo(size * 0.1, size * 0.84);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.fillStyle = textHex;
    ctx.font = '800 ' + (shape === 'square' ? '122px' : '92px') + ' "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), size * 0.5, shape === 'square' ? size * 0.52 : size * 0.6);
    if (num === 6 || num === 9) {
      ctx.fillRect(size * 0.43, shape === 'square' ? size * 0.77 : size * 0.76, size * 0.14, 7);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  function createNumberSpriteTexture(num, borderHex, textHex) {
    const size = 160;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 54, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(7, 10, 14, 0.92)';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = borderHex;
    ctx.stroke();
    ctx.fillStyle = textHex;
    ctx.font = '800 68px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), size / 2, size / 2 + 3);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createPentagonFaceTexture(num, bgHex, borderHex, textHex) {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, size, size);

    // Subtle radial sheen inside pentagon
    const grad = ctx.createRadialGradient(size * 0.5, size * 0.48, 12, size * 0.5, size * 0.5, 118);
    grad.addColorStop(0, 'rgba(76, 232, 255, 0.14)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.25)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Crisp pentagon inner border
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const px = size * 0.5 + Math.cos(ang) * 98;
      const py = size * 0.5 + Math.sin(ang) * 98;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.lineWidth = 5;
    ctx.strokeStyle = borderHex;
    ctx.stroke();

    ctx.fillStyle = textHex;
    ctx.font = '800 92px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), size * 0.5, size * 0.52);

    if (num === 6 || num === 9) {
      ctx.fillStyle = borderHex;
      ctx.fillRect(size * 0.5 - 24, size * 0.5 + 46, 48, 7);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  function createD100FaceTexture(num, isHighlight) {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    const cx = size * 0.5;
    const cy = size * 0.5;
    const r = size * 0.47;

    // Hexagonal Zocchihedron facet plate
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();

    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    if (isHighlight) {
      grad.addColorStop(0, '#5a1e8f');
      grad.addColorStop(0.55, '#341054');
      grad.addColorStop(1, '#1a062b');
    } else {
      grad.addColorStop(0, '#2a1142');
      grad.addColorStop(0.65, '#190929');
      grad.addColorStop(1, '#0d0417');
    }
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.lineWidth = isHighlight ? 6 : 3.5;
    ctx.strokeStyle = isHighlight ? '#ffe96b' : 'rgba(255, 215, 0, 0.72)';
    ctx.stroke();

    const s = String(num);
    const fontSize = s.length >= 3 ? 40 : s.length === 2 ? 48 : 54;
    ctx.fillStyle = isHighlight ? '#ffffff' : '#fff4c2';
    ctx.shadowColor = isHighlight ? 'rgba(255, 215, 0, 0.95)' : 'rgba(255, 215, 0, 0.55)';
    ctx.shadowBlur = isHighlight ? 12 : 5;
    ctx.font = '800 ' + fontSize + 'px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, cx, cy + 2);
    ctx.shadowBlur = 0;

    if (num === 6 || num === 9) {
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(cx - 12, cy + 25, 24, 4);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  function createD20Engine(options) {
    const arenaEl = options.arenaEl;
    const canvasEl = options.canvasEl;
    const onChargeChange = options.onChargeChange || function () {};
    const onBounce = options.onBounce || function () {};
    const onStatus = options.onStatus || function () {};
    const onRollStart = options.onRollStart || function () {};
    const onRollEnd = options.onRollEnd || function () {};
    const canInteract = options.canInteract || function () { return true; };

    let palette = THEME_PALETTES[options.theme] || THEME_PALETTES.volt;
    let currentSkin = options.skin || 'default';
    let width = arenaEl.clientWidth || 360;
    let height = arenaEl.clientHeight || 274;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(palette.bg);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0, 10.5);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: false });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
    } catch (e) {
      return createFallback2DEngine(options);
    }

    const ambient = new THREE.AmbientLight(0xdce8f2, 0.56);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.18);
    keyLight.position.set(4.5, 6.5, 9.2);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.72);
    rimLight.position.set(-5.5, -4.5, 5.5);
    scene.add(rimLight);
    const topGlintLight = new THREE.PointLight(0xc6ff00, 0.52, 24);
    topGlintLight.position.set(0.5, 3.8, 6.8);
    scene.add(topGlintLight);

    const RADIUS = 1.15;
    const geom = new THREE.IcosahedronGeometry(RADIUS, 0);
    const nonIndexed = geom.index ? geom.toNonIndexed() : geom;
    const pos = nonIndexed.attributes.position;
    const faceCount = pos.count / 3;
    const uvs = new Float32Array(pos.count * 2);
    const faceQuats = {};
    const faceNormals = {};

    nonIndexed.clearGroups();
    const materials = [];

    const v0 = new THREE.Vector3();
    const v1 = new THREE.Vector3();
    const v2 = new THREE.Vector3();
    const e1 = new THREE.Vector3();
    const e2 = new THREE.Vector3();
    const normal = new THREE.Vector3();
    const upLocal = new THREE.Vector3();
    const rightLocal = new THREE.Vector3();
    const midBase = new THREE.Vector3();

    for (let i = 0; i < faceCount; i++) {
      const faceNum = i + 1;
      v0.fromBufferAttribute(pos, i * 3 + 0);
      v1.fromBufferAttribute(pos, i * 3 + 1);
      v2.fromBufferAttribute(pos, i * 3 + 2);

      uvs[(i * 3 + 0) * 2 + 0] = 0.5;
      uvs[(i * 3 + 0) * 2 + 1] = 0.94;
      uvs[(i * 3 + 1) * 2 + 0] = 0.06;
      uvs[(i * 3 + 1) * 2 + 1] = 0.14;
      uvs[(i * 3 + 2) * 2 + 0] = 0.94;
      uvs[(i * 3 + 2) * 2 + 1] = 0.14;

      e1.subVectors(v1, v0);
      e2.subVectors(v2, v0);
      normal.crossVectors(e1, e2).normalize();
      faceNormals[faceNum] = normal.clone();

      midBase.addVectors(v1, v2).multiplyScalar(0.5);
      upLocal.subVectors(v0, midBase).normalize();
      rightLocal.crossVectors(upLocal, normal).normalize();
      upLocal.crossVectors(normal, rightLocal).normalize();

      const m = new THREE.Matrix4().makeBasis(rightLocal, upLocal, normal);
      m.transpose();
      faceQuats[faceNum] = new THREE.Quaternion().setFromRotationMatrix(m);

      const tex = createFaceTexture(faceNum, palette, i % 2 === 1, currentSkin);
      materials.push(new THREE.MeshPhongMaterial({ map: tex, shininess: 115, specular: new THREE.Color(0x9ec5dc), emissive: new THREE.Color(0x060b10), emissiveIntensity: 0.25 }));
      nonIndexed.addGroup(i * 3, 3, i);
    }

    nonIndexed.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    nonIndexed.computeVertexNormals();

    const dieMesh = new THREE.Mesh(nonIndexed, materials);
    const edgesGeom = new THREE.EdgesGeometry(nonIndexed, 1);
    const edgesMat = new THREE.LineBasicMaterial({ color: palette.edgeHi, transparent: true, opacity: 0.42 });
    const edgeLines = new THREE.LineSegments(edgesGeom, edgesMat);
    dieMesh.add(edgeLines);

    // Internal holocore icosahedron (visible on Cryo & Glitch skins)
    const innerCoreGeom = new THREE.IcosahedronGeometry(RADIUS * 0.56, 0);
    const innerCoreMat = new THREE.MeshBasicMaterial({ color: 0x7cf3ff, wireframe: true, transparent: true, opacity: 0.65 });
    const innerCoreMesh = new THREE.Mesh(innerCoreGeom, innerCoreMat);
    innerCoreMesh.visible = false;
    dieMesh.add(innerCoreMesh);

    function applySkinVisuals() {
      const isCryo = currentSkin === 'cryo';
      const isObsidian = currentSkin === 'obsidian';
      const isCarbon = currentSkin === 'carbon';
      const isGlitch = currentSkin === 'glitch';

      innerCoreMesh.visible = isCryo || isGlitch;
      innerCoreMat.color.set(isGlitch ? 0xff2a85 : 0x7cf3ff);
      innerCoreMat.opacity = isGlitch ? 0.42 : 0.72;

      if (isCarbon) {
        edgesMat.color.set(0x9aa4b2);
        edgesMat.opacity = 0.72;
      } else if (isCryo) {
        edgesMat.color.set(0x8ae6ff);
        edgesMat.opacity = 0.85;
      } else if (isObsidian) {
        edgesMat.color.set(0xf5c542);
        edgesMat.opacity = 0.85;
      } else if (isGlitch) {
        edgesMat.color.set(0x00f0ff);
        edgesMat.opacity = 0.92;
      } else {
        edgesMat.color.set(palette.edgeHi);
        edgesMat.opacity = 0.42;
      }

      for (let i = 0; i < materials.length; i++) {
        const mat = materials[i];
        const oldMap = mat.map;
        mat.map = createFaceTexture(i + 1, palette, i % 2 === 1, currentSkin);
        mat.transparent = isCryo;
        mat.opacity = isCryo ? 0.80 : 1.0;
        mat.shininess = isObsidian ? 85 : isGlitch ? 70 : isCryo ? 55 : isCarbon ? 28 : 10;
        mat.specular.set(isObsidian ? 0xd4a234 : isCryo ? 0x7cf3ff : isGlitch ? 0xaa66ff : isCarbon ? 0x475569 : 0x111111);
        mat.needsUpdate = true;
        if (oldMap) oldMap.dispose();
      }
    }
    applySkinVisuals();
    scene.add(dieMesh);

    // Authentic 100-facet Zocchihedron 3D D100 (geodesic obsidian-violet core + 100 Fibonacci-sphere hexagonal facets 1..100)
    const d100Radius = RADIUS * 1.04;
    const d100Mesh = new THREE.Group();
    d100Mesh.visible = false;

    const d100CoreGeo = new THREE.IcosahedronGeometry(d100Radius, 2);
    const d100CoreMat = new THREE.MeshPhongMaterial({
      color: 0x160726,
      emissive: 0x1b0730,
      emissiveIntensity: 0.45,
      shininess: 85,
      specular: 0xffd700,
      flatShading: true
    });
    const d100CoreMesh = new THREE.Mesh(d100CoreGeo, d100CoreMat);
    d100Mesh.add(d100CoreMesh);

    const d100EdgeMat = new THREE.LineBasicMaterial({ color: 0xffd700, transparent: true, opacity: 0.42 });
    d100Mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(d100CoreGeo), d100EdgeMat));

    const d100FacetGeo = new THREE.CircleGeometry(d100Radius * 0.215, 6);
    const d100FacetMeshes = {};
    const d100Quats = {};
    const d100Normals = {};
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const worldUp = new THREE.Vector3(0, 1, 0);
    const fallbackUp = new THREE.Vector3(1, 0, 0);

    for (let idx = 0; idx < 100; idx++) {
      const num = idx + 1;
      const y = 1 - ((idx + 0.5) / 100) * 2;
      const radAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * idx;
      const fn = new THREE.Vector3(Math.cos(theta) * radAtY, y, Math.sin(theta) * radAtY).normalize();

      const upRef = Math.abs(fn.dot(worldUp)) > 0.94 ? fallbackUp : worldUp;
      const xAxis = new THREE.Vector3().crossVectors(upRef, fn).normalize();
      const yAxis = new THREE.Vector3().crossVectors(fn, xAxis).normalize();
      const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, fn);
      const localQ = new THREE.Quaternion().setFromRotationMatrix(basis);

      const fMat = new THREE.MeshBasicMaterial({
        map: createD100FaceTexture(num, false),
        transparent: true,
        side: THREE.FrontSide
      });
      const fMesh = new THREE.Mesh(d100FacetGeo, fMat);
      fMesh.position.copy(fn).multiplyScalar(d100Radius * 1.018);
      fMesh.quaternion.copy(localQ);
      fMesh.userData = { num: num, normal: fn.clone(), baseDist: d100Radius * 1.018, highlighted: false };
      d100Mesh.add(fMesh);

      d100FacetMeshes[num] = fMesh;
      d100Normals[num] = fn.clone();
      d100Quats[num] = localQ.clone().conjugate();
    }

    // Focus ring that pops onto the winning 1-100 facet when D100 settles
    const d100FocusRingGeo = new THREE.RingGeometry(d100Radius * 0.25, d100Radius * 0.31, 6);
    const d100FocusRingMat = new THREE.MeshBasicMaterial({
      color: 0xffe96b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.96
    });
    const d100FocusRing = new THREE.Mesh(d100FocusRingGeo, d100FocusRingMat);
    d100FocusRing.visible = false;
    d100Mesh.add(d100FocusRing);

    const d100HaloGeo = new THREE.TorusGeometry(d100Radius * 1.18, 0.036, 10, 56);
    const d100HaloMat = new THREE.MeshBasicMaterial({ color: 0xffd700, transparent: true, opacity: 0.78 });
    const d100HaloMesh = new THREE.Mesh(d100HaloGeo, d100HaloMat);
    d100Mesh.add(d100HaloMesh);
    scene.add(d100Mesh);

    let isD100Form = false;
    let d100LandedValue = 100;
    let d100HighlightedNum = 0;
    let transformT = 0;
    let transformBurstDone = false;
    let transformOnFx = null;

    function getActiveMainMesh() {
      return isD100Form ? d100Mesh : dieMesh;
    }

    function clearD100Highlight() {
      if (d100HighlightedNum && d100FacetMeshes[d100HighlightedNum]) {
        const prev = d100FacetMeshes[d100HighlightedNum];
        prev.scale.setScalar(1);
        prev.position.copy(prev.userData.normal).multiplyScalar(prev.userData.baseDist);
        if (prev.material.map) { try { prev.material.map.dispose(); } catch (e) {} }
        prev.material.map = createD100FaceTexture(d100HighlightedNum, false);
        prev.material.needsUpdate = true;
        prev.userData.highlighted = false;
      }
      d100HighlightedNum = 0;
      d100FocusRing.visible = false;
    }

    function highlightD100Facet(num) {
      clearD100Highlight();
      const target = d100FacetMeshes[num];
      if (!target) return;
      d100HighlightedNum = num;
      target.scale.setScalar(1.48);
      target.position.copy(target.userData.normal).multiplyScalar(d100Radius * 1.065);
      if (target.material.map) { try { target.material.map.dispose(); } catch (e) {} }
      target.material.map = createD100FaceTexture(num, true);
      target.material.needsUpdate = true;
      target.userData.highlighted = true;

      d100FocusRing.position.copy(target.userData.normal).multiplyScalar(d100Radius * 1.072);
      d100FocusRing.quaternion.copy(target.quaternion);
      d100FocusRing.visible = true;
    }

    function transformToD100(onFx) {
      if (isD100Form || mode === 'transforming_d100') return false;
      restoreMainDieIfShattered();
      clearExtraDice();
      clearD100Highlight();
      mode = 'transforming_d100';
      transformT = 0;
      transformBurstDone = false;
      transformOnFx = typeof onFx === 'function' ? onFx : null;
      velX = 0; velY = 0;
      posX = 0; posY = 0;
      dieMesh.position.set(0, 0, 0);
      d100Mesh.position.set(0, 0, 0);
      onStatus('⚡ TRANSFORMANDO D20 EM D100 PRISMÁTICO...');
      return true;
    }

    function revertFromD100() {
      if (!isD100Form && mode !== 'transforming_d100') return;
      clearD100Highlight();
      isD100Form = false;
      d100Mesh.visible = false;
      dieMesh.visible = true;
      dieMesh.scale.setScalar(1);
      if (mode === 'transforming_d100') mode = 'idle';
    }

    // === v3.2.0: Aura de Carga (ao sacudir com dados extras) + Pool 3D de Dados Extras/Inimigos ===
    let pendingExtraCount = 0;
    const chargeGroup = new THREE.Group();
    const chargeRingGeo = new THREE.RingGeometry(RADIUS * 1.18, RADIUS * 1.34, 28);
    const chargeRingMat = new THREE.MeshBasicMaterial({ color: 0xc8ff00, side: THREE.DoubleSide, transparent: true, opacity: 0.78 });
    const chargeRingMesh = new THREE.Mesh(chargeRingGeo, chargeRingMat);
    chargeGroup.add(chargeRingMesh);
    const chargeOrbPips = [];
    const pipGeo = new THREE.OctahedronGeometry(0.11, 0);
    for (let pi = 0; pi < 10; pi++) {
      const pipMat = new THREE.MeshBasicMaterial({ color: pi % 3 === 1 ? 0x4ce8ff : pi % 3 === 2 ? 0xffae2b : 0xc8ff00 });
      const pip = new THREE.Mesh(pipGeo, pipMat);
      pip.visible = false;
      chargeGroup.add(pip);
      chargeOrbPips.push(pip);
    }
    chargeGroup.visible = false;
    scene.add(chargeGroup);

    // Pre-built D6 quaternions so face 1..6 faces camera (+Z)
    // BoxGeometry material order: 0:+X(1), 1:-X(6), 2:+Y(2), 3:-Y(5), 4:+Z(3), 5:-Z(4)
    const d6Quats = {
      1: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0)),
      6: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)),
      2: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)),
      5: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)),
      3: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0)),
      4: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0))
    };

    const extraBodies = [];
    const sparkParticles = [];
    const sparkGeo = new THREE.OctahedronGeometry(0.065, 0);

    function spawnSparks(x, y, colorHex, count) {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 });
        const m = new THREE.Mesh(sparkGeo, mat);
        const a = Math.random() * Math.PI * 2;
        const sp = 2.5 + Math.random() * 6.5;
        m.position.set(x, y, 0.2);
        scene.add(m);
        sparkParticles.push({ mesh: m, mat: mat, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.42 + Math.random() * 0.25, maxLife: 0.65 });
      }
    }

    function clearExtraDice() {
      restoreMainDieIfShattered();
      while (extraBodies.length > 0) {
        const b = extraBodies.pop();
        scene.remove(b.mesh);
        if (b.sprite) scene.remove(b.sprite);
        if (b.disposables) {
          b.disposables.forEach(function (d) { try { d.dispose(); } catch (e) {} });
        }
      }
    }

    function createExtraD20Mesh(scale, bgHex, borderHex, textHex, edgeHex) {
      const mats = [];
      const disposables = [];
      for (let f = 1; f <= 20; f++) {
        const tex = createSimplePolyFaceTexture(f, bgHex, borderHex, textHex, 'tri');
        const mat = new THREE.MeshPhongMaterial({ map: tex, shininess: 14, specular: new THREE.Color(0x222222) });
        mats.push(mat);
        disposables.push(tex, mat);
      }
      const mesh = new THREE.Mesh(nonIndexed, mats);
      const eMat = new THREE.LineBasicMaterial({ color: edgeHex, transparent: true, opacity: 0.72 });
      const eLines = new THREE.LineSegments(edgesGeom, eMat);
      mesh.add(eLines);
      disposables.push(eMat);
      mesh.scale.setScalar(scale);
      return { mesh: mesh, disposables: disposables };
    }

    function createExtraD6Mesh(scale) {
      const geo = new THREE.BoxGeometry(RADIUS * 1.12, RADIUS * 1.12, RADIUS * 1.12);
      const faceOrder = [1, 6, 2, 5, 3, 4];
      const mats = [];
      const disposables = [geo];
      faceOrder.forEach(function (num) {
        const tex = createSimplePolyFaceTexture(num, '#161108', '#ffae2b', '#ffe3a3', 'square');
        const mat = new THREE.MeshPhongMaterial({ map: tex, shininess: 16 });
        mats.push(mat);
        disposables.push(tex, mat);
      });
      const mesh = new THREE.Mesh(geo, mats);
      const eg = new THREE.EdgesGeometry(geo);
      const em = new THREE.LineBasicMaterial({ color: 0xffae2b, transparent: true, opacity: 0.85 });
      mesh.add(new THREE.LineSegments(eg, em));
      disposables.push(eg, em);
      mesh.scale.setScalar(scale);
      return { mesh: mesh, disposables: disposables };
    }

    // Pre-build true face-textured D12 geometry (12 pentagonal faces with baked 1-12 UVs & exact face quaternions)
    const d12Data = (function buildD12Template() {
      const raw = new THREE.DodecahedronGeometry(RADIUS * 0.68, 0);
      const nonIdx = raw.index ? raw.toNonIndexed() : raw;
      const pAttr = nonIdx.attributes.position;
      const triCount = pAttr.count / 3;
      const groupsMap = {};
      const groupKeys = [];

      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
      const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();

      for (let t = 0; t < triCount; t++) {
        a.fromBufferAttribute(pAttr, t * 3);
        b.fromBufferAttribute(pAttr, t * 3 + 1);
        c.fromBufferAttribute(pAttr, t * 3 + 2);
        e1.subVectors(b, a);
        e2.subVectors(c, a);
        n.crossVectors(e1, e2).normalize();
        const key = Math.round(n.x * 10) + ',' + Math.round(n.y * 10) + ',' + Math.round(n.z * 10);
        if (!groupsMap[key]) {
          groupsMap[key] = { normal: n.clone(), tris: [] };
          groupKeys.push(key);
        }
        groupsMap[key].tris.push([a.clone(), b.clone(), c.clone()]);
      }

      const positions = [];
      const uvsArr = [];
      const newGeom = new THREE.BufferGeometry();
      const quats = {};
      const mats = [];

      let vertCursor = 0;
      groupKeys.forEach(function (key, fIdx) {
        const num = fIdx + 1;
        const g = groupsMap[key];
        const fn = g.normal.clone().normalize();
        const centroid = new THREE.Vector3();
        let vCount = 0;
        g.tris.forEach(function (tri) {
          centroid.add(tri[0]).add(tri[1]).add(tri[2]);
          vCount += 3;
        });
        centroid.divideScalar(vCount);

        const refUp = Math.abs(fn.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
        const right = new THREE.Vector3().crossVectors(refUp, fn).normalize();
        const up = new THREE.Vector3().crossVectors(fn, right).normalize();

        let maxR = 0.001;
        g.tris.forEach(function (tri) {
          tri.forEach(function (pt) {
            const rel = new THREE.Vector3().subVectors(pt, centroid);
            const r = Math.hypot(rel.dot(right), rel.dot(up));
            if (r > maxR) maxR = r;
          });
        });

        const startVert = vertCursor;
        g.tris.forEach(function (tri) {
          tri.forEach(function (pt) {
            positions.push(pt.x, pt.y, pt.z);
            const rel = new THREE.Vector3().subVectors(pt, centroid);
            const u = 0.5 + (rel.dot(right) / (maxR * 2.15));
            const v = 0.5 + (rel.dot(up) / (maxR * 2.15));
            uvsArr.push(u, v);
            vertCursor++;
          });
        });
        newGeom.addGroup(startVert, vertCursor - startVert, fIdx);

        const basis = new THREE.Matrix4().makeBasis(right, up, fn);
        quats[num] = new THREE.Quaternion().setFromRotationMatrix(basis).conjugate();
        mats.push(new THREE.MeshPhongMaterial({
          map: createPentagonFaceTexture(num, '#081720', '#4ce8ff', '#e8fcff'),
          shininess: 28,
          specular: 0x336677
        }));
      });

      newGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      newGeom.setAttribute('uv', new THREE.Float32BufferAttribute(uvsArr, 2));
      newGeom.computeVertexNormals();
      const edges = new THREE.EdgesGeometry(newGeom, 12);
      return { geom: newGeom, edges: edges, quats: quats, mats: mats };
    })();

    function createExtraD12Mesh(scale) {
      const mesh = new THREE.Mesh(d12Data.geom, d12Data.mats);
      const em = new THREE.LineBasicMaterial({ color: 0x4ce8ff, transparent: true, opacity: 0.92 });
      mesh.add(new THREE.LineSegments(d12Data.edges, em));
      mesh.scale.setScalar(scale);
      return { mesh: mesh, disposables: [em] };
    }

    function createExtraD100Mesh(scale, value) {
      const geo = new THREE.IcosahedronGeometry(RADIUS * 0.78, 1);
      const mat = new THREE.MeshPhongMaterial({
        color: 0x261238,
        emissive: 0x3b1254,
        specular: 0xffd700,
        shininess: 85,
        flatShading: true
      });
      const mesh = new THREE.Mesh(geo, mat);
      const eg = new THREE.EdgesGeometry(geo);
      const em = new THREE.LineBasicMaterial({ color: 0xffd700, transparent: true, opacity: 0.96 });
      mesh.add(new THREE.LineSegments(eg, em));

      // Glowing golden-violet orbital halo around D100
      const ringGeo = new THREE.TorusGeometry(RADIUS * 0.98, 0.045, 10, 48);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd700, transparent: true, opacity: 0.85 });
      const halo = new THREE.Mesh(ringGeo, ringMat);
      mesh.add(halo);

      // High-contrast crisp number badge for 1-100
      const spTex = createNumberSpriteTexture(value, '#ffd700', '#fff7cc');
      const spMat = new THREE.SpriteMaterial({ map: spTex, transparent: true, opacity: 0.35, depthTest: false, depthWrite: false });
      const sprite = new THREE.Sprite(spMat);
      sprite.renderOrder = 999;
      sprite.scale.set(RADIUS * 1.05, RADIUS * 1.05, 1);
      mesh.scale.setScalar(scale);
      return { mesh: mesh, halo: halo, sprite: sprite, spriteMat: spMat, disposables: [geo, mat, eg, em, ringGeo, ringMat, spTex, spMat] };
    }

    // Visual FX pools: lightning bolts, shockwave rings, shatter shards
    const fxLines = [];
    const fxRings = [];
    const shatterShards = [];
    let arenaFlashT = 0;
    let arenaFlashColor = new THREE.Color(0xff2e55);
    let mainDieShattered = false;

    function restoreMainDieIfShattered() {
      if (mainDieShattered) {
        mainDieShattered = false;
        dieMesh.visible = true;
        dieMesh.scale.setScalar(1);
      }
    }

    function spawnLightningStrike(tx, ty, colorHex) {
      const bolts = 4;
      for (let b = 0; b < bolts; b++) {
        const pts = [];
        const startX = tx + (Math.random() - 0.5) * 2.2;
        const startY = boundY + 1.4;
        const steps = 8;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const jitter = (s === 0 || s === steps) ? 0 : (0.38 * (1 - Math.abs(t - 0.5)));
          pts.push(new THREE.Vector3(
            startX + (tx - startX) * t + (Math.random() - 0.5) * jitter * 2,
            startY + (ty - startY) * t + (Math.random() - 0.5) * jitter,
            0.8 + (1 - t) * 1.4
          ));
        }
        const g = new THREE.BufferGeometry().setFromPoints(pts);
        const m = new THREE.LineBasicMaterial({
          color: b === 0 ? 0xffffff : colorHex,
          transparent: true,
          opacity: 1
        });
        const line = new THREE.Line(g, m);
        scene.add(line);
        fxLines.push({ line: line, geo: g, mat: m, life: 0.42 + b * 0.05, maxLife: 0.42 + b * 0.05 });
      }
    }

    function spawnShockwaveRing(tx, ty, colorHex, maxScale) {
      const rg = new THREE.RingGeometry(0.18, 0.34, 36);
      const rm = new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.95 });
      const ring = new THREE.Mesh(rg, rm);
      ring.position.set(tx, ty, 0.25);
      scene.add(ring);
      fxRings.push({ mesh: ring, geo: rg, mat: rm, life: 0.52, maxLife: 0.52, maxScale: maxScale || 5.2 });
    }

    function spawnShatterExplosion(tx, ty, primaryHex, accentHex, count) {
      const n = count || 22;
      spawnShockwaveRing(tx, ty, primaryHex, 4.4);
      spawnSparks(tx, ty, accentHex, 26);
      for (let i = 0; i < n; i++) {
        const sg = new THREE.TetrahedronGeometry(0.14 + Math.random() * 0.16, 0);
        const sm = new THREE.MeshPhongMaterial({
          color: i % 3 === 0 ? accentHex : primaryHex,
          emissive: primaryHex,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 1,
          flatShading: true
        });
        const smesh = new THREE.Mesh(sg, sm);
        smesh.position.set(tx + (Math.random() - 0.5) * 0.35, ty + (Math.random() - 0.5) * 0.35, 0.25 + Math.random() * 0.3);
        scene.add(smesh);
        const ang = Math.random() * Math.PI * 2;
        const spd = 3.6 + Math.random() * 6.8;
        shatterShards.push({
          mesh: smesh,
          geo: sg,
          mat: sm,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          vz: 1.5 + Math.random() * 3.8,
          rx: (Math.random() - 0.5) * 16,
          ry: (Math.random() - 0.5) * 16,
          rz: (Math.random() - 0.5) * 16,
          life: 0.78 + Math.random() * 0.35,
          maxLife: 1.05
        });
      }
    }

    function spawnExtraDice(items) {
      restoreMainDieIfShattered();
      clearExtraDice();
      if (!items || !items.length) return;
      const hasD100 = items.some(function (it) { return it.kind === 'd100'; });
      spawnSparks(posX, posY, hasD100 ? 0xffd700 : 0xc8ff00, Math.min(28, 8 + items.length * 3));
      if (hasD100) {
        spawnShockwaveRing(posX, posY, 0xffd700, 4.8);
        arenaFlashColor.setHex(0xffd700);
        arenaFlashT = 0.22;
      }
      const total = items.length;
      updateArenaScaleForDice(Math.max(pendingExtraCount, total));
      items.forEach(function (it, idx) {
        const kind = it.kind || 'd20';
        const maxFace = kind === 'd6' ? 6 : kind === 'd12' ? 12 : kind === 'd100' ? 100 : 20;
        const val = Math.max(1, Math.min(maxFace, Number(it.value) || 1));
        let created;
        let radius = RADIUS * 0.62;
        let targetQ = faceQuats[1].clone();
        if (kind === 'd6') {
          created = createExtraD6Mesh(0.76);
          radius = RADIUS * 0.52;
          targetQ = (d6Quats[val] || d6Quats[1]).clone();
        } else if (kind === 'd12') {
          created = createExtraD12Mesh(0.86);
          radius = RADIUS * 0.58;
          targetQ = (d12Data.quats[val] || d12Data.quats[1]).clone();
        } else if (kind === 'd100') {
          created = createExtraD100Mesh(0.95, val);
          radius = RADIUS * 0.80;
          targetQ = new THREE.Quaternion();
        } else {
          created = createExtraD20Mesh(0.62, '#0b1408', '#c8ff00', '#ecff9e', 0xc8ff00);
          radius = RADIUS * 0.62;
          targetQ = (faceQuats[val] || faceQuats[20]).clone();
        }
        const angle = (idx / Math.max(1, total)) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
        const speed = kind === 'd100' ? (5.5 + Math.random() * 3.0) : (7.0 + Math.random() * 6.5);
        const startX = Math.max(-boundX * 0.85, Math.min(boundX * 0.85, posX + Math.cos(angle) * 0.35));
        const startY = Math.max(-boundY * 0.85, Math.min(boundY * 0.85, posY + Math.sin(angle) * 0.35));
        created.mesh.position.set(startX, startY, kind === 'd100' ? 0.35 : 0.15);
        scene.add(created.mesh);
        if (created.sprite) {
          created.sprite.position.set(startX, startY, 0.85);
          scene.add(created.sprite);
        }
        extraBodies.push({
          kind: kind,
          mesh: created.mesh,
          halo: created.halo || null,
          sprite: created.sprite || null,
          spriteMat: created.spriteMat || null,
          disposables: created.disposables,
          radius: radius,
          x: startX,
          y: startY,
          z: kind === 'd100' ? 0.35 : 0.15,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          ax: (Math.random() > 0.5 ? 1 : -1) * (9 + Math.random() * 10),
          ay: (Math.random() > 0.5 ? 1 : -1) * (9 + Math.random() * 10),
          az: (Math.random() - 0.5) * 10,
          hopT: 0,
          throwT: 0,
          state: 'throwing',
          settleT: 0,
          targetQ: targetQ,
          sparkColor: kind === 'd6' ? 0xffae2b : kind === 'd12' ? 0x4ce8ff : kind === 'd100' ? 0xffd700 : 0xc8ff00
        });
      });
    }

    function spawnEnemyDie(enemyKind, value, duelOpts) {
      restoreMainDieIfShattered();
      const opts = duelOpts || {};
      const val = Math.max(1, Math.min(20, Number(value) || 10));
      const isCompiler = enemyKind === 'compiler';
      const impactColor = isCompiler ? 0xc084fc : 0xff2e55;
      const created = createExtraD20Mesh(
        0.88,
        '#1b0509',
        isCompiler ? '#9dff2b' : '#ff2e55',
        '#ffffff',
        isCompiler ? 0x9dff2b : 0xff2e55
      );
      const impactX = boundX * 0.38;
      const impactY = 0.05;

      // Explosive lightning strike + shockwave + red arena flash!
      spawnLightningStrike(impactX, impactY, impactColor);
      spawnShockwaveRing(impactX, impactY, impactColor, 6.2);
      spawnSparks(impactX, impactY, impactColor, 28);
      arenaFlashColor.setHex(impactColor);
      arenaFlashT = 0.36;
      if (typeof opts.onImpact === 'function') { try { opts.onImpact(); } catch (e) {} }

      // Blast ALL player extra dice violently OFF the table!
      for (let i = 0; i < extraBodies.length; i++) {
        const eb = extraBodies[i];
        if (eb.kind === 'enemy') continue;
        const dx = eb.x - impactX;
        const dy = eb.y - impactY;
        const dist = Math.hypot(dx, dy) || 0.1;
        const nx = dx / dist;
        const ny = dy / dist;
        eb.state = 'blasted_out';
        eb.vx = nx * (15 + Math.random() * 8) - 4.5;
        eb.vy = ny * (15 + Math.random() * 8);
        eb.ax = (Math.random() > 0.5 ? 1 : -1) * 22;
        eb.ay = (Math.random() > 0.5 ? 1 : -1) * 22;
        eb.blastLife = 0.65;
      }

      // Shove main player D20 smoothly to the left side for face-off comparison
      posX = Math.max(-boundX * 0.52, Math.min(-boundX * 0.32, posX - 0.65));
      posY = 0;
      dieMesh.position.set(posX, posY, 0);
      d100Mesh.position.set(posX, posY, 0);

      created.mesh.position.set(impactX, impactY, 3.8);
      scene.add(created.mesh);
      extraBodies.push({
        kind: 'enemy',
        enemyKind: enemyKind,
        mesh: created.mesh,
        halo: null,
        sprite: null,
        spriteMat: null,
        disposables: created.disposables,
        radius: RADIUS * 0.88,
        x: impactX,
        y: impactY,
        z: 3.8,
        vx: (Math.random() - 0.5) * 2.2,
        vy: (Math.random() - 0.5) * 2.2,
        ax: (Math.random() > 0.5 ? 1 : -1) * 16,
        ay: (Math.random() > 0.5 ? 1 : -1) * 16,
        az: (Math.random() - 0.5) * 11,
        hopT: 0,
        state: 'throwing',
        settleT: 0,
        targetQ: (faceQuats[val] || faceQuats[10]).clone(),
        sparkColor: impactColor,
        duelPlayerWon: typeof opts.playerWon === 'boolean' ? opts.playerWon : null,
        onShatter: typeof opts.onShatter === 'function' ? opts.onShatter : null,
        duelHoldT: 0
      });
    }

    let boundX = 2.6;
    let boundY = 1.9;
    const MAX_CHARGE = 1.0;
    const MAX_SPEED = 24.0;
    let mode = 'idle';
    let posX = 0, posY = 0;
    let velX = 0, velY = 0;
    let angX = 0, angY = 0, angZ = 0;
    let charge = 0;
    let bounceCount = 0;
    let landedFace = 20;
    let targetQuat = faceQuats[20].clone();
    let pointerActive = false;
    let pointerId = null;
    let lastPx = 0, lastPy = 0, lastPt = 0;
    let smoothVx = 0, smoothVy = 0;
    let totalDragDist = 0;
    let lastShakeTick = 0;
    let settleTimer = 0;

    function playDurandalWipe3D(intercepted, autoRestoreMs) {
      restoreMainDieIfShattered();
      const isDeflected = !!intercepted;
      const c1 = isDeflected ? 0x38bdf8 : 0xc6ff00;
      const c2 = isDeflected ? 0xffd700 : 0xff2a55;
      // Phase 1: Converging orbital lightning + charge shockwaves
      spawnLightningStrike(posX, posY, c1);
      spawnLightningStrike(posX + 0.45, posY + 0.35, c2);
      spawnLightningStrike(posX - 0.45, posY - 0.35, c2);
      spawnShockwaveRing(posX, posY, c1, 7.2);
      spawnSparks(posX, posY, c1, 34);
      arenaFlashColor.setHex(c1);
      arenaFlashT = 0.48;

      setTimeout(function () {
        spawnLightningStrike(posX, posY, c2);
        spawnShockwaveRing(posX, posY, c2, 8.5);
        spawnSparks(posX, posY, c2, 42);
        arenaFlashColor.setHex(c2);
        arenaFlashT = 0.55;
        if (!isDeflected) {
          spawnShatterExplosion(posX, posY, 0xc6ff00, 0xff2a55, 34);
          mainDieShattered = true;
          dieMesh.visible = false;
          if (autoRestoreMs && autoRestoreMs > 0) {
            setTimeout(function () { restoreMainDieIfShattered(); }, autoRestoreMs);
          }
        } else {
          spawnShockwaveRing(posX, posY, 0x38bdf8, 6.4);
          spawnShockwaveRing(posX, posY, 0xffd700, 5.2);
        }
      }, 620);
    }

    function spawnDualEnemyDice(enemyKind, val1, val2, duelOpts) {
      restoreMainDieIfShattered();
      const opts = duelOpts || {};
      const v1 = Math.max(1, Math.min(20, Number(val1) || 12));
      const v2 = Math.max(1, Math.min(20, Number(val2) || 14));
      const isDurandal = enemyKind === 'durandal';
      const impactColor = isDurandal ? 0xc6ff00 : 0xff2a55;
      updateArenaScaleForDice(Math.max(pendingExtraCount, 5));

      const coords = [
        { x: boundX * 0.42, y: boundY * 0.34, v: v1 },
        { x: boundX * 0.42, y: -boundY * 0.34, v: v2 }
      ];
      spawnLightningStrike(boundX * 0.35, 0, impactColor);
      spawnShockwaveRing(boundX * 0.35, 0, impactColor, 6.8);
      spawnSparks(boundX * 0.35, 0, impactColor, 34);
      arenaFlashColor.setHex(impactColor);
      arenaFlashT = 0.40;
      if (typeof opts.onImpact === 'function') { try { opts.onImpact(); } catch (e) {} }

      posX = Math.max(-boundX * 0.55, Math.min(-boundX * 0.32, posX - 0.55));
      posY = 0;
      dieMesh.position.set(posX, posY, 0);

      coords.forEach(function (pt, idx) {
        const created = createExtraD20Mesh(
          0.84,
          isDurandal ? '#090d07' : '#1b0509',
          isDurandal ? '#c6ff00' : '#ff2e55',
          '#ffffff',
          impactColor
        );
        created.mesh.position.set(pt.x, pt.y, 4.4 + idx * 0.6);
        scene.add(created.mesh);
        extraBodies.push({
          kind: 'enemy',
          mesh: created.mesh,
          halo: null,
          sprite: null,
          spriteMat: null,
          disposables: created.disposables,
          radius: RADIUS * 0.84,
          x: pt.x,
          y: pt.y,
          z: 4.4 + idx * 0.6,
          vx: (Math.random() - 0.5) * 1.4,
          vy: (Math.random() - 0.5) * 1.4,
          ax: (idx === 0 ? 1 : -1) * 13,
          ay: (idx === 0 ? -1 : 1) * 12,
          az: 5,
          hopT: 0,
          throwT: 0,
          state: 'throwing',
          settleT: 0,
          targetQ: (faceQuats[pt.v] || faceQuats[15]).clone(),
          sparkColor: impactColor,
          duelPlayerWon: (idx === 0 && typeof opts.playerWon === 'boolean') ? opts.playerWon : null,
          onShatter: (idx === 0 && typeof opts.onShatter === 'function') ? opts.onShatter : null
        });
      });
    }

    const BASE_CAM_Z = camera.position.z || 6.8;
    let targetCamZ = BASE_CAM_Z;
    let lastArenaTier = 0;

    function updateArenaScaleForDice(extraCount) {
      const n = Math.max(0, Number(extraCount) || 0);
      let tier = 0;
      let targetH = '';
      let zMul = 1.0;
      if (n >= 12) { tier = 3; targetH = '430px'; zMul = 1.66; }
      else if (n >= 7) { tier = 2; targetH = '376px'; zMul = 1.44; }
      else if (n >= 3) { tier = 1; targetH = '324px'; zMul = 1.24; }
      targetCamZ = BASE_CAM_Z * zMul;
      if (tier !== lastArenaTier) {
        lastArenaTier = tier;
        arenaEl.style.transition = 'height 0.28s ease';
        arenaEl.style.height = targetH;
        arenaEl.classList.toggle('arena-expanded', tier >= 1);
        setTimeout(updateBounds, 60);
        setTimeout(updateBounds, 300);
      }
    }

    function updateBounds() {
      width = arenaEl.clientWidth || 360;
      height = arenaEl.clientHeight || 274;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);

      const vFovRad = (camera.fov * Math.PI) / 180;
      const halfH = Math.tan(vFovRad / 2) * camera.position.z;
      const halfW = halfH * camera.aspect;
      boundX = Math.max(0.8, halfW - RADIUS * 1.06);
      boundY = Math.max(0.6, halfH - RADIUS * 1.06);
      posX = Math.max(-boundX, Math.min(boundX, posX));
      posY = Math.max(-boundY, Math.min(boundY, posY));
    }

    updateBounds();
    dieMesh.quaternion.copy(faceQuats[20]);

    function detectFrontFace() {
      let bestFace = 1;
      let bestZ = -Infinity;
      const tmp = new THREE.Vector3();
      for (let f = 1; f <= 20; f++) {
        tmp.copy(faceNormals[f]).applyQuaternion(dieMesh.quaternion);
        if (tmp.z > bestZ) {
          bestZ = tmp.z;
          bestFace = f;
        }
      }
      return bestFace;
    }

    function screenToWorld(clientX, clientY) {
      const rect = arenaEl.getBoundingClientRect();
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
      const vFovRad = (camera.fov * Math.PI) / 180;
      const halfH = Math.tan(vFovRad / 2) * camera.position.z;
      const halfW = halfH * camera.aspect;
      return {
        x: Math.max(-boundX, Math.min(boundX, nx * halfW)),
        y: Math.max(-boundY, Math.min(boundY, ny * halfH))
      };
    }

    function launchThrow(vx, vy, energy) {
      if (mode === 'throwing' || mode === 'settling' || mode === 'transforming_d100') return;
      if (!canInteract()) return;

      bounceCount = 0;
      settleTimer = 0;
      clearExtraDice();
      if (isD100Form) clearD100Highlight();
      mode = 'throwing';

      const clampedEnergy = Math.max(0.24, Math.min(MAX_CHARGE, energy));
      let speed = Math.hypot(vx, vy);
      let dirX = vx, dirY = vy;
      if (speed < 1.5) {
        const angle = Math.random() * Math.PI * 2;
        dirX = Math.cos(angle);
        dirY = Math.sin(angle);
        speed = 7.5 + clampedEnergy * 11.5;
      } else {
        dirX /= speed;
        dirY /= speed;
        speed = Math.min(MAX_SPEED, Math.max(6.5, speed * (0.85 + clampedEnergy * 0.75)));
      }

      velX = dirX * speed;
      velY = dirY * speed;

      const spinBoost = 6.0 + clampedEnergy * 12.5;
      angX = (Math.random() > 0.5 ? 1 : -1) * (spinBoost * (0.7 + Math.random() * 0.5));
      angY = (Math.random() > 0.5 ? 1 : -1) * (spinBoost * (0.7 + Math.random() * 0.5));
      angZ = (Math.random() - 0.5) * spinBoost;

      onRollStart(clampedEnergy);
      onStatus('EXECUTANDO ROLAGEM...');
    }

    arenaEl.addEventListener('pointerdown', function (e) {
      if (mode === 'throwing' || mode === 'settling' || mode === 'transforming_d100') return;
      if (!canInteract()) return;
      pointerActive = true;
      pointerId = e.pointerId;
      arenaEl.setPointerCapture(pointerId);
      arenaEl.classList.add('dragging');
      clearExtraDice();
      if (isD100Form) clearD100Highlight();
      mode = 'dragging';
      charge = 0.08;
      totalDragDist = 0;
      smoothVx = 0;
      smoothVy = 0;
      const w = screenToWorld(e.clientX, e.clientY);
      posX = w.x;
      posY = w.y;
      lastPx = w.x;
      lastPy = w.y;
      lastPt = performance.now();
      onChargeChange(charge);
      onStatus('CARREGANDO IMPULSO — SOLTE P/ LANÇAR');
    });

    arenaEl.addEventListener('pointermove', function (e) {
      if (!pointerActive || e.pointerId !== pointerId) return;
      const now = performance.now();
      const dt = Math.max(0.008, (now - lastPt) / 1000);
      const w = screenToWorld(e.clientX, e.clientY);
      const dx = w.x - lastPx;
      const dy = w.y - lastPy;
      const dist = Math.hypot(dx, dy);

      posX = w.x;
      posY = w.y;
      totalDragDist += dist;

      charge = Math.min(MAX_CHARGE, charge + dist * 0.085);
      onChargeChange(charge);

      if (isD100Form) {
        eulerDelta.set(-dy * 1.35, dx * 1.35, (dx - dy) * 0.25);
        qDelta.setFromEuler(eulerDelta);
        d100Mesh.quaternion.premultiply(qDelta);
      } else {
        dieMesh.rotation.y += dx * 1.15;
        dieMesh.rotation.x -= dy * 1.15;
      }

      if (dist > 0.16 && now - lastShakeTick > 85) {
        lastShakeTick = now;
        if (isD100Form) spawnSparks(posX, posY, 0xffd700, 4);
        onBounce(0, true);
      }

      const instVx = dx / dt;
      const instVy = dy / dt;
      smoothVx = smoothVx * 0.55 + instVx * 0.45;
      smoothVy = smoothVy * 0.55 + instVy * 0.45;

      lastPx = w.x;
      lastPy = w.y;
      lastPt = now;
    });

    function handlePointerUp(e) {
      if (!pointerActive || e.pointerId !== pointerId) return;
      pointerActive = false;
      try { arenaEl.releasePointerCapture(pointerId); } catch (err) {}
      arenaEl.classList.remove('dragging');
      const finalCharge = charge;
      if (totalDragDist < 0.18) {
        launchThrow(0, 0, 0.42);
      } else {
        launchThrow(smoothVx, smoothVy, finalCharge);
      }
    }

    arenaEl.addEventListener('pointerup', handlePointerUp);
    arenaEl.addEventListener('pointercancel', handlePointerUp);

    let lastFrame = performance.now();
    const qDelta = new THREE.Quaternion();
    const eulerDelta = new THREE.Euler();

    function animate(now) {
      requestAnimationFrame(animate);
      const dt = Math.min(0.035, (now - lastFrame) / 1000);
      lastFrame = now;

      if (Math.abs(camera.position.z - targetCamZ) > 0.015) {
        camera.position.z += (targetCamZ - camera.position.z) * Math.min(1, dt * 6.5);
        const vFovRad = (camera.fov * Math.PI) / 180;
        const halfH = Math.tan(vFovRad / 2) * camera.position.z;
        const halfW = halfH * camera.aspect;
        boundX = Math.max(0.8, halfW - RADIUS * 1.04);
        boundY = Math.max(0.6, halfH - RADIUS * 1.04);
      }

      if (mode === 'dragging') {
        charge = Math.max(0.08, charge - dt * 0.14);
        onChargeChange(charge);
      } else if (mode === 'throwing') {
        posX += velX * dt;
        posY += velY * dt;

        let hit = false;
        if (posX > boundX) {
          posX = boundX;
          velX = -Math.abs(velX) * 0.78;
          angY = -angY * 0.85 + (Math.random() - 0.5) * 4;
          hit = true;
        } else if (posX < -boundX) {
          posX = -boundX;
          velX = Math.abs(velX) * 0.78;
          angY = -angY * 0.85 + (Math.random() - 0.5) * 4;
          hit = true;
        }

        if (posY > boundY) {
          posY = boundY;
          velY = -Math.abs(velY) * 0.78;
          angX = -angX * 0.85 + (Math.random() - 0.5) * 4;
          hit = true;
        } else if (posY < -boundY) {
          posY = -boundY;
          velY = Math.abs(velY) * 0.78;
          angX = -angX * 0.85 + (Math.random() - 0.5) * 4;
          hit = true;
        }

        if (hit) {
          bounceCount++;
          arenaEl.classList.add('wall-hit');
          setTimeout(function () { arenaEl.classList.remove('wall-hit'); }, 110);
          onBounce(bounceCount, false);
        }

        const linDamp = Math.pow(0.24, dt);
        const angDamp = Math.pow(0.32, dt);
        velX *= linDamp;
        velY *= linDamp;
        angX *= angDamp;
        angY *= angDamp;
        angZ *= angDamp;

        eulerDelta.set(angX * dt, angY * dt, angZ * dt);
        qDelta.setFromEuler(eulerDelta);
        getActiveMainMesh().quaternion.premultiply(qDelta);
        if (isD100Form && hit) spawnSparks(posX, posY, 0xffd700, 10);

        charge = Math.max(0, charge - dt * 0.9);
        onChargeChange(charge);

        const speed = Math.hypot(velX, velY);
        const spin = Math.hypot(angX, angY, angZ);
        if (speed < 0.75 && spin < 2.2) {
          if (isD100Form) {
            d100LandedValue = 1 + Math.floor(Math.random() * 100);
            targetQuat = d100Quats[d100LandedValue].clone();
            highlightD100Facet(d100LandedValue);
            spawnSparks(posX, posY, 0xffd700, 22);
          } else {
            landedFace = detectFrontFace();
            targetQuat = faceQuats[landedFace].clone();
          }
          velX = 0;
          velY = 0;
          mode = 'settling';
          settleTimer = 0;
        }
      } else if (mode === 'transforming_d100') {
        transformT += dt;
        if (transformT < 0.38) {
          const p = transformT / 0.38;
          dieMesh.visible = true;
          d100Mesh.visible = false;
          dieMesh.rotation.x += dt * (10 + p * 26);
          dieMesh.rotation.y += dt * (12 + p * 30);
          const sc = Math.max(0.15, 1 - p * 0.78);
          dieMesh.scale.setScalar(sc);
          if (Math.random() < 0.45) spawnSparks(0, 0, 0xffd700, 3);
        } else {
          if (!transformBurstDone) {
            transformBurstDone = true;
            isD100Form = true;
            dieMesh.visible = false;
            dieMesh.scale.setScalar(1);
            d100Mesh.visible = true;
            d100Mesh.quaternion.copy(d100Quats[100]);
            highlightD100Facet(100);
            spawnLightningStrike(0, 0, 0xffd700);
            spawnShockwaveRing(0, 0, 0xffd700, 5.8);
            spawnSparks(0, 0, 0xffd700, 34);
            arenaFlashColor.setHex(0xffd700);
            arenaFlashT = 0.32;
            if (transformOnFx) { try { transformOnFx(); } catch (e) {} }
          }
          const p2 = Math.min(1, (transformT - 0.38) / 0.38);
          const easeOut = 1 - Math.pow(1 - p2, 3);
          const overshoot = 1.0 + Math.sin(p2 * Math.PI) * 0.18;
          d100Mesh.scale.setScalar(0.22 + easeOut * (overshoot - 0.22));
          d100HaloMesh.rotation.z += dt * 7.5;
          if (p2 >= 1) {
            d100Mesh.scale.setScalar(1.0);
            mode = 'idle';
            onStatus('⚡ D100 PRISMÁTICO PRONTO — ARRASTE E JOGUE!');
          }
        }
      } else if (mode === 'settling') {
        settleTimer += dt;
        const activeM = getActiveMainMesh();
        activeM.quaternion.slerp(targetQuat, Math.min(1, dt * 11.0));
        const angleDiff = activeM.quaternion.angleTo(targetQuat);
        if (angleDiff < 0.015 || settleTimer > 0.65) {
          activeM.quaternion.copy(targetQuat);
          mode = 'idle';
          charge = 0;
          onChargeChange(0);
          if (isD100Form) {
            onRollEnd(d100LandedValue, bounceCount, { isD100: true });
          } else {
            onRollEnd(landedFace, bounceCount, { isD100: false });
          }
        }
      }

      if (innerCoreMesh.visible) {
        innerCoreMesh.rotation.y += dt * 1.15;
        innerCoreMesh.rotation.x -= dt * 0.75;
      }
      if (currentSkin === 'glitch') {
        const hue = ((now * 0.00018) % 1);
        edgesMat.color.setHSL(hue, 0.95, 0.60);
      }
      dieMesh.position.set(posX, posY, 0);
      d100Mesh.position.set(posX, posY, 0);
      if (d100Mesh.visible) {
        d100HaloMesh.rotation.z += dt * (mode === 'dragging' ? 5.2 : 2.1);
        d100HaloMesh.rotation.x = Math.sin(now * 0.0025) * 0.35;
        if (d100FocusRing.visible) {
          const fp = 1 + Math.sin(now * 0.009) * 0.06;
          d100FocusRing.scale.setScalar(fp);
        }
      }

      // Animate Charge Aura when shaking with accumulated extra dice or D100 form
      if (mode === 'dragging' && (pendingExtraCount > 0 || isD100Form)) {
        chargeRingMat.color.setHex(isD100Form ? 0xffd700 : 0xc8ff00);
        chargeGroup.visible = true;
        chargeGroup.position.set(posX, posY, -0.15);
        const pulse = 1 + Math.sin(now * 0.018) * 0.08 + charge * 0.32;
        chargeRingMesh.scale.setScalar(pulse);
        chargeRingMesh.rotation.z += dt * (2.5 + charge * 6.5);
        const showPips = Math.min(chargeOrbPips.length, pendingExtraCount);
        for (let pi = 0; pi < chargeOrbPips.length; pi++) {
          const pip = chargeOrbPips[pi];
          pip.visible = pi < showPips;
          if (pip.visible) {
            const a = (now * 0.0045 * (1 + charge * 1.4)) + (pi / showPips) * Math.PI * 2;
            const rr = RADIUS * (1.26 + charge * 0.28);
            pip.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0.22);
            pip.rotation.x += dt * 5;
            pip.rotation.y += dt * 4;
          }
        }
      } else {
        chargeGroup.visible = false;
      }

      // Animate Chaotic 3D Extra Dice & Enemy Dice + Die-to-Die Collisions
      for (let bi = extraBodies.length - 1; bi >= 0; bi--) {
        const b = extraBodies[bi];
        if (b.state === 'throwing') {
          b.hopT += dt * 3.8;
          b.throwT = (b.throwT || 0) + dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          const bx = Math.max(0.5, boundX - b.radius * 0.35);
          const by = Math.max(0.4, boundY - b.radius * 0.35);
          let bounced = false;
          if (b.x > bx) { b.x = bx; b.vx = -Math.abs(b.vx) * 0.76; b.ay = -b.ay * 0.85; bounced = true; }
          else if (b.x < -bx) { b.x = -bx; b.vx = Math.abs(b.vx) * 0.76; b.ay = -b.ay * 0.85; bounced = true; }
          if (b.y > by) { b.y = by; b.vy = -Math.abs(b.vy) * 0.76; b.ax = -b.ax * 0.85; bounced = true; }
          else if (b.y < -by) { b.y = -by; b.vy = Math.abs(b.vy) * 0.76; b.ax = -b.ax * 0.85; bounced = true; }
          if (bounced) spawnSparks(b.x, b.y, b.sparkColor, 4);

          const ld = Math.pow(0.20, dt);
          const ad = Math.pow(0.26, dt);
          b.vx *= ld; b.vy *= ld;
          b.ax *= ad; b.ay *= ad; b.az *= ad;

          eulerDelta.set(b.ax * dt, b.ay * dt, b.az * dt);
          qDelta.setFromEuler(eulerDelta);
          b.mesh.quaternion.premultiply(qDelta);

          if (b.halo) b.halo.rotation.z += dt * 4.2;
          let zPos = Math.max(0, Math.sin(Math.min(Math.PI, b.hopT)) * 0.55);
          if (b.kind === 'enemy' && b.z > 0.1) {
            b.z = Math.max(0.05, b.z - dt * 15.5);
            zPos = b.z;
          }
          b.mesh.position.set(b.x, b.y, zPos);
          if (b.sprite) b.sprite.position.set(b.x, b.y, zPos + 0.85);

          if ((b.throwT > 1.48 || (Math.hypot(b.vx, b.vy) < 0.82 && Math.hypot(b.ax, b.ay, b.az) < 2.6)) && (b.kind !== 'enemy' || b.z <= 0.14)) {
            b.vx = 0; b.vy = 0;
            b.state = 'settling';
            b.settleT = 0;
          }
        } else if (b.state === 'blasted_out') {
          b.blastLife -= dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.mesh.position.set(b.x, b.y, 0.45 + (0.65 - Math.max(0, b.blastLife)) * 1.6);
          b.mesh.rotation.x += b.ax * dt;
          b.mesh.rotation.y += b.ay * dt;
          if (b.sprite) b.sprite.position.set(b.x, b.y, b.mesh.position.z + 0.6);
          if (b.blastLife <= 0) {
            scene.remove(b.mesh);
            if (b.sprite) scene.remove(b.sprite);
            (b.disposables || []).forEach(function (d) { try { d.dispose(); } catch (e) {} });
            extraBodies.splice(bi, 1);
          }
        } else if (b.state === 'settling') {
          b.settleT += dt;
          if (b.halo) b.halo.rotation.z += dt * 2.4;
          if (b.kind !== 'd100') {
            b.mesh.quaternion.slerp(b.targetQ, Math.min(1, dt * 10.5));
          } else if (b.spriteMat) {
            b.spriteMat.opacity = Math.min(1, b.spriteMat.opacity + dt * 4.5);
          }
          b.mesh.position.set(b.x, b.y, 0.05);
          if (b.sprite) b.sprite.position.set(b.x, b.y, 0.88);
          if (b.settleT > 0.55) {
            if (b.kind !== 'd100') b.mesh.quaternion.copy(b.targetQ);
            if (b.spriteMat) b.spriteMat.opacity = 1;
            if (b.kind === 'enemy' && b.duelPlayerWon !== null) {
              b.state = 'duel_hold';
              b.duelHoldT = 0;
            } else {
              b.state = 'idle';
            }
          }
        } else if (b.state === 'duel_hold') {
          b.duelHoldT += dt;
          // Subtle menacing tremble on the losing die right before shatter
          if (b.duelHoldT > 0.68) {
            const shake = 0.065;
            if (b.duelPlayerWon) {
              b.mesh.position.set(b.x + (Math.random() - 0.5) * shake, b.y + (Math.random() - 0.5) * shake, 0.08);
            } else {
              dieMesh.position.set(posX + (Math.random() - 0.5) * shake, posY + (Math.random() - 0.5) * shake, 0.04);
            }
          }
          if (b.duelHoldT >= 1.18) {
            if (b.onShatter) { try { b.onShatter(b.duelPlayerWon); } catch (e) {} }
            if (b.duelPlayerWon) {
              // Enemy die loses -> shatter enemy die!
              spawnShatterExplosion(b.x, b.y, 0xff2e55, 0xc8ff00, 24);
              scene.remove(b.mesh);
              if (b.sprite) scene.remove(b.sprite);
              (b.disposables || []).forEach(function (d) { try { d.dispose(); } catch (e) {} });
              extraBodies.splice(bi, 1);
            } else {
              // Player die loses -> shatter main player die visually!
              dieMesh.position.set(posX, posY, 0);
              spawnShatterExplosion(posX, posY, 0xc8ff00, 0xff2e55, 24);
              mainDieShattered = true;
              dieMesh.visible = false;
              b.state = 'idle';
            }
          }
        } else if (b.state === 'idle' && b.halo) {
          b.halo.rotation.z += dt * 1.4;
        }
      }

      // Clean positional separation (no perpetual velocity jitter/sticking with many dice)
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < extraBodies.length; i++) {
          const a = extraBodies[i];
          if (a.state === 'blasted_out') continue;
          const mdx = a.x - posX, mdy = a.y - posY;
          const mDist = Math.hypot(mdx, mdy) || 0.001;
          const mMin = (RADIUS + a.radius) * 1.04;
          if (mDist < mMin) {
            const nx = mdx / mDist, ny = mdy / mDist;
            const push = (mMin - mDist) * 0.72;
            a.x = Math.max(-boundX, Math.min(boundX, a.x + nx * push));
            a.y = Math.max(-boundY, Math.min(boundY, a.y + ny * push));
            if (pass === 0 && a.state === 'throwing' && (a.throwT || 0) < 0.42) {
              a.vx += nx * 0.55; a.vy += ny * 0.55;
            }
            a.mesh.position.x = a.x; a.mesh.position.y = a.y;
            if (a.sprite) { a.sprite.position.x = a.x; a.sprite.position.y = a.y; }
          }
          for (let j = i + 1; j < extraBodies.length; j++) {
            const b = extraBodies[j];
            if (b.state === 'blasted_out') continue;
            const dx = b.x - a.x, dy = b.y - a.y;
            const dist = Math.hypot(dx, dy) || 0.001;
            const minD = (a.radius + b.radius) * 1.06;
            if (dist < minD) {
              const nx = dx / dist, ny = dy / dist;
              const ov = (minD - dist) * 0.54;
              a.x = Math.max(-boundX, Math.min(boundX, a.x - nx * ov));
              a.y = Math.max(-boundY, Math.min(boundY, a.y - ny * ov));
              b.x = Math.max(-boundX, Math.min(boundX, b.x + nx * ov));
              b.y = Math.max(-boundY, Math.min(boundY, b.y + ny * ov));
              if (pass === 0 && (a.state === 'throwing' || b.state === 'throwing') && Math.max(a.throwT || 0, b.throwT || 0) < 0.42) {
                a.vx -= nx * 0.45; a.vy -= ny * 0.45;
                b.vx += nx * 0.45; b.vy += ny * 0.45;
              }
              a.mesh.position.x = a.x; a.mesh.position.y = a.y;
              b.mesh.position.x = b.x; b.mesh.position.y = b.y;
              if (a.sprite) { a.sprite.position.x = a.x; a.sprite.position.y = a.y; }
              if (b.sprite) { b.sprite.position.x = b.x; b.sprite.position.y = b.y; }
            }
          }
        }
      }

      // Animate 3D sparks
      for (let si = sparkParticles.length - 1; si >= 0; si--) {
        const sp = sparkParticles[si];
        sp.life -= dt;
        if (sp.life <= 0) {
          scene.remove(sp.mesh);
          try { sp.mat.dispose(); } catch (e) {}
          sparkParticles.splice(si, 1);
        } else {
          sp.mesh.position.x += sp.vx * dt;
          sp.mesh.position.y += sp.vy * dt;
          sp.mesh.rotation.z += dt * 8;
          sp.mat.opacity = Math.max(0, sp.life / sp.maxLife);
        }
      }

      // Animate lightning bolts
      for (let li = fxLines.length - 1; li >= 0; li--) {
        const fl = fxLines[li];
        fl.life -= dt;
        if (fl.life <= 0) {
          scene.remove(fl.line);
          try { fl.geo.dispose(); fl.mat.dispose(); } catch (e) {}
          fxLines.splice(li, 1);
        } else {
          fl.mat.opacity = Math.max(0, (fl.life / fl.maxLife) * (0.65 + Math.random() * 0.35));
        }
      }
      // Animate shockwave rings
      for (let ri = fxRings.length - 1; ri >= 0; ri--) {
        const fr = fxRings[ri];
        fr.life -= dt;
        if (fr.life <= 0) {
          scene.remove(fr.mesh);
          try { fr.geo.dispose(); fr.mat.dispose(); } catch (e) {}
          fxRings.splice(ri, 1);
        } else {
          const p = 1 - (fr.life / fr.maxLife);
          fr.mesh.scale.setScalar(1 + p * fr.maxScale);
          fr.mat.opacity = Math.max(0, 1 - p);
        }
      }
      // Animate 3D shatter shards
      for (let hi = shatterShards.length - 1; hi >= 0; hi--) {
        const sh = shatterShards[hi];
        sh.life -= dt;
        if (sh.life <= 0) {
          scene.remove(sh.mesh);
          try { sh.geo.dispose(); sh.mat.dispose(); } catch (e) {}
          shatterShards.splice(hi, 1);
        } else {
          sh.mesh.position.x += sh.vx * dt;
          sh.mesh.position.y += sh.vy * dt;
          sh.mesh.position.z = Math.max(0, sh.mesh.position.z + sh.vz * dt);
          sh.vz -= 9.5 * dt;
          sh.mesh.rotation.x += sh.rx * dt;
          sh.mesh.rotation.y += sh.ry * dt;
          sh.mesh.rotation.z += sh.rz * dt;
          sh.mat.opacity = Math.max(0, sh.life / sh.maxLife);
        }
      }
      // Arena flash decay
      if (arenaFlashT > 0) {
        arenaFlashT = Math.max(0, arenaFlashT - dt);
        const baseBg = new THREE.Color(palette.bg);
        baseBg.lerp(arenaFlashColor, Math.min(0.42, arenaFlashT * 1.1));
        scene.background = baseBg;
        if (arenaFlashT === 0) scene.background = new THREE.Color(palette.bg);
      }

      renderer.render(scene, camera);
    }

    requestAnimationFrame(animate);
    window.addEventListener('resize', updateBounds);

    // Re-render face textures once webfonts finish loading so Barlow Condensed renders crisp on the 3D die
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        applySkinVisuals();
      });
    }

    return {
      triggerRoll: function () {
        launchThrow(0, 0, 0.55 + Math.random() * 0.35);
      },
      showFace: function (num, resetCenter) {
        const n = Math.max(1, Math.min(20, num || 20));
        landedFace = n;
        targetQuat = faceQuats[n].clone();
        if (resetCenter) {
          posX = 0;
          posY = 0;
          dieMesh.position.set(0, 0, 0);
        }
        dieMesh.quaternion.copy(targetQuat);
      },
      setTheme: function (themeKey) {
        palette = THEME_PALETTES[themeKey] || THEME_PALETTES.volt;
        scene.background = new THREE.Color(palette.bg);
        applySkinVisuals();
      },
      setSkin: function (skinKey) {
        currentSkin = skinKey || 'default';
        applySkinVisuals();
      },
      setPendingExtraCount: function (n) {
        pendingExtraCount = Math.max(0, Math.floor(Number(n) || 0));
        updateArenaScaleForDice(Math.max(pendingExtraCount, extraBodies.length));
      },
      spawnExtraDice: spawnExtraDice,
      spawnEnemyDie: spawnEnemyDie,
      spawnDualEnemyDice: spawnDualEnemyDice,
      playDurandalWipe3D: playDurandalWipe3D,
      clearExtraDice: clearExtraDice,
      transformToD100: transformToD100,
      revertFromD100: revertFromD100,
      isD100Active: function () { return isD100Form; },
      isBusy: function () {
        return mode === 'throwing' || mode === 'settling' || mode === 'transforming_d100';
      },
      areAllDiceSettled: function () {
        if (mode !== 'idle') return false;
        if (shatterShards.length > 0 || fxLines.length > 0) return false;
        for (let i = 0; i < extraBodies.length; i++) {
          if (extraBodies[i].state !== 'idle') return false;
        }
        return true;
      }
    };
  }

  function createFallback2DEngine(options) {
    const canvas = options.canvasEl;
    const ctx = canvas.getContext('2d');
    let currentNum = 20;
    function draw() {
      const w = canvas.width = options.arenaEl.clientWidth || 360;
      const h = canvas.height = options.arenaEl.clientHeight || 274;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#c2ff00';
      ctx.font = '800 56px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(currentNum), w / 2, h / 2);
    }
    draw();
    return {
      triggerRoll: function () {
        const n = Math.floor(Math.random() * 20) + 1;
        currentNum = n;
        draw();
        options.onRollEnd && options.onRollEnd(n, 1);
      },
      showFace: function (n) { currentNum = n; draw(); },
      setTheme: function () { draw(); },
      setSkin: function () { draw(); },
      setPendingExtraCount: function () {},
      spawnExtraDice: function () {},
      spawnEnemyDie: function () {},
      spawnDualEnemyDice: function () {},
      playDurandalWipe3D: function () {},
      clearExtraDice: function () {},
      transformToD100: function (cb) { if (cb) cb(); return true; },
      revertFromD100: function () {},
      isD100Active: function () { return false; },
      areAllDiceSettled: function () { return true; },
      isBusy: function () { return false; }
    };
  }

  window.createD20Engine = createD20Engine;
})();
