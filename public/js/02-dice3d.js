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

    const ambient = new THREE.AmbientLight(0xffffff, 0.86);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.3);
    keyLight.position.set(4, 6, 8);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xffffff, 0.14);
    rimLight.position.set(-5, -4, 4);
    scene.add(rimLight);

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
      materials.push(new THREE.MeshPhongMaterial({ map: tex, shininess: 10, specular: new THREE.Color(0x111111) }));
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
      if (mode === 'throwing' || mode === 'settling') return;
      if (!canInteract()) return;

      bounceCount = 0;
      settleTimer = 0;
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
      if (mode === 'throwing' || mode === 'settling') return;
      if (!canInteract()) return;
      pointerActive = true;
      pointerId = e.pointerId;
      arenaEl.setPointerCapture(pointerId);
      arenaEl.classList.add('dragging');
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

      dieMesh.rotation.y += dx * 1.15;
      dieMesh.rotation.x -= dy * 1.15;

      if (dist > 0.16 && now - lastShakeTick > 85) {
        lastShakeTick = now;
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
        dieMesh.quaternion.premultiply(qDelta);

        charge = Math.max(0, charge - dt * 0.9);
        onChargeChange(charge);

        const speed = Math.hypot(velX, velY);
        const spin = Math.hypot(angX, angY, angZ);
        if (speed < 0.75 && spin < 2.2) {
          landedFace = detectFrontFace();
          targetQuat = faceQuats[landedFace].clone();
          velX = 0;
          velY = 0;
          mode = 'settling';
          settleTimer = 0;
        }
      } else if (mode === 'settling') {
        settleTimer += dt;
        dieMesh.quaternion.slerp(targetQuat, Math.min(1, dt * 11.0));
        const angleDiff = dieMesh.quaternion.angleTo(targetQuat);
        if (angleDiff < 0.015 || settleTimer > 0.65) {
          dieMesh.quaternion.copy(targetQuat);
          mode = 'idle';
          charge = 0;
          onChargeChange(0);
          onRollEnd(landedFace, bounceCount);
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
      isBusy: function () {
        return mode === 'throwing' || mode === 'settling';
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
      isBusy: function () { return false; }
    };
  }

  window.createD20Engine = createD20Engine;
})();
