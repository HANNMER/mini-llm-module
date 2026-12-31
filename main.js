(() => {
  const control = document.getElementById('motion-toggle');
  const canvas = document.getElementById('voyager-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const starsLayer = document.getElementById('stars-layer');
  const envAmber = document.getElementById('env-amber');
  const envSilver = document.getElementById('env-silver');
  const envDeep = document.getElementById('env-deep');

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
      if (paused) syncScroll();
      updateMotionState();
    };
  }
  document.addEventListener('visibilitychange', updateMotionState);

  let heroScatter = 0;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  function smoothstep(start, end, value) {
    const fraction = clamp((value - start) / (end - start), 0, 1);
    return fraction * fraction * (3 - 2 * fraction);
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
    const lockW = isMobile ? Math.min(W * 0.78, 360) : Math.min(W * 0.355, 510);
    const lockH = lockW * (src.h / src.w);
    const cx = isMobile ? W * 0.46 : W * 0.262;
    const cy = isMobile ? H * 0.625 : H * 0.435;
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
      const lockW = isMobile ? Math.min(W * 0.78, 360) : Math.min(W * 0.355, 510);
      const cx = isMobile ? W * 0.46 : W * 0.262;
      const cy = isMobile ? H * 0.625 : H * 0.435;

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

  const sections = [...document.querySelectorAll('[data-section]')];
  const navigation = document.querySelectorAll('[data-wp], [data-nav]');
  const orbit = document.querySelector('.orbit');
  const path = orbit.querySelector('canvas');
  const backdrops = [null, envAmber, envSilver, envDeep];
  const horizon = document.querySelector('.horizon');
  const compact = matchMedia('(max-width:740px), (max-aspect-ratio:1/1)');

  function drawRoute() {
    const width = orbit.clientWidth;
    const height = orbit.clientHeight;
    path.width = width * 2;
    path.height = height * 2.46;
    path.style.height = '123%';
    const route = path.getContext('2d');
    route.scale(2, 2);

    const [architecture, training, inference] = [...orbit.querySelectorAll('a')].map(
      link => [link.offsetLeft, link.offsetTop + 14]
    );
    // Control points are fractions of the drawing area so the curve fits both layouts.
    const segments = compact.matches ? [
      [[0, -4], [.044, .013], [.078, .039], architecture],
      [architecture, [.025, .39], [.245, .29], training],
      [training, [.237, .618], [.055, .57], inference],
      [inference, [.155, 1.135], [.638, 1.17], [width * .95, height * .95]]
    ] : [
      [[0, -4], [.069, .02], [.084, .032], architecture],
      [architecture, [.073, .446], [.38, .253], training],
      [training, [.34, .69], [.202, .55], inference],
      [inference, [.123, 1.225], [.68, 1.245], [width * .92, height * .43]]
    ];
    const line = new Path2D();
    line.moveTo(...segments[0][0]);
    let seed = 3749;
    function random() {
      seed = seed * 16807 % 2147483647;
      return seed / 2147483647;
    }

    for (const [start, first, second, end] of segments) {
      const control1 = [first[0] * width, first[1] * height];
      const control2 = [second[0] * width, second[1] * height];
      line.bezierCurveTo(...control1, ...control2, ...end);
      for (let j = 0; j < 330; j++) {
        const t = j / 330;
        const u = 1 - t;
        const point = axis => u ** 3 * start[axis] + 3 * u * u * t * control1[axis]
          + 3 * u * t * t * control2[axis] + t ** 3 * end[axis];
        const spread = random() ** 3 * (compact.matches ? 9 : 18);
        route.fillStyle = `rgba(245,214,165,${.08 + random() * .51})`;
        route.beginPath();
        route.arc(point(0) + (random() - .5) * spread, point(1) + (random() - .5) * spread,
          .25 + random() * .82, 0, 2 * Math.PI);
        route.fill();
      }
    }
    route.strokeStyle = '#e3ca9980';
    route.lineWidth = .9;
    route.stroke(line);
  }

  // Screen position (%), zoom (inverse distance), yaw, pitch and roll (radians).
  // Even rows frame the four sections. Odd rows guide the transitions.
  const desktopPath = [
    [70, 43, .86, -.46, .60, -.19],
    [54, 57, .605, -1.2, .25, -.48],
    [75, 46, .45, -1.87, -.04, -.12],
    [49, 53, 2.82, -.29, .37, .47],
    [24, 48, .83, .97, .56, .31],
    [49, 34, .456, 2.06, .25, -.19],
    [73, 47, .31, 3.14, .53, -.84]
  ];
  const phonePath = [
    [57, 31, 1.14, -.46, .60, -.19],
    [37, 35, .825, -1.2, .25, -.50],
    [60, 23, .61, -1.87, -.04, -.12],
    [51, 47, 3.11, -.29, .37, .47],
    [37, 22, .74, .97, .56, .31],
    [48, 36, .545, 2.06, .25, -.19],
    [64, 22, .425, 3.14, .53, -.84]
  ];

  function sampleFlight(path, progress) {
    const lastSegment = path.length - 2;
    const segment = Math.min(lastSegment, Math.floor(progress));
    const t = progress - segment;
    return path[segment].map((start, axis) => {
      const before = path[Math.max(segment - 1, 0)][axis];
      const end = path[segment + 1][axis];
      const after = path[Math.min(segment + 2, lastSegment + 1)][axis];

      // Shape-preserving interpolation keeps the first and last transitions receding.
      if (axis === 2) {
        const slope = (left, right) => left * right <= 0 ? 0 : 2 * left * right / (left + right);
        const startSlope = segment === 0 ? end - start : slope(start - before, end - start);
        const endSlope = segment === lastSegment ? end - start : slope(end - start, after - end);
        return start + (end - start) * t * t * (3 - 2 * t)
          + t * (1 - t) * ((1 - t) * startSlope - t * endSlope);
      }
      return start + .5 * t * ((end - before) + t * ((2 * before - 5 * start + 4 * end - after)
        + t * (3 * (start - end) + after - before)));
    });
  }

  // Scroll positions are measured in sections. The camera can cover at most
  // 1.25 sections per second, even if the browser scrolls several at once.
  const maxFlightSpeed = 1.25;
  const easeTime = 0.14;
  const arrivalTolerance = 0.004;
  let anchors = [];
  let scrollProgress = 0;
  let flightProgress = 0;
  let presentedScroll;
  let presentedFlight;
  let phase = 0;
  let last = 0;
  let active = -1;
  let rafId = null;

  function syncScroll() {
    const index = clamp(anchors.findLastIndex(anchor => anchor <= scrollY + 1), 0, anchors.length - 2);
    const start = anchors[index];
    const end = anchors[index + 1];
    scrollProgress = index + clamp((scrollY - start) / (end - start), 0, 1);
    if (paused) {
      flightProgress = scrollProgress;
      drawScene(performance.now());
    }
  }

  function presentSection() {
    const nearest = Math.round(scrollProgress);
    const arrived = Math.abs(nearest - scrollProgress) <= arrivalTolerance
      && flightProgress === scrollProgress;
    document.body.classList.toggle('in-flight', !arrived);
    if (nearest === active || !arrived) return;
    active = nearest;
    navigation.forEach(link => {
      const selected = link.hash === '#' + sections[active].id;
      link.classList.toggle('active', selected);
      if (selected) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function updatePresentation() {
    if (scrollProgress === presentedScroll && flightProgress === presentedFlight) return;
    presentedScroll = scrollProgress;
    presentedFlight = flightProgress;
    horizon.style.opacity = 1 - smoothstep(0, .76, flightProgress);
    horizon.style.transform = `translateY(${Math.min(1, flightProgress) * 32}%)`;
    heroScatter = clamp(scrollProgress * 1.6, 0, 1);
    canvas.style.opacity = 1 - smoothstep(.18, .54, scrollProgress);

    for (let index = 1; index < sections.length; index++) {
      const distance = scrollProgress - index;
      const inView = 1 - smoothstep(.04, .35, Math.abs(distance));
      const arrival = 1 - smoothstep(.02, .27, Math.abs(flightProgress - index));
      const scene = sections[index].firstElementChild;
      const opacity = inView * arrival;
      scene.style.opacity = opacity;
      scene.style.transform = `translateY(${-50 + distance * 74}%)`;
      scene.style.pointerEvents = opacity < .8 ? 'none' : 'auto';
      backdrops[index].style.opacity = 1 - smoothstep(0, 1, Math.abs(flightProgress - index));
    }
    presentSection();
    starsLayer.style.transform = `translateY(${-30 * flightProgress}px)`;
  }

  function drawScene(now) {
    updatePresentation();
    const [x, y, zoom, yaw, pitch, roll] = sampleFlight(
      compact.matches ? phonePath : desktopPath, flightProgress * 2
    );
    const t = phase / 1000;
    window.showShip(
      x + .60 * Math.sin(t * .43), y + .46 * Math.sin(t * .63), zoom,
      yaw + .04 * Math.sin(t * .47), pitch + .025 * Math.sin(t * .55),
      roll + .03 * Math.sin(t * .47), now, flightProgress, paused
    );
    if (scrollProgress < .55) drawHero(now);
  }

  function loop(now) {
    rafId = null;
    if (document.hidden || paused) return;
    if (now - last >= 32) {
      const elapsed = Math.min(70, now - last);
      const seconds = elapsed / 1000;
      const difference = scrollProgress - flightProgress;
      const maxStep = maxFlightSpeed * seconds;

      if (Math.abs(difference) <= Math.min(arrivalTolerance, maxStep)) {
        flightProgress = scrollProgress;
      } else {
        const easedStep = difference * (1 - Math.exp(-seconds / easeTime));
        flightProgress += clamp(easedStep, -maxStep, maxStep);
      }
      phase += elapsed;
      last = now;
      tick++;
      drawScene(now);
    }
    startLoop();
  }

  function startLoop() {
    if (rafId === null && !paused && !document.hidden) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function resize() {
    DPR = Math.min(1.5, devicePixelRatio);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildHeroParticles();
    drawRoute();
    anchors = sections.map(section => section.offsetTop);
    syncScroll();
    flightProgress = scrollProgress;
    drawScene(performance.now());
  }

  // Some browsers treat a large wheel event as a direct position jump and
  // bypass intermediate snap points. Limit that event to the adjacent stop.
  function limitWheelJump(event) {
    if (!event.cancelable || event.ctrlKey || event.shiftKey
        || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;

    const current = Math.round(scrollProgress);
    const direction = Math.sign(event.deltaY);
    const adjacent = anchors[current + direction];
    if (adjacent === undefined) return;

    const sectionHeight = Math.abs(adjacent - anchors[current]);
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? sectionHeight : 1;
    if (Math.abs(event.deltaY * unit) < sectionHeight) return;

    event.preventDefault();
    window.scrollTo({ top: adjacent, behavior: paused ? 'instant' : 'smooth' });
  }

  window.addEventListener('resize', resize);
  window.addEventListener('wheel', limitWheelJump, { passive: false });
  window.addEventListener('scroll', syncScroll, { passive: true });
  window.addEventListener('pageshow', () => {
    syncScroll();
    flightProgress = scrollProgress;
    drawScene(performance.now());
  });
  window.addEventListener('ready3d', () => drawScene(performance.now()));
  resize();
  updateMotionState();
})();
