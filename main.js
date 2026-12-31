(() => {
  const control = document.getElementById('motion-toggle');
  const canvas = document.getElementById('voyager-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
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
    if (!paused && !document.hidden && heroVisible) startLoop();
  }
  if (control) {
    control.onclick = () => {
      paused = !paused;
      updateMotionState();
    };
  }
  document.addEventListener('visibilitychange', updateMotionState);

  // --- 1. 滚动驱动：旅行者一号航迹 + 4 段宇宙环境切换 ---
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // 关键航点（桌面端）：[p, left%, top%, scale, rotateDeg, opacity]
  const WAYPOINTS_DESKTOP = [
    [0.00, 73, 49, 0.96,   0, 0.95], // 01 启航：右侧前景
    [0.34, 86, 25, 0.54, -14, 0.42], // 02 行星际：右上巡航，避让学习航线正文
    [0.68, 13, 34, 0.45,  11, 0.44], // 03 前哨站：左侧深空掠过
    [1.00, 82, 68, 0.31,  -8, 0.34]  // 04 日球层外：远景剪影继续远行
  ];
  const WAYPOINTS_MOBILE = [
    [0.00, 56, 30, 0.90,   0, 0.88],
    [0.34, 82, 22, 0.46, -12, 0.24],
    [0.68, 18, 30, 0.40,  10, 0.24],
    [1.00, 78, 70, 0.30,  -8, 0.22]
  ];

  let scrollProgress = 0;
  let heroScatter = 0;
  let heroVisible = true;

  function applyScrollScene() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgress = clamp(window.scrollY / maxScroll, 0, 1);
    heroScatter = clamp(window.scrollY / (window.innerHeight * 0.72), 0, 1);
    heroVisible = window.scrollY < window.innerHeight * 1.15;

    // 分段插值旅行者一号航迹
    const pts = window.innerWidth <= 740 ? WAYPOINTS_MOBILE : WAYPOINTS_DESKTOP;
    let seg = pts.length - 2;
    for (let i = 0; i < pts.length - 1; i++) {
      if (scrollProgress <= pts[i + 1][0]) { seg = i; break; }
    }
    const a = pts[seg], b = pts[seg + 1];
    const t = smoothstep(a[0], b[0], scrollProgress);
    const lx = lerp(a[1], b[1], t);
    const ty = lerp(a[2], b[2], t);
    const sc = lerp(a[3], b[3], t);
    const rot = lerp(a[4], b[4], t);
    const op = lerp(a[5], b[5], t);

    if (probe) {
      probe.style.left = `${lx.toFixed(2)}%`;
      probe.style.top = `${ty.toFixed(2)}%`;
      probe.style.opacity = op.toFixed(3);
      probe.style.transform = `translate(-50%, -50%) scale(${sc.toFixed(3)}) rotate(${rot.toFixed(2)}deg)`;
    }

    // 背景深空视差与四段环境层淡入淡出
    if (sky) {
      sky.style.opacity = String((0.82 - scrollProgress * 0.24).toFixed(3));
    }
    if (starsLayer) {
      starsLayer.style.transform = `translate3d(0, ${(-scrollProgress * 58).toFixed(1)}px, 0)`;
    }
    if (envAmber) {
      const aOp = smoothstep(0.10, 0.30, scrollProgress) * (1 - smoothstep(0.50, 0.72, scrollProgress));
      envAmber.style.opacity = aOp.toFixed(3);
      if (ringPlanet) {
        ringPlanet.style.transform = `translate3d(${(scrollProgress * 36).toFixed(1)}px, ${(-scrollProgress * 42).toFixed(1)}px, 0)`;
      }
    }
    if (envSilver) {
      const sOp = smoothstep(0.45, 0.66, scrollProgress) * (1 - smoothstep(0.80, 0.96, scrollProgress));
      envSilver.style.opacity = sOp.toFixed(3);
    }
    if (envDeep) {
      const dOp = smoothstep(0.72, 0.94, scrollProgress);
      envDeep.style.opacity = dOp.toFixed(3);
    }

    if (heroVisible && !paused && !document.hidden) startLoop();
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
    }, { rootMargin: '-38% 0px -45% 0px' });
    sections.forEach(sec => io.observe(sec));
  }

  // --- 2. 首屏「涵」× 真实 Rahull 极细星丝 Voyager 粒子引擎（无回弹直接聚集） ---
  let W = 0, H = 0, DPR = 1;
  let particles = [];
  let animStart = performance.now();
  const DURATION = 1350;
  let rafId = null;

  const hanImg = new Image();
  let hanReady = false;
  hanImg.onload = () => {
    hanReady = true;
    drawFrame(performance.now());
  };
  hanImg.src = 'han-glyph.webp';

  function buildParticles() {
    const src = window.VOYAGER_POINTS;
    if (!src || !src.pts) return;

    // 按设备屏幕尺寸自动分级粒子数，保证不同性能设备均丝滑
    const targetCount = W <= 540 ? 280 : (W <= 980 ? 520 : 860);
    const pts = src.pts.slice(0, targetCount);

    // 桌面端锁在左侧视觉重心（给右侧旅行者一号留出呼吸空间），移动端居中靠下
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
        delay: (i % 29) / 110, // 0..0.26 错峰启程，直接汇聚无回弹
        r: isGold ? (0.72 + (i % 5) * 0.11) : (0.58 + (i % 4) * 0.10),
        gold: isGold,
        phase: (i * 0.71) % (Math.PI * 2),
        twinkle: 0.014 + (i % 7) * 0.0028
      };
    });
    animStart = reducedMotion ? performance.now() - DURATION : performance.now();
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    W = rect.width;
    H = rect.height;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildParticles();
    drawFrame(performance.now());
  }

  function easeOutCubic(u) { return 1 - Math.pow(1 - u, 3); }

  let tick = 0;
  function drawFrame(now) {
    if (!ctx || !W || !H) return;
    tick++;
    ctx.clearRect(0, 0, W, H);

    const globalT = reducedMotion ? 1 : Math.min(1, (now - animStart) / DURATION);
    const introEase = easeOutCubic(globalT);
    const disperse = Math.pow(heroScatter, 1.3);

    // 1. 单字「涵」：忠实按用户设定参数（大小75%、X=74%、Y=46%、透明度70%）相对 Voyager 锁位
    if (hanReady) {
      const isMobile = W <= 740;
      const lockW = isMobile ? Math.min(W * 0.78, 360) : Math.min(W * 0.39, 460);
      const cx = isMobile ? W * 0.46 : W * 0.31;
      const cy = isMobile ? H * 0.65 : H * 0.48;

      // 在用户 760×380 预演坐标系中：Voyager 居中(50%,45%)宽约51%，涵在(74%,46%)高约92px
      // 换算为相对 Voyager 锚点：偏移 +0.468 * lockW，垂直 +0.02 * lockW，高度 0.236 * lockW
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

    // 2. Rahull 极细星丝 Voyager（直接聚集，无弹簧回弹，下拉吹散融入星海）
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const localT = reducedMotion ? 1 : clamp((globalT - p.delay) / (1 - p.delay), 0, 1);
      const converge = easeOutCubic(localT);
      const k = 1 - converge * (1 - disperse);
      const x = p.tx + (p.sx - p.tx) * k;
      const y = p.ty + (p.sy - p.ty) * k - heroScatter * 24;

      const tw = reducedMotion ? 0.92 : (0.72 + 0.28 * Math.sin(tick * p.twinkle + p.phase));
      const alpha = tw * (0.15 + 0.85 * converge) * (1 - heroScatter * 0.55);
      ctx.fillStyle = p.gold
        ? `rgba(224, 187, 126, ${alpha})`
        : `rgba(250, 247, 240, ${alpha * 0.96})`;

      ctx.beginPath();
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function loop(now) {
    rafId = null;
    if (paused || document.hidden || !heroVisible) return;
    drawFrame(now);
    rafId = requestAnimationFrame(loop);
  }

  function startLoop() {
    if (rafId !== null || paused || document.hidden || !heroVisible) return;
    rafId = requestAnimationFrame(loop);
  }

  window.addEventListener('resize', () => {
    resizeCanvas();
    applyScrollScene();
  });

  // 初始化
  resizeCanvas();
  applyScrollScene();
  updateMotionState();
  if (!paused && !reducedMotion) startLoop();
  else drawFrame(performance.now());
})();
