(() => {
  const control = document.getElementById('motion-toggle');
  const canvas = document.getElementById('voyager-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const trailCanvas = document.getElementById('trail-canvas');
  const tctx = trailCanvas ? trailCanvas.getContext('2d') : null;
  const trailStage = document.getElementById('trail-stage');

  const probe = document.getElementById('probe');
  const sky = document.getElementById('sky-layer');
  const starsLayer = document.getElementById('stars-layer');
  const envAmber = document.getElementById('env-amber');
  const envSilver = document.getElementById('env-silver');
  const envDeep = document.getElementById('env-deep');
  const ringPlanet = document.querySelector('.ring-planet');

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = reducedMotion;

  function updateMotionState() {
    document.body.classList.toggle('paused', paused || document.hidden);
    if (control) {
      control.textContent = paused ? '▶' : 'Ⅱ';
      control.title = paused ? '播放航行动画' : '暂停航行动画';
      control.setAttribute('aria-label', control.title);
    }
    if (!paused && !document.hidden) startLoop();
  }
  if (control) {
    control.onclick = () => {
      paused = !paused;
      updateMotionState();
    };
  }
  document.addEventListener('visibilitychange', updateMotionState);

  // --- 1. 旅行者一号「先慢后快」变速巡航 + 每屏始终清晰可见 + 四段星域切换 ---
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  // 先慢后快加速曲线（离开引力井缓缓起步，随后明显提速）
  const easeInAccel = t => Math.pow(clamp(t, 0, 1), 2.15);

  // [p, left%, top%, scale, rotateDeg, opacity] — 确保 4 屏都清晰可见旅行者一号图像
  const WAYPOINTS_DESKTOP = [
    [0.00, 73, 49, 0.96,   0, 0.96], // 01 启航：右侧前景
    [0.34, 83, 74, 0.66, -16, 0.86], // 02 航线新星域：紧跟白色粒子尾迹前端（右下）
    [0.68, 15, 34, 0.56,  12, 0.80], // 03 开源前哨：左侧星域掠过
    [1.00, 82, 30, 0.46, -10, 0.72]  // 04 日球层外：右上深空继续远行
  ];
  const WAYPOINTS_MOBILE = [
    [0.00, 56, 30, 0.90,   0, 0.90],
    [0.34, 80, 78, 0.50, -14, 0.62],
    [0.68, 18, 28, 0.44,  10, 0.56],
    [1.00, 80, 26, 0.38,  -8, 0.52]
  ];

  let scrollProgress = 0;
  let heroScatter = 0;
  let heroVisible = true;
  let trailReveal = 1;

  function applyScrollScene() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgress = clamp(window.scrollY / maxScroll, 0, 1);
    heroScatter = clamp(window.scrollY / (window.innerHeight * 0.70), 0, 1);
    heroVisible = window.scrollY < window.innerHeight * 1.15;

    // 计算「先慢后快」的全局变速进度，驱动旅行者一号与星尘视差
    const pts = window.innerWidth <= 740 ? WAYPOINTS_MOBILE : WAYPOINTS_DESKTOP;
    let seg = pts.length - 2;
    for (let i = 0; i < pts.length - 1; i++) {
      if (scrollProgress <= pts[i + 1][0]) { seg = i; break; }
    }
    const a = pts[seg], b = pts[seg + 1];
    const segT = clamp((scrollProgress - a[0]) / Math.max(0.001, b[0] - a[0]), 0, 1);
    // 每段内采用先慢后快的加速插值（t^2.15）
    const accelT = easeInAccel(segT);

    const lx = lerp(a[1], b[1], accelT);
    const ty = lerp(a[2], b[2], accelT);
    const sc = lerp(a[3], b[3], accelT);
    const rot = lerp(a[4], b[4], accelT);
    const op = lerp(a[5], b[5], accelT);

    if (probe) {
      probe.style.left = `${lx.toFixed(2)}%`;
      probe.style.top = `${ty.toFixed(2)}%`;
      probe.style.opacity = op.toFixed(3);
      probe.style.transform = `translate(-50%, -50%) scale(${sc.toFixed(3)}) rotate(${rot.toFixed(2)}deg)`;
    }

    // 星空视差也同步先慢后快加速
    const starShift = Math.pow(scrollProgress, 1.8) * 115;
    if (sky) {
      sky.style.opacity = String((0.84 - scrollProgress * 0.22).toFixed(3));
    }
    if (starsLayer) {
      starsLayer.style.transform = `translate3d(0, ${(-starShift).toFixed(1)}px, 0)`;
    }

    // 三段新星域背景清晰切换
    if (envAmber) {
      const aOp = smoothstep(0.08, 0.24, scrollProgress) * (1 - smoothstep(0.48, 0.66, scrollProgress));
      envAmber.style.opacity = aOp.toFixed(3);
      if (ringPlanet) {
        ringPlanet.style.transform = `translate3d(${(starShift * 0.45).toFixed(1)}px, ${(-starShift * 0.4).toFixed(1)}px, 0)`;
      }
    }
    if (envSilver) {
      const sOp = smoothstep(0.46, 0.64, scrollProgress) * (1 - smoothstep(0.78, 0.94, scrollProgress));
      envSilver.style.opacity = sOp.toFixed(3);
    }
    if (envDeep) {
      const dOp = smoothstep(0.74, 0.92, scrollProgress);
      envDeep.style.opacity = dOp.toFixed(3);
    }

    // 计算第二屏白色粒子尾迹的展开进度
    if (trailStage) {
      const rect = trailStage.getBoundingClientRect();
      const progress = clamp((window.innerHeight * 0.85 - rect.top) / (rect.height * 0.85), 0.15, 1);
      trailReveal = reducedMotion ? 1 : progress;
    }

    if (!paused && !document.hidden) startLoop();
  }

  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      applyScrollScene();
      scrollTicking = false;
    });
  }, { passive: true });

  // 顶部导航与右侧航段点高亮
  const sections = [...document.querySelectorAll('[data-section]')];
  const navLinks = [...document.querySelectorAll('[data-nav]')];
  const wpLinks = [...document.querySelectorAll('[data-wp]')];

  function setActiveSection(id) {
    navLinks.forEach(a => a.classList.toggle('active', a.dataset.nav === id));
    wpLinks.forEach(a => a.classList.toggle('active', a.dataset.wp === id));
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setActiveSection(entry.target.dataset.section);
      });
    }, { rootMargin: '-36% 0px -46% 0px' });
    sections.forEach(sec => io.observe(sec));
  }

  // --- 2. 首屏「涵」× 适度加粗 Rahull 星尘 Voyager（无回弹直接聚集） ---
  let W = 0, H = 0, DPR = 1;
  let particles = [];
  let animStart = performance.now();
  const DURATION = 1350;

  const hanImg = new Image();
  let hanReady = false;
  hanImg.onload = () => {
    hanReady = true;
    drawHero(performance.now());
  };
  hanImg.src = 'han-glyph.webp';

  function buildHeroParticles() {
    const src = window.VOYAGER_POINTS;
    if (!src || !src.pts) return;

    const targetCount = W <= 540 ? 340 : (W <= 980 ? 680 : 1100);
    const pts = src.pts.slice(0, targetCount);

    const isMobile = W <= 740;
    const lockW = isMobile ? Math.min(W * 0.78, 360) : Math.min(W * 0.39, 460);
    const lockH = lockW * (src.h / src.w);
    const cx = isMobile ? W * 0.46 : W * 0.31;
    const cy = isMobile ? H * 0.65 : H * 0.48;
    const x0 = cx - lockW * 0.5;
    const y0 = cy - lockH * 0.5;

    particles = pts.map(([nx, ny], i) => {
      const tx = x0 + (nx / src.w) * lockW;
      const ty = y0 + (ny / src.h) * lockH;
      const angle = (i * 2.399963) % (Math.PI * 2);
      const dist = 55 + ((i * 73) % 190);
      const sx = tx + Math.cos(angle) * dist;
      const sy = ty + Math.sin(angle) * dist * 0.58 - 45;
      const isGold = i % 2 === 0;
      return {
        tx, ty, sx, sy,
        delay: (i % 29) / 110,
        // 适度加粗后的星尘颗粒半径（0.88–1.48px）
        r: isGold ? (0.98 + (i % 5) * 0.12) : (0.85 + (i % 4) * 0.11),
        gold: isGold,
        phase: (i * 0.71) % (Math.PI * 2),
        twinkle: 0.014 + (i % 7) * 0.0028
      };
    });
    animStart = reducedMotion ? performance.now() - DURATION : performance.now();
  }

  function easeOutCubic(u) { return 1 - Math.pow(1 - u, 3); }

  let tick = 0;
  function drawHero(now) {
    if (!ctx || !W || !H) return;
    ctx.clearRect(0, 0, W, H);

    const globalT = reducedMotion ? 1 : Math.min(1, (now - animStart) / DURATION);
    const introEase = easeOutCubic(globalT);
    const disperse = Math.pow(heroScatter, 1.3);

    if (hanReady) {
      const isMobile = W <= 740;
      const lockW = isMobile ? Math.min(W * 0.78, 360) : Math.min(W * 0.39, 460);
      const cx = isMobile ? W * 0.46 : W * 0.31;
      const cy = isMobile ? H * 0.65 : H * 0.48;

      const hanH = lockW * 0.245;
      const hanW = hanH * (hanImg.naturalWidth / hanImg.naturalHeight);
      const hx = cx + lockW * 0.468 - hanW * 0.5;
      const hy = cy + lockW * 0.015 - hanH * 0.5 - heroScatter * 28;

      ctx.save();
      ctx.globalAlpha = 0.70 * (0.15 + 0.85 * introEase) * Math.max(0, 1 - heroScatter * 1.15);
      ctx.shadowColor = 'rgba(224, 187, 126, 0.25)';
      ctx.shadowBlur = 14;
      ctx.drawImage(hanImg, hx, hy, hanW, hanH);
      ctx.restore();
    }

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const localT = reducedMotion ? 1 : clamp((globalT - p.delay) / (1 - p.delay), 0, 1);
      const converge = easeOutCubic(localT);
      const k = 1 - converge * (1 - disperse);
      const x = p.tx + (p.sx - p.tx) * k;
      const y = p.ty + (p.sy - p.ty) * k - heroScatter * 24;

      const tw = reducedMotion ? 0.92 : (0.74 + 0.26 * Math.sin(tick * p.twinkle + p.phase));
      const alpha = tw * (0.15 + 0.85 * converge) * (1 - heroScatter * 0.55);
      ctx.fillStyle = p.gold
        ? `rgba(224, 187, 126, ${alpha})`
        : `rgba(250, 247, 240, ${alpha * 0.96})`;

      ctx.beginPath();
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- 3. 第二屏「旅行者白色粒子尾迹 / 推进器烟带」Canvas ---
  let TW = 0, TH = 0;
  let trailParticles = [];

  // 三次贝塞尔曲线：从左上角穿过三大章节节点，蜿蜒指向右下旅行者一号
  function cubicBezier(p0, p1, p2, p3, t) {
    const u = 1 - t;
    const tt = t * t, uu = u * u;
    return {
      x: uu * u * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + tt * t * p3.x,
      y: uu * u * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + tt * t * p3.y
    };
  }

  function getTrailAnchors() {
    if (window.innerWidth <= 740) {
      return [
        { x: 10, y: 12 },
        { x: 14, y: TH * 0.36 },
        { x: 6,  y: TH * 0.68 },
        { x: 10, y: TH - 12 }
      ];
    }
    return [
      { x: TW * 0.02, y: TH * 0.06 },
      { x: TW * 0.24, y: TH * 0.24 },
      { x: TW * 0.48, y: TH * 0.66 },
      { x: TW * 0.94, y: TH * 0.92 }
    ];
  }

  function buildTrailParticles() {
    if (!TW || !TH) return;
    const [p0, p1, p2, p3] = getTrailAnchors();
    const n = window.innerWidth <= 740 ? 180 : 420;
    trailParticles = [];
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const pt = cubicBezier(p0, p1, p2, p3, u);
      // 越靠近尾迹末端（新喷出的粒子）越紧密，越靠前段（较早飞过）扩散成柔和星尘烟雾
      const spread = (1 - u * 0.55) * (window.innerWidth <= 740 ? 8 : 24);
      const ang = (i * 2.399963) % (Math.PI * 2);
      const rad = ((i * 37) % 100) / 100 * spread;
      trailParticles.push({
        u,
        bx: pt.x + Math.cos(ang) * rad,
        by: pt.y + Math.sin(ang) * rad,
        r: (i % 7 === 0) ? (1.7 + (i % 3) * 0.45) : (0.65 + (i % 5) * 0.22),
        smoke: i % 9 === 0,
        phase: (i * 0.53) % (Math.PI * 2),
        drift: 0.7 + (i % 4) * 0.35
      });
    }
  }

  function drawTrail() {
    if (!tctx || !TW || !TH) return;
    tctx.clearRect(0, 0, TW, TH);
    const [p0, p1, p2, p3] = getTrailAnchors();

    // 1. 柔和的发动机白色烟雾光带（多道叠加发光曲线）
    tctx.save();
    tctx.lineCap = 'round';
    const steps = 48;
    const maxStep = Math.max(2, Math.floor(steps * trailReveal));

    // 外层微烟光晕
    tctx.beginPath();
    for (let i = 0; i <= maxStep; i++) {
      const pt = cubicBezier(p0, p1, p2, p3, i / steps);
      if (i === 0) tctx.moveTo(pt.x, pt.y);
      else tctx.lineTo(pt.x, pt.y);
    }
    tctx.strokeStyle = 'rgba(235, 242, 255, 0.11)';
    tctx.lineWidth = window.innerWidth <= 740 ? 10 : 22;
    tctx.stroke();

    // 中层明亮尾迹流
    tctx.strokeStyle = 'rgba(255, 252, 244, 0.26)';
    tctx.lineWidth = window.innerWidth <= 740 ? 3.5 : 6;
    tctx.stroke();

    // 核心细亮丝
    tctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
    tctx.lineWidth = 1.4;
    tctx.stroke();
    tctx.restore();

    // 2. 沿尾迹聚集漂浮的白色粒子群与微烟团
    for (let i = 0; i < trailParticles.length; i++) {
      const p = trailParticles[i];
      if (p.u > trailReveal) continue;
      const dx = reducedMotion ? 0 : Math.cos(tick * 0.015 + p.phase) * p.drift * 2.2;
      const dy = reducedMotion ? 0 : Math.sin(tick * 0.018 + p.phase) * p.drift * 2.2;
      const tw = 0.55 + 0.45 * Math.sin(tick * 0.025 + p.phase);

      if (p.smoke) {
        tctx.fillStyle = `rgba(240, 246, 255, ${(0.06 * tw).toFixed(3)})`;
        tctx.beginPath();
        tctx.arc(p.bx + dx, p.by + dy, p.r * 5.2, 0, Math.PI * 2);
        tctx.fill();
      } else {
        tctx.fillStyle = `rgba(255, 253, 248, ${(0.82 * tw).toFixed(3)})`;
        tctx.beginPath();
        tctx.arc(p.bx + dx, p.by + dy, p.r, 0, Math.PI * 2);
        tctx.fill();
      }
    }
  }

  function resizeAll() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas && ctx) {
      const rect = canvas.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      canvas.width = W * DPR;
      canvas.height = H * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      buildHeroParticles();
      drawHero(performance.now());
    }
    if (trailCanvas && tctx && trailStage) {
      const r2 = trailStage.getBoundingClientRect();
      TW = r2.width;
      TH = r2.height;
      trailCanvas.width = TW * DPR;
      trailCanvas.height = TH * DPR;
      tctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      buildTrailParticles();
      drawTrail();
    }
  }

  let rafId = null;
  function loop(now) {
    rafId = null;
    if (paused || document.hidden) return;
    tick++;
    if (heroVisible) drawHero(now);
    if (trailStage) {
      const r = trailStage.getBoundingClientRect();
      if (r.bottom > -120 && r.top < window.innerHeight + 120) drawTrail();
    }
    rafId = requestAnimationFrame(loop);
  }
  function startLoop() {
    if (rafId !== null || paused || document.hidden) return;
    rafId = requestAnimationFrame(loop);
  }

  window.addEventListener('resize', () => {
    resizeAll();
    applyScrollScene();
  });

  resizeAll();
  applyScrollScene();
  updateMotionState();
  if (!paused && !reducedMotion) startLoop();
  else {
    drawHero(performance.now());
    drawTrail();
  }
})();
