(() => {
  const V = '0.160.0';
  const GROUPS = {
    '01_Smoked_Polycarbonate_Canopy': { label: 'Smoked polycarbonate canopy', r: 0.2, u: 0.8 },
    '02_Fabric_Shroud': { label: 'Fabric shroud', r: 0.2, u: 0.95 },
    '03_Pelvic_Console_Chassis': { label: 'Pelvic console chassis', r: 0, u: -0.15 },
    '04_Tension_Dials_and_Hardware': { label: 'Tension dials & hardware', r: 0.9, u: 0.15 },
    '05_Internal_Anatomy_and_Bands': { label: 'Internal anatomy & resistance bands', r: 0.35, u: 0.55 },
    '06_Articulated_Leg_Assembly': { label: 'Articulated leg assembly', r: 0.9, u: 0.1 },
    '07_Bed_Ratchet_Strap': { label: 'Bed ratchet strap', r: 0.3, u: -0.7 },
    '08_Fasteners': { label: 'Fasteners', r: 0.5, u: 0.3 },
    'Armature_Soft_Tissue': { label: 'Soft tissue cover', r: 0.3, u: 0.85 },
  };
  class ExplodedViewer extends HTMLElement {
    connectedCallback() {
      if (this._init) return; this._init = true;
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = `
        <style>
          :host{display:block;position:relative;width:100%;height:100%;font-family:"Helvetica Neue",Helvetica,Arial,sans-serif;color:#fff}
          canvas{display:block;width:100%;height:100%;outline:none;cursor:grab}
          canvas:active{cursor:grabbing}
          .bar{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;gap:28px;padding:0 120px 64px}
          button{all:unset;cursor:pointer;white-space:nowrap;flex:none;font-size:22px;font-weight:600;line-height:1;font-family:inherit;padding:16px 26px;border-radius:999px;border:2px solid rgba(255,255,255,.55);color:#fff;letter-spacing:.02em}
          button:hover{background:rgba(255,255,255,.12)}
          button.on{background:#fff;color:#0D3B85;border-color:#fff}
          label{display:flex;align-items:center;gap:18px;font-size:22px;flex:1;color:#cfd6e2}
          input{flex:1;accent-color:#fff;height:28px}
          .tip{position:absolute;pointer-events:none;padding:10px 16px;background:#fff;color:#0f1520;font-size:22px;font-weight:600;border-radius:8px;transform:translate(-50%,-140%);white-space:nowrap;opacity:0;transition:opacity .15s}
          .load{position:absolute;inset:0;display:grid;place-items:center;font-size:24px;color:#9aa6b8;letter-spacing:.08em;text-transform:uppercase}
        </style>
        <canvas tabindex="0"></canvas>
        <div class="load">Loading model…</div>
        <div class="tip"></div>
        <div class="bar">
          <button class="exp">Explode</button>
          <button class="play">Motion off</button>
          <label>Assembled <input type="range" min="0" max="1" step="0.001" value="0"> Exploded</label>
        </div>`;
      this._q = s => root.querySelector(s);
      ['keydown', 'pointerdown', 'wheel'].forEach(e => this.addEventListener(e, ev => ev.stopPropagation()));
      this._boot().catch(e => { this._q('.load').textContent = 'Model failed to load'; console.error(e); });
    }
    async _boot() {
      const T = await import(`https://esm.sh/three@${V}`);
      const [{ GLTFLoader }, { DRACOLoader }, { OrbitControls }, { RoomEnvironment }] = await Promise.all([
        import(`https://esm.sh/three@${V}/examples/jsm/loaders/GLTFLoader.js`),
        import(`https://esm.sh/three@${V}/examples/jsm/loaders/DRACOLoader.js`),
        import(`https://esm.sh/three@${V}/examples/jsm/controls/OrbitControls.js`),
        import(`https://esm.sh/three@${V}/examples/jsm/environments/RoomEnvironment.js`),
      ]);
      const canvas = this._q('canvas');
      const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(Math.min(2, devicePixelRatio));
      renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
      renderer.outputColorSpace = T.SRGBColorSpace;
      const scene = new T.Scene();
      const pm = new T.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
      const key = new T.DirectionalLight(0xffffff, 2.2); key.position.set(3, 5, 4); scene.add(key);
      const rim = new T.DirectionalLight(0xcfe0ff, 1.2); rim.position.set(-4, 3, -3); scene.add(rim);
      scene.add(new T.HemisphereLight(0xffffff, 0x223, 0.6));
      const camera = new T.PerspectiveCamera(32, 1, 0.01, 100);
      const controls = new OrbitControls(camera, canvas);
      controls.enableDamping = true; controls.enablePan = false;

      const draco = new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
      const gltf = await new GLTFLoader().setDRACOLoader(draco).loadAsync(this.getAttribute('src'));
      const model = gltf.scene;
      const lights = []; model.traverse(o => { if (o.isLight) lights.push(o); });
      lights.forEach(l => l.parent.remove(l));
      scene.add(model); model.updateMatrixWorld(true);

      const box = new T.Box3().setFromObject(model);
      const size = box.getSize(new T.Vector3()).length();
      const center = box.getCenter(new T.Vector3());
      const top = model.getObjectByName('Hip_Dislocation_Simulator') || model.children[0];
      this._parts = [];
      const up = new T.Vector3(0, 1, 0);
      [...top.children].forEach(g => {
        const cfg = GROUPS[g.name]; if (!cfg) return;
        const gb = new T.Box3().setFromObject(g); if (gb.isEmpty()) return;
        const dir = gb.getCenter(new T.Vector3()).sub(center); dir.y = 0;
        if (dir.length() < 1e-4) dir.set(1, 0, 0); dir.normalize();
        const off = dir.multiplyScalar(cfg.r).addScaledVector(up, cfg.u).multiplyScalar(size * 0.24);
        const wrap = new T.Group(); wrap.name = 'wrap_' + g.name;
        top.add(wrap); wrap.add(g);
        g.traverse(o => { o.userData.part = cfg.label; });
        const localOff = off.clone(); // top has identity-ish transform at root scale
        top.updateMatrixWorld(true);
        const inv = new T.Matrix4().copy(top.matrixWorld).invert();
        const o0 = new T.Vector3().applyMatrix4(inv), o1 = localOff.clone().applyMatrix4(inv);
        this._parts.push({ wrap, off: o1.sub(o0) });
      });

      this._sub = [];
      const hip = model.getObjectByName('Pivot_Hip'), knee = model.getObjectByName('Pivot_Knee');
      if (hip && knee) {
        model.updateMatrixWorld(true);
        const hp = hip.getWorldPosition(new T.Vector3()), kp = knee.getWorldPosition(new T.Vector3());
        const meshes = [...hip.children, ...knee.children].filter(o => o.isMesh);
        const cen = meshes.map(m => new T.Box3().setFromObject(m).getCenter(new T.Vector3()));
        const ax = new T.Vector3(), lo = { v: Infinity }, hi = { v: -Infinity };
        const fp = cen[meshes.findIndex(m => /Human_Foot/.test(m.name))] || kp;
        ax.copy(fp).sub(hp).normalize();
        const wup = up.clone().addScaledVector(ax, -up.dot(ax)).normalize();
        const pj = cen.map(c => c.clone().sub(hp).dot(ax));
        pj.forEach(v => { lo.v = Math.min(lo.v, v); hi.v = Math.max(hi.v, v); });
        const L = hi.v - lo.v, mid = (lo.v + hi.v) / 2;
        meshes.forEach((m, i) => {
          const n = m.name;
          const lift = 0, spread = 0;
          const w = ax.clone().multiplyScalar((pj[i] - mid) * 0.7).addScaledVector(wup, L * lift).addScaledVector(ax.clone().cross(wup).normalize(), L * spread * ((i % 2) * 2 - 1));
          const a = m.parent.worldToLocal(cen[i].clone()), b = m.parent.worldToLocal(cen[i].clone().add(w));
          this._sub.push({ obj: m, base: m.position.clone(), off: b.sub(a) });
        });
      }
      const subSet = e => this._sub.forEach(s => s.obj.position.copy(s.base).addScaledVector(s.off, e));

      const mixer = new T.AnimationMixer(model);
      gltf.animations.forEach(a => mixer.clipAction(a).play());

      this._parts.forEach(p => p.wrap.position.copy(p.off)); subSet(1); model.updateMatrixWorld(true);
      const ebox = new T.Box3().setFromObject(model);
      this._parts.forEach(p => p.wrap.position.set(0, 0, 0)); subSet(0); model.updateMatrixWorld(true);
      const esize = ebox.getSize(new T.Vector3()).length(); ebox.getCenter(center);
      const dist = esize * 0.85;
      camera.position.copy(center).add(new T.Vector3(1, 0.6, 0.75).normalize().multiplyScalar(dist));
      controls.target.copy(center).add(new T.Vector3(0, esize * 0.05, 0)); controls.update();
      controls.minDistance = size * 0.4; controls.maxDistance = size * 3;
      this._q('.load').remove();

      const slider = this._q('input'), expBtn = this._q('.exp'), playBtn = this._q('.play'), tip = this._q('.tip');
      let t = 0, target = null, playing = false;
      const set = v => { t = v; slider.value = String(v); slider.setAttribute('value', String(v)); const e = v * v * (3 - 2 * v); this._parts.forEach(p => p.wrap.position.copy(p.off).multiplyScalar(e)); subSet(e); expBtn.textContent = v > 0.5 ? 'Assemble' : 'Explode'; };
      slider.addEventListener('input', () => { target = null; set(+slider.value); });
      expBtn.addEventListener('click', () => { target = t > 0.5 ? 0 : 1; });
      playBtn.addEventListener('click', () => { playing = !playing; playBtn.classList.toggle('on', playing); playBtn.textContent = playing ? 'Motion on' : 'Motion off'; });
      if (this.hasAttribute('autoexplode')) setTimeout(() => { if (t === 0) target = 1; }, 900);

      const ray = new T.Raycaster(), ptr = new T.Vector2();
      canvas.addEventListener('pointermove', e => {
        const r = canvas.getBoundingClientRect();
        ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ptr, camera);
        const hit = ray.intersectObject(model, true).find(h => h.object.userData.part);
        if (hit) { const s = this.offsetWidth / r.width; tip.textContent = hit.object.userData.part; tip.style.left = (e.clientX - r.left) * s + 'px'; tip.style.top = (e.clientY - r.top) * s + 'px'; tip.style.opacity = 1; }
        else tip.style.opacity = 0;
      });
      canvas.addEventListener('pointerleave', () => tip.style.opacity = 0);

      const resize = () => { const w = this.offsetWidth, h = this.offsetHeight; if (!w || h <= 0) return; renderer.setSize(w, h, false); canvas.style.height = h + 'px'; camera.aspect = w / h; camera.updateProjectionMatrix(); };
      new ResizeObserver(resize).observe(this); resize();
      const clock = new T.Clock();
      const loop = () => {
        requestAnimationFrame(loop);
        const dt = Math.min(clock.getDelta(), 0.05);
        if (!this.isConnected || !this.offsetWidth) return;
        if (target !== null) { const n = t + Math.sign(target - t) * dt / 1.4; set(Math.abs(target - n) < 0.01 || Math.sign(target - n) !== Math.sign(target - t) ? target : n); if (t === target) target = null; }
        const locked = t > 0;
        if (locked !== playBtn.disabled) { playBtn.disabled = locked; playBtn.style.opacity = locked ? .35 : 1; playBtn.style.pointerEvents = locked ? 'none' : ''; if (locked) mixer.setTime(0); }
        if (playing && !locked) mixer.update(dt);
        controls.update(); renderer.render(scene, camera);
      };
      loop();
    }
  }
  if (!customElements.get('exploded-viewer')) customElements.define('exploded-viewer', ExplodedViewer);
})();
