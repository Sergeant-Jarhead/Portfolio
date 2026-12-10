(() => {
  if (customElements.get('explore-mock')) return;
  if (!customElements.get('model-viewer') && !document.querySelector('script[data-mv]')) { const s = document.createElement('script'); s.type = 'module'; s.dataset.mv = '1'; s.src = 'https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js'; document.head.appendChild(s); }
  const ico = {
    menu: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    playf: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>'
  };
  const svg = (n, s = 22, c = 'currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ico[n]}</svg>`;
  const chips = [
    { id: 'board', a: -0.15, p: '10m 60m 0.03m', n: '0m 0m 1m', t: ['Adjust the height', 'Adjust board position'] },
    { id: 'water', a: 0.10, p: '5m 0.5m 0.03m', n: '0m 0m 1m', t: ['Types of water', 'How to fill water'] },
    { id: 'power', a: 0.48, p: '-2m 0m 0.04m', n: '0m 1m 0m', t: ['Auto Shut-off', 'Power on'] },
    { id: 'calc', a: 0.55, p: '2m 0.02m 0.06m', n: '0m 1m 0m', t: ['Descale'], go: true },
    { id: 'dock', a: 0.80, p: '20m 41m 0.10m', n: '0m 0m 1m', t: ['Changing the dock'] },
    { id: 'iron', a: 1.00, p: '21m 47m 0.18m', n: '0m 0m 1m', t: ['Steam Lock', 'Steam Boost'] },
    { id: 'hanger', a: 3.1416, p: '2m 75m 1m', n: '1m 1m -1m', t: ['Hanger Hook usage'] }
  ];
  const VID = 'https://sergeant-jarhead.github.io/Versuni-hardcode-2.0/videos/';
  if (!document.querySelector('link[data-albert]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.albert = '1'; l.href = 'https://fonts.googleapis.com/css2?family=Albert+Sans:wght@400;500;600;700;800&display=swap'; document.head.appendChild(l); }
  const results = [['Descale', 'Water tank · Calc clean'], ['Descale reminder', 'Light flashing orange'], ['Descale frequency', 'Every 4 weeks']];
  const L = 13, Q = 'descale';
  class ExploreMock extends HTMLElement {
    connectedCallback() {
      const base = this.getAttribute('base') || '';
      const r = this.attachShadow({ mode: 'open' });
      r.innerHTML = `<style>
        :host{display:block;width:381px;height:785px;font-family:'Albert Sans',system-ui,sans-serif}
        .ph{position:relative;width:381px;height:785px;overflow:hidden;background:#676767}
        .hd{position:absolute;inset:0 0 auto 0;height:62px;background:#f2f2f2;display:flex;align-items:center;justify-content:space-between;padding:0 20px;color:#1b1b1b;z-index:3}
        .wm{font-weight:800;letter-spacing:.06em;font-size:22px;color:#0050ff}
        .stage{position:absolute;left:0;right:0;top:62px;bottom:0;perspective:900px}
        .dev{position:absolute;left:0;top:0;width:100%;bottom:0;height:auto;--poster-color:transparent;background:transparent}
        .chip{pointer-events:none;display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:0;background:none;border:0;opacity:0;transform:translateY(6px) scale(.95);transition:opacity .3s ease,transform .3s ease;font-family:inherit}
        .chip span{padding:7px 14px;border-radius:999px;background:rgba(255,255,255,.85);color:#0050ff;font-size:14px;font-weight:500;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.12)}
        .chip[data-visible]{opacity:1;transform:none}
        .chip.go[data-visible]{pointer-events:auto;cursor:pointer}
        .chip.go[data-visible]:hover span{background:#fff}
        .ld{position:absolute;inset:0;z-index:8;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;transition:opacity .4s ease}
        .ld.done{opacity:0;pointer-events:none}
        .rg{position:relative;width:96px;height:96px}
        .rg svg{position:absolute;inset:0;transform:rotate(-90deg)}
        .rg b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font-size:20px;font-weight:700}
        .nav i{display:none;font-style:normal;font-size:12px}
        .ph.loading .nav span{flex-direction:column;gap:2px;width:auto;height:auto;padding:6px 12px}
        .ph.loading .nav i{display:block}
        .dp{position:absolute;inset:0;z-index:10;background:#fff;color:#0b1424;font-family:'Albert Sans',Arial,sans-serif;display:none;flex-direction:column}
        .dp.open{display:flex}
        .dh{flex:none;display:flex;align-items:center;gap:12px;padding:22px 20px 10px}
        .bb,.xb{flex:none;width:40px;height:40px;border:0;border-radius:50%;background:#f1f3f6;color:#0b1424;display:flex;align-items:center;justify-content:center;cursor:pointer}
        .bb:hover,.xb:hover{background:#e3e7ee}
        .pg{flex:1;display:flex;gap:5px}
        .pg i{flex:1;height:4px;border-radius:2px;background:#e6eaf0}
        .pg i.on{background:#0050ff}
        .pc{flex:1;overflow-y:auto;scrollbar-width:none;padding:0 24px 16px;display:flex;flex-direction:column;gap:14px}
        .pc[hidden]{display:none}
        .pc::-webkit-scrollbar{display:none}
        .pc h2{margin:0;font-size:26px;font-weight:600;line-height:1.15}
        .pc p{margin:0;font-size:15px;line-height:1.5;color:#2a3344}
        .co{border-radius:14px;padding:14px 16px;font-size:15px;line-height:1.5;color:#2a3344}
        .co b{display:block;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;margin-bottom:4px}
        .co.w{background:#fff3f3}.co.w b{color:#c8102e}
        .co.n{background:#eef4ff}.co.n b{color:#0050ff}
        .vk{font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#0050ff}
        .vv{width:100%;aspect-ratio:9/12;border-radius:14px;background:#111;object-fit:cover;display:block}
        .ft{flex:none;padding:12px 24px 22px}
        .nx{width:100%;height:52px;border:0;border-radius:999px;background:#0050ff;color:#fff;font:600 16px 'Albert Sans',Arial,sans-serif;cursor:pointer}
        .nx:hover{background:#0042d6}
        .nx[hidden],.sl[hidden]{display:none}
        .kk{align-self:center;font-size:13px;font-weight:500;letter-spacing:.1em;text-transform:uppercase;color:#0050ff;margin-bottom:-6px}
        .sl{position:relative;height:64px;border-radius:999px;background:#eaf1fd;border:1px solid #d6e2f5;display:flex;align-items:center;justify-content:center;user-select:none;touch-action:none;overflow:hidden}
        .st{font-size:17px;font-weight:600;color:#0050ff;padding-left:40px;transition:opacity .2s}
        .st em{font-style:normal;margin-left:6px;letter-spacing:-1px}
        .sk{position:absolute;left:4px;top:4px;width:56px;height:56px;border-radius:50%;background:#0050ff;color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 5px rgba(0,80,255,.15);cursor:grab;z-index:1}
        .sk:active{cursor:grabbing}
        .ln{position:absolute;inset:0;z-index:20;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:0 32px;text-align:center;font-family:'Albert Sans',Arial,sans-serif;animation:launchIn .35s ease both}
        .ln[hidden]{display:none}
        .lk{font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#0050ff;animation:launchText .45s .1s cubic-bezier(.2,.8,.2,1) both}
        .lt{font-size:28px;font-weight:600;line-height:1.2;color:#0b1424;animation:launchText .45s .18s cubic-bezier(.2,.8,.2,1) both}
        .lb{width:120px;height:3px;border-radius:2px;background:#e6eaf0;overflow:hidden;margin-top:8px;animation:launchText .45s .26s ease both}
        .lb span{display:block;width:100%;height:100%;background:#0050ff;transform-origin:left;animation:launchBar 1.65s .25s cubic-bezier(.4,0,.2,1) both}
        @keyframes launchIn{from{opacity:0}to{opacity:1}}
        @keyframes launchText{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
        @keyframes launchBar{from{transform:scaleX(0)}to{transform:scaleX(1)}}
        .nav{pointer-events:none;position:absolute;left:50%;bottom:18px;transform:translateX(-50%);display:flex;gap:14px;padding:8px 14px;border-radius:999px;background:rgba(235,235,235,.92);color:#555;z-index:2}
        .nav span{width:40px;height:34px;display:flex;align-items:center;justify-content:center;border-radius:999px}
        .nav .on{background:rgba(11,94,215,.12);color:#0b5ed7}
        .sr{position:absolute;inset:0;z-index:4;background:rgba(20,20,20,.35);opacity:0}
        .sb{position:absolute;left:0;right:0;top:0;background:#fff;padding:18px 18px 10px;transform:translateY(-100%)}
        .in{display:flex;align-items:center;gap:10px;height:44px;padding:0 14px;border-radius:12px;background:#f1f3f6;color:#1b1b1b;font-size:16px}
        .cur{display:inline-block;width:1.5px;height:18px;background:#0b5ed7;margin-left:1px;vertical-align:middle}
        .res{display:flex;flex-direction:column;margin-top:8px}
        .ri{display:flex;justify-content:space-between;align-items:center;padding:12px 4px;border-top:1px solid #e6e8ec;opacity:0}
        .ri b{display:block;font-size:15px;color:#1b1b1b;font-weight:600}
        .ri i{display:block;font-style:normal;font-size:12px;color:#7a808a;margin-top:2px}
        .ri em{font-style:normal;color:#0b5ed7}
        .tap{position:absolute;width:38px;height:38px;border-radius:50%;background:rgba(11,94,215,.25);border:2px solid rgba(11,94,215,.6);opacity:0;z-index:6;pointer-events:none}
      </style>
      <div class="ph loading">
        <div class="hd">${svg('menu')}<span class="wm">PHILIPS</span><span class="si">${svg('search')}</span></div>
        <div class="stage"><model-viewer class="dev" src="https://sergeant-jarhead.github.io/Versuni-hardcode-2.0/model.glb" camera-controls camera-orbit="45deg auto 102%" field-of-view="auto" touch-action="pan-y" interaction-prompt="none" shadow-intensity="1" exposure="1" alt="Philips All-in-One 6000 3D model">${chips.map(c => `<div class="chip${c.go ? ' go' : ''}" slot="hotspot-${c.id}" data-position="${c.p}" data-normal="${c.n}">${c.t.map(x => `<span>• ${x}</span>`).join('')}</div>`).join('')}</model-viewer></div>
        <div class="dp" part="descale">
          <div class="dh"><button class="bb" aria-label="Back">${svg('back', 20)}</button><div class="pg"><i></i><i></i><i></i><i></i><i></i><i></i></div><button class="xb" aria-label="Close">${svg('x', 20)}</button></div>
          <div class="pc" data-step="0">
            <span class="kk">Descale</span>
            <h2>Smart Calc-Clean System</h2>
            <p>Your appliance has been designed with a Smart Calc-Clean system to ensure that descaling and cleaning is done regularly. This helps to maintain a strong steam performance and prevents dirt and stains coming out of the soleplate over time.</p>
            <p>To ensure that the cleaning process is performed, the appliance gives regular reminders.</p>
            <p style="font-weight:600;color:#0b1424">Performing the Calc-Clean process with the Calc-Clean container</p>
            <div class="co w"><b>Warning</b>Do not leave the appliance unattended during the Calc- Clean process.</div>
            <div class="co w"><b>Caution</b>Always perform the Calc-Clean process with the Calc-Clean container. Do not interrupt the process by lifting the iron up from the Calc- Clean container, as hot water and steam will come out of the soleplate.</div>
            <div class="co n"><b>Note</b>Make sure that the appliance is plugged in and switched ON during the Calc-Clean process.</div>
          </div>
          <div class="pc vp" hidden><span class="vk"></span><h2 class="vt"></h2><video class="vv" controls playsinline preload="metadata"></video></div>
          <div class="ft"><div class="sl"><span class="sk">${svg('playf', 22)}</span><span class="st">Slide to start <em>›››</em></span></div><button class="nx" hidden>Next</button></div>
        </div>
        <div class="ln" hidden><span class="lk">Calc-Clean button</span><span class="lt">Descale</span><span class="lb"><span></span></span></div>
        <div class="nav"><span>${svg('play', 20)}<i>Quickstart</i></span><span class="on">${svg('box', 20)}<i>Explore</i></span><span>${svg('help', 20)}<i>Troubleshooting</i></span></div>
        <div class="ld"><div class="rg"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="4"/><circle class="arc" cx="50" cy="50" r="46" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="289" stroke-dashoffset="289"/></svg><b>0%</b></div></div>
        
      </div>`;
      const $ = s => r.querySelector(s), $$ = s => [...r.querySelectorAll(s)];
      const dev = $('.dev'), chipEls = $$('.chip');
      const dp = $('.dp');
      const VIDS = [['descale-1', 'When to descale'], ['descale-2', 'Fill the water tank'], ['descale-3', 'Prepare the Calc-Clean container'], ['descale-4', 'Run the Calc-Clean process'], ['descale-5', 'Store the container']];
      const ln = $('.ln'), vv = $('.vv'); let step = 0, timers = [];
      const show = s => {
        step = s; $$('.pg i').forEach((el, k) => el.classList.toggle('on', k <= s));
        $('.pc[data-step]').hidden = s !== 0; $('.vp').hidden = s === 0; vv.pause();
        if (s > 0) { const [f, t] = VIDS[s - 1]; $('.vk').textContent = 'Step ' + s + ' of 5'; $('.vt').textContent = t; vv.src = VID + f + '.mp4'; }
        $('.nx').textContent = s === 5 ? 'Done' : 'Next'; $('.nx').hidden = s === 0; $('.sl').hidden = s !== 0; resetSl();
      };
      const sl = $('.sl'), sk = $('.sk'), stx = $('.st'); let dx = null, sx = 0;
      const resetSl = () => { sk.style.transition = 'transform .25s ease'; sk.style.transform = ''; stx.style.opacity = ''; };
      sk.addEventListener('pointerdown', e => { e.stopPropagation(); dx = 0; sx = e.clientX; sk.style.transition = 'none'; sk.setPointerCapture(e.pointerId); });
      sk.addEventListener('pointermove', e => { if (dx === null) return; const max = sl.clientWidth - 64, sc = sl.getBoundingClientRect().width / sl.offsetWidth || 1; dx = Math.max(0, Math.min(max, (e.clientX - sx) / sc)); sk.style.transform = 'translateX(' + dx + 'px)'; stx.style.opacity = String(1 - dx / max); });
      const end = () => { if (dx === null) return; const max = sl.clientWidth - 64; const ok = dx > max * 0.8; dx = null; if (ok) { sk.style.transition = 'transform .15s ease'; sk.style.transform = 'translateX(' + max + 'px)'; setTimeout(resetSl, 600); } else resetSl(); };
      sk.addEventListener('pointerup', end); sk.addEventListener('pointercancel', end);
      const close = () => { timers.forEach(clearTimeout); vv.pause(); vv.removeAttribute('src'); vv.load(); ln.hidden = true; dp.classList.remove('open'); };
      r.querySelector('.chip.go').addEventListener('click', e => {
        e.stopPropagation(); timers.forEach(clearTimeout);
        ln.hidden = false;
        [ln, ...$$('.ln > span, .lb span')].forEach(el => { el.style.animation = 'none'; el.offsetHeight; el.style.animation = ''; });
        timers = [setTimeout(() => { show(0); dp.classList.add('open'); }, 1900), setTimeout(() => { ln.hidden = true; }, 2350)];
      });
      $('.xb').addEventListener('click', e => { e.stopPropagation(); close(); });
      $('.bb').addEventListener('click', e => { e.stopPropagation(); step > 0 ? show(step - 1) : close(); });
      $('.nx').addEventListener('click', e => { e.stopPropagation(); step < 5 ? show(step + 1) : close(); });
      ['pointerdown','click','keydown','wheel'].forEach(t => r.addEventListener(t, e => e.stopPropagation()));
      const ph = $('.ph'), ld = $('.ld'), arc = $('.arc'), pct = $('.rg b');
      let shown = 0, target = 0, fin = false;
      arc.style.transition = 'stroke-dashoffset .3s linear';
      const draw = p => { arc.style.strokeDashoffset = String(289 * (1 - p)); pct.textContent = Math.round(p * 100) + '%'; };
      const finish = () => { if (fin) return; fin = true; target = 1; const step = () => { shown = Math.min(1, shown + 0.04); draw(shown); if (shown < 1) requestAnimationFrame(step); else setTimeout(() => { ld.classList.add('done'); ph.classList.remove('loading'); }, 350); }; requestAnimationFrame(step); };
      dev.addEventListener('progress', e => { if (fin) return; const p = e.detail.totalProgress; if (p > shown) { shown = Math.min(p, 0.99); draw(shown); } if (p >= 1) finish(); });
      if (dev.loaded) finish(); else dev.addEventListener('load', finish);
      let idle = true, resumeT = 0, cur = null;
      const hold = () => { idle = false; clearTimeout(resumeT); };
      const release = () => { clearTimeout(resumeT); resumeT = setTimeout(() => { idle = true; }, 2500); };
      dev.addEventListener('pointerdown', hold); dev.addEventListener('pointerup', release); dev.addEventListener('pointerleave', release); dev.addEventListener('wheel', () => { hold(); release(); });
      const near = th => { let best = null, bd = 1e9; chips.forEach((c, i) => { let d = Math.abs(Math.atan2(Math.sin(th - c.a), Math.cos(th - c.a))); if (d < bd) { bd = d; best = i; } }); return best; };
      const tick = () => {
        if (!this.isConnected) return;
        if (dev.loaded && dev.getCameraOrbit) {
          const o = dev.getCameraOrbit();
          if (idle && !dp.classList.contains('open')) { dev.cameraOrbit = `${o.theta + 0.01}rad ${o.phi}rad ${o.radius}m`; }
          const i = near(o.theta);
          if (i !== cur) { cur = i; chipEls.forEach((el, k) => el.toggleAttribute('data-visible', k === i)); }
          const ce = chipEls[i], pr = ph.getBoundingClientRect(), sc = pr.width / ph.offsetWidth || 1;
          const sh = parseFloat(ce.dataset.sh || 0), cr = ce.getBoundingClientRect(), L = (cr.left - pr.left) / sc - sh, R = (cr.right - pr.left) / sc - sh, W = ph.offsetWidth;
          const n = R > W - 12 ? (W - 12) - R : L < 12 ? 12 - L : 0;
          if (Math.abs(n - sh) > 0.5) { ce.dataset.sh = n; ce.style.translate = n + 'px 0'; }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }
  customElements.define('explore-mock', ExploreMock);
})();
