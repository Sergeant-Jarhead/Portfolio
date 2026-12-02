// <head-stage> — 3D head navigator.
// Attributes: stage-id, src (GLB, optional), spots ("eyes:Work,earR:About"), autorotate, look (follows cursor), xray (see-through shell), brain.
// Listens: 'head:rotate' {id, y(deg|null), active}, 'head:dive' {id, on}. Emits: 'head:hotspot' {id,key}, 'head:ready' {id}.
(function () {
  if (customElements.get('head-stage')) return;
  const V = '0.160.0';
  let libP;
  const lib = () => libP || (libP = Promise.all([
    import(`https://esm.sh/three@${V}`),
    import(`https://esm.sh/three@${V}/examples/jsm/loaders/GLTFLoader.js`)
  ]).then(([T, G]) => ({ T, GLTFLoader: G.GLTFLoader })));

  const ANCHORS = {
    eyes: [0, 0.2, 0.86], mouth: [0, -0.5, 0.8], nose: [0, -0.12, 1.0],
    earR: [0.84, 0.02, -0.05], earL: [-0.84, 0.02, -0.05],
    back: [0, 0.2, -0.95], crown: [0, 1.04, 0],
    frontal: [0, 0.62, 0.62], parietal: [0, 0.98, -0.22], temporal: [0.6, 0.18, 0.06], occipital: [0, 0.42, -0.78]
  };
  const LOBES = {
    frontal: { p: [0, 0.48, 0.26], s: [0.52, 0.4, 0.4] },
    parietal: { p: [0, 0.66, -0.2], s: [0.52, 0.36, 0.38] },
    temporal: { p: [0, 0.16, 0.0], s: [0.6, 0.24, 0.38] },
    occipital: { p: [0, 0.38, -0.5], s: [0.44, 0.32, 0.24] }
  };
  const lerp = (a, b, t) => a + (b - a) * t;

  class HeadStage extends HTMLElement {
    connectedCallback() {
      if (this._init) return;
      this._init = true;
      Object.assign(this.style, { display: 'block', position: 'absolute', inset: '0', width: '100%', height: '100%', overflow: 'hidden' });
      this.sid = this.getAttribute('stage-id') || this.getAttribute('stageid') || this.stageId || '';
      this.spotDefs = (this.getAttribute('spots') || '').split(',').filter(Boolean).map(s => {
        const [key, label] = s.split(':'); return { key: key.trim(), label: (label || '').trim() };
      });
      this.target = null; this.rotY = 0; this.active = null; this.dive = false; this.d = 0;
      this.mouse = { x: 0, y: 0 }; this.m = { x: 0, y: 0 };
      this._onRot = e => {
        if (e.detail.id !== this.sid) return;
        if ('y' in e.detail) this.target = e.detail.y == null ? null : e.detail.y * Math.PI / 180;
        if ('active' in e.detail) this.active = e.detail.active || null;
      };
      this._onDive = e => { if (e.detail.id === this.sid) this.dive = !!e.detail.on; };
      this.px = 0; this.pxc = 0; this.lock = null;
      this._onPose = e => { if (e.detail.id === this.sid) this.px = e.detail.x; };
      this._onLook = e => {
        if (e.detail.id !== this.sid) return;
        if (!e.detail.at) { this.lock = null; return; }
        const r = this.getBoundingClientRect(); if (!r.width) return;
        this.lock = { x: (e.detail.at[0] - r.left) / r.width * 2 - 1, y: (e.detail.at[1] - r.top) / r.height * 2 - 1 };
      };
      window.addEventListener('head:pose', this._onPose);
      window.addEventListener('head:look', this._onLook);
      this._onMove = e => {
        const r = this.getBoundingClientRect();
        if (!r.width) return;
        const look = this.hasAttribute('look');
        const x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1;
        if (!look && (x < -1 || x > 1 || y < -1 || y > 1)) { this.mouse.x = 0; this.mouse.y = 0; return; }
        this.mouse.x = Math.max(-1.6, Math.min(1.6, x)); this.mouse.y = Math.max(-1.6, Math.min(1.6, y));
      };
      window.addEventListener('head:rotate', this._onRot);
      window.addEventListener('head:dive', this._onDive);
      window.addEventListener('pointermove', this._onMove);
      this.build();
    }
    disconnectedCallback() {
      window.removeEventListener('head:rotate', this._onRot);
      window.removeEventListener('head:dive', this._onDive);
      window.removeEventListener('head:pose', this._onPose);
      window.removeEventListener('head:look', this._onLook);
      window.removeEventListener('pointermove', this._onMove);
      cancelAnimationFrame(this._raf);
      this._ro && this._ro.disconnect();
      this.renderer && this.renderer.dispose();
      this._init = false;
      this.innerHTML = '';
    }
    async build() {
      const { T, GLTFLoader } = await lib();
      if (!this._init) return;
      const r = this.renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      r.setPixelRatio(Math.min(devicePixelRatio, 2));
      r.outputColorSpace = T.SRGBColorSpace;
      Object.assign(r.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' });
      this.appendChild(r.domElement);

      const scene = new T.Scene();
      const cam = this.cam = new T.PerspectiveCamera(28, 1, 0.05, 100);
      cam.position.set(0, 0.1, 7.2);
      scene.add(new T.HemisphereLight(0xcfd3e5, 0x161826, 0.35));
      const key = new T.DirectionalLight(0xe9e9ed, 1.4); key.position.set(-3, 2.5, 4); scene.add(key);
      const rim = new T.DirectionalLight(0x9184d9, 3.2); rim.position.set(3.5, 1.5, -3); scene.add(rim);
      const rim2 = new T.DirectionalLight(0x5d5294, 2.0); rim2.position.set(-4, -1, -2); scene.add(rim2);
      const inner = new T.PointLight(0xb5abfc, 0, 4); inner.position.set(0, 0.5, 1.2); scene.add(inner);

      this.pivot = new T.Group(); scene.add(this.pivot);
      this.shell = new T.Group(); this.pivot.add(this.shell);
      this.shellMats = [];
      this.shell.add(this.placeholder(T));
      this.lobes = {};
      if (this.hasAttribute('brain')) this.pivot.add(this.brainG = this.makeBrain(T));
      const burst = this.hasAttribute('burst');
      let sparks;
      if (burst) {
        const N = 360, pos = new Float32Array(N * 3); this.sparkDir = [];
        for (let i = 0; i < N; i++) { const v3 = new T.Vector3().randomDirection().multiplyScalar(0.6 + Math.random() * 2.6); this.sparkDir.push(v3); }
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
        sparks = new T.Points(geo, new T.PointsMaterial({ color: 0xb5abfc, size: 0.035, transparent: true, opacity: 0, depthWrite: false }));
        this.pivot.add(sparks);
      }

      const src = this.getAttribute('src');
      if (src) {
        try {
          if ((await fetch(src, { method: 'HEAD' })).ok) new GLTFLoader().load(src, g => {
            const obj = g.scene;
            const box = new T.Box3().setFromObject(obj), size = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3());
            const s = 2.4 / size.y;
            obj.position.sub(c).multiplyScalar(s); obj.scale.setScalar(s);
            this.shellMats = [];
            obj.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; this.shellMats.push(o.material); } });
            this.shell.clear(); this.shell.add(obj);
          });
        } catch (e) { /* keep placeholder */ }
      }

      this.overlay = document.createElement('div');
      Object.assign(this.overlay.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
      this.appendChild(this.overlay);
      this.spots = this.spotDefs.map(d => {
        const b = document.createElement('button');
        b.type = 'button';
        Object.assign(b.style, {
          position: 'absolute', left: '0', top: '0', pointerEvents: 'auto', display: 'flex', alignItems: 'center', gap: '8px',
          background: 'transparent', border: '0', padding: '6px', cursor: 'pointer', color: '#e9e9ed',
          font: '500 12px/1 Inter, system-ui, sans-serif', letterSpacing: '0.02em', transition: 'opacity .25s'
        });
        const dot = document.createElement('span');
        Object.assign(dot.style, {
          width: '10px', height: '10px', borderRadius: '50%', border: '1.5px solid #9184d9',
          boxShadow: '0 0 0 4px rgba(145,132,217,.18), 0 0 14px rgba(145,132,217,.7)', flex: 'none', transition: 'background .2s, transform .2s'
        });
        const lab = document.createElement('span');
        lab.textContent = d.label;
        Object.assign(lab.style, { padding: '4px 7px', borderRadius: '4px', background: 'rgba(22,24,38,.72)', whiteSpace: 'nowrap' });
        b.append(dot, lab);
        b.addEventListener('click', () => window.dispatchEvent(new CustomEvent('head:hotspot', { detail: { id: this.sid, key: d.key } })));
        b.addEventListener('pointerenter', () => { dot.style.transform = 'scale(1.35)'; });
        b.addEventListener('pointerleave', () => { dot.style.transform = 'scale(1)'; });
        this.overlay.appendChild(b);
        return { ...d, el: b, dot, p: new T.Vector3(...(ANCHORS[d.key] || [0, 0, 1])) };
      });

      const resize = () => {
        const w = this.clientWidth || 1, h = this.clientHeight || 1;
        r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
      };
      this._ro = new ResizeObserver(resize); this._ro.observe(this); resize();

      const v = new T.Vector3(), n = new T.Vector3(), toCam = new T.Vector3();
      const look = this.hasAttribute('look'), xray = this.hasAttribute('xray');
      let t = 0;
      const loop = () => {
        this._raf = requestAnimationFrame(loop);
        t += 0.016;
        this.d = lerp(this.d, this.dive ? 1 : 0, 0.045);
        const d = this.d, e = d * d * (3 - 2 * d);
        if (this.target != null) {
          let dd = this.target - this.rotY; dd = Math.atan2(Math.sin(dd), Math.cos(dd));
          this.rotY += dd * 0.08;
        } else if (this.hasAttribute('autorotate') && !look) this.rotY += 0.0035;
        this.pxc = lerp(this.pxc, this.px, 0.06);
        const halfW = Math.tan(14 * Math.PI / 180) * 7.2 * cam.aspect;
        const peek = this.hasAttribute('peek'), sc = peek ? 1.3 : 1, py = peek ? -1.56 : 0;
        this.pivot.scale.setScalar(sc); this.pivot.position.y = py;
        const halfH = Math.tan(14 * Math.PI / 180) * 7.2, hy = peek ? -(py + 0.2 * sc) / halfH : 0;
        const src2 = this.lock || this.mouse, hx = look ? this.pxc / halfW : 0;
        this.m.x = lerp(this.m.x, src2.x - hx, 0.07); this.m.y = lerp(this.m.y, Math.max(-1.9, Math.min(0.5, src2.y - hy)), 0.07);
        const ky = look ? (this.lock ? 0.95 : 0.55) : 0.18, kx = look ? (this.lock ? 0.5 : 0.32) : 0.08;
        this.pivot.position.x = this.pxc;
        this.pivot.rotation.y = (this.rotY + this.m.x * ky) * (1 - e);
        this.pivot.rotation.x = this.m.y * kx * (1 - e);
        let op;
        if (burst) {
          const c1 = 1.70158, c3 = c1 + 1, x = Math.min(1, d * 1.15), back = 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
          this.pivot.rotation.y = (this.rotY + this.m.x * ky) * (1 - e);
          this.pivot.rotation.x = this.m.y * kx * (1 - e);
          this.shell.traverse(o => {
            if (!o.isMesh || !o.userData.base) return;
            o.position.copy(o.userData.base).addScaledVector(o.userData.dir, e * 3.2);
            o.rotation.set(o.userData.spin.x * e, o.userData.spin.y * e, o.userData.spin.z * e);
          });
          if (this.shell.children[0] && !this.shell.children[0].userData.ph) this.shell.scale.setScalar(1 + e * 0.6);
          op = 1 - Math.min(1, e * 1.4);
          if (this.brainG) {
            const s = 1 + back * 0.95;
            this.brainG.scale.setScalar(s);
            this.brainG.position.set(0, (0.05 - 0.4 * s) * Math.min(1, back) + 0 * (1 - back), 0);
            this.bspin = (this.bspin || 0) + 0.004 * e;
            this.brainG.rotation.y = this.bspin + e * Math.PI * 2;
            this.brainG.rotation.x = e * 0.25;
            for (const k in this.lobes) {
              const L = this.lobes[k];
              L.position.set(...LOBES[k].p).addScaledVector(L.userData.out, Math.sin(Math.PI * Math.min(1, d)) * 0.35 + e * 0.04);
            }
          }
          if (sparks) {
            const p = sparks.geometry.attributes.position;
            this.sparkDir.forEach((dv, i) => p.setXYZ(i, dv.x * e * 1.4, 0.4 + dv.y * e * 1.4, dv.z * e * 1.4));
            p.needsUpdate = true;
            sparks.material.opacity = Math.max(0, Math.sin(Math.PI * d)) * 0.9;
          }
          inner.intensity = e * 2;
        } else {
          cam.position.set(lerp(0, -0.42 * sc, e) + this.pxc * e, lerp(0.1, 0.42 * sc + py, e), lerp(7.2, 2.15 + (sc - 1) * 1.2, e));
          op = lerp(xray ? 0.16 : 1, 0, Math.min(1, e * 1.6));
        }
        for (const m of this.shellMats) { m.opacity = op; m.transparent = op < 0.999; m.depthWrite = op > 0.5; }
        this.shell.visible = op > 0.01;
        if (!burst) inner.intensity = e * 6;
        for (const k in this.lobes) {
          const L = this.lobes[k], on = this.active === k || (d > 0.5 && !this.active);
          const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
          L.material.emissiveIntensity = lerp(L.material.emissiveIntensity, on ? 1.1 + pulse * 0.5 : 0.25, 0.08);
        }
        r.render(scene, cam);
        this.pivot.updateMatrixWorld();
        const w = this.clientWidth, h = this.clientHeight;
        for (const s of this.spots) {
          v.copy(s.p).applyMatrix4(this.pivot.matrixWorld);
          n.copy(s.p).normalize().applyQuaternion(this.pivot.quaternion);
          toCam.copy(cam.position).sub(v).normalize();
          const show = n.dot(toCam) > 0.15 && d < 0.2;
          v.project(cam);
          s.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * w - 11}px, ${(-v.y * 0.5 + 0.5) * h - 11}px)`;
          s.el.style.opacity = show ? '1' : '0';
          s.el.style.pointerEvents = show ? 'auto' : 'none';
          s.dot.style.background = this.active === s.key ? '#9184d9' : 'transparent';
        }
      };
      loop();
      window.dispatchEvent(new CustomEvent('head:ready', { detail: { id: this.sid } }));
    }
    placeholder(T) {
      const g = new T.Group();
      const mat = new T.MeshStandardMaterial({ color: 0x3f424d, roughness: 0.5, metalness: 0.15, transparent: true });
      const eyeMat = new T.MeshStandardMaterial({ color: 0xcfd3e5, roughness: 0.25, transparent: true });
      const pupMat = new T.MeshStandardMaterial({ color: 0x161826, roughness: 0.3, transparent: true });
      this.shellMats.push(mat, eyeMat, pupMat);
      g.userData.ph = true;
      const add = (geo, s, p, m = mat) => {
        const o = new T.Mesh(geo, m); o.scale.set(...s); o.position.set(...p);
        o.userData.base = o.position.clone();
        const dir = o.position.clone(); dir.y -= 0.1; if (dir.length() < 0.05) dir.set(0, 1, 0.3);
        o.userData.dir = dir.normalize();
        o.userData.spin = new T.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(3);
        g.add(o);
      };
      const sph = new T.SphereGeometry(1, 64, 48);
      add(sph, [0.8, 0.98, 0.9], [0, 0.18, 0]);
      add(sph, [0.58, 0.55, 0.62], [0, -0.42, 0.2]);
      add(sph, [0.11, 0.2, 0.14], [0, -0.1, 0.86]);
      add(sph, [0.07, 0.17, 0.12], [0.8, 0.02, -0.05]);
      add(sph, [0.07, 0.17, 0.12], [-0.8, 0.02, -0.05]);
      for (const sx of [-1, 1]) {
        add(sph, [0.1, 0.1, 0.06], [sx * 0.27, 0.16, 0.8], eyeMat);
        add(sph, [0.045, 0.045, 0.02], [sx * 0.27, 0.16, 0.86], pupMat);
      }
      add(new T.CylinderGeometry(0.34, 0.42, 1.1, 48), [1, 1, 1], [0, -1.15, -0.12]);
      return g;
    }
    makeBrain(T) {
      const g = new T.Group();
      const fold = (geo, seed) => {
        const p = geo.attributes.position, q = new T.Vector3();
        for (let i = 0; i < p.count; i++) {
          q.fromBufferAttribute(p, i);
          const k = 0.06 * Math.sin(q.x * 13 + seed) * Math.sin(q.y * 11 + seed * 2) + 0.04 * Math.sin(q.z * 17 + q.x * 5 + seed);
          const gap = Math.abs(q.x) < 0.08 ? -0.12 * (1 - Math.abs(q.x) / 0.08) : 0;
          q.multiplyScalar(1 + k + gap); p.setXYZ(i, q.x, q.y, q.z);
        }
        geo.computeVertexNormals(); return geo;
      };
      let seed = 1;
      for (const k in LOBES) {
        const L = LOBES[k];
        const mat = new T.MeshStandardMaterial({ color: 0x423a6a, roughness: 0.6, metalness: 0.05, emissive: 0x796cbf, emissiveIntensity: 0.25 });
        const m = new T.Mesh(fold(new T.IcosahedronGeometry(1, 5), seed++), mat);
        m.scale.set(...L.s); m.position.set(...L.p);
        m.userData.out = new T.Vector3(L.p[0], L.p[1] - 0.4, L.p[2]).normalize();
        this.lobes[k] = m; g.add(m);
      }
      return g;
    }
  }
  customElements.define('head-stage', HeadStage);
})();
