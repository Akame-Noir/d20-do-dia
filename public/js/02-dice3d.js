(function () {
  const THEME_PALETTES = {
    grafite: { bg: 0x14171c, face: '#1c2129', faceAlt: '#171b22', edge: '#3a4250', num: '#eceef2', accent: '#c7b897' },
    ardosia: { bg: 0x151c24, face: '#1e2834', faceAlt: '#18212b', edge: '#3d5064', num: '#edf3f8', accent: '#9bb4c9' },
    areia:   { bg: 0x1b1916, face: '#26221d', faceAlt: '#201d19', edge: '#4a433a', num: '#f2efe9', accent: '#cfb997' },
    papel:   { bg: 0xffffff, face: '#eae7df', faceAlt: '#e1ddd3', edge: '#b5b1a5', num: '#181817', accent: '#3d3b36' }
  };

  function createFaceTexture(num, palette, alt) {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');

    ctx.fillStyle = alt ? palette.faceAlt : palette.face;
    ctx.fillRect(0, 0, size, size);

    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.06);
    ctx.lineTo(size * 0.06, size * 0.86);
    ctx.lineTo(size * 0.94, size * 0.86);
    ctx.closePath();
    ctx.strokeStyle = palette.edge;
    ctx.lineWidth = 4;
    ctx.stroke();

    const isExtreme = (num === 20 || num === 1);
    ctx.fillStyle = isExtreme ? palette.accent : palette.num;
    ctx.font = '600 74px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), size * 0.5, size * 0.585);

    if (num === 6 || num === 9) {
      ctx.fillRect(size * 0.5 - 16, size * 0.725, 32, 4);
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

    let palette = THEME_PALETTES[options.theme] || THEME_PALETTES.grafite;
    let width = arenaEl.clientWidth || 360;
    let height = arenaEl.clientHeight || 278;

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

    const ambient = new THREE.AmbientLight(0xffffff, 0.82);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.34);
    keyLight.position.set(4, 6, 8);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xffffff, 0.16);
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

      const tex = createFaceTexture(faceNum, palette, i % 2 === 1);
      materials.push(new THREE.MeshLambertMaterial({ map: tex }));
      nonIndexed.addGroup(i * 3, 3, i);
    }

    nonIndexed.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    nonIndexed.computeVertexNormals();

    const dieMesh = new THREE.Mesh(nonIndexed, materials);
    const edgesGeom = new THREE.EdgesGeometry(nonIndexed, 1);
    const edgesMat = new THREE.LineBasicMaterial({ color: palette.edge, transparent: true, opacity: 0.7 });
    const edgeLines = new THREE.LineSegments(edgesGeom, edgesMat);
    dieMesh.add(edgeLines);
    scene.add(dieMesh);

    let boundX = 2.6;
    let boundY = 1.9;
    function updateBounds() {
      width = arenaEl.clientWidth || 360;
      height = arenaEl.clientHeight || 278;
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

    const MAX_CHARGE = 1.0;
    const MAX_SPEED = 24.0;
    let mode = 'idle'; // 'idle' | 'dragging' | 'throwing' | 'settling'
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
      onStatus('Rolando...');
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
      onStatus('Sacuda para ganhar força e solte');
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
          // Lock the EXACT face currently facing the camera — never changes number!
          landedFace = detectFrontFace();
          targetQuat = faceQuats[landedFace].clone();
          velX = 0;
          velY = 0;
          mode = 'settling';
          settleTimer = 0;
        }
      } else if (mode === 'settling') {
        settleTimer += dt;
        // Stay right at (posX, posY) — only straighten the winning face gently in place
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

      // Always keep the die where it actually stopped
      dieMesh.position.set(posX, posY, 0);
      renderer.render(scene, camera);
    }

    requestAnimationFrame(animate);
    window.addEventListener('resize', updateBounds);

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
        palette = THEME_PALETTES[themeKey] || THEME_PALETTES.grafite;
        scene.background = new THREE.Color(palette.bg);
        edgesMat.color.set(palette.edge);
        for (let i = 0; i < materials.length; i++) {
          const oldMap = materials[i].map;
          materials[i].map = createFaceTexture(i + 1, palette, i % 2 === 1);
          materials[i].needsUpdate = true;
          if (oldMap) oldMap.dispose();
        }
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
      const h = canvas.height = options.arenaEl.clientHeight || 278;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#eceef2';
      ctx.font = '600 44px JetBrains Mono, monospace';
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
      isBusy: function () { return false; }
    };
  }

  window.createD20Engine = createD20Engine;
})();
