/**
 * Interactive Verlet cloth simulation for the Silk Hero.
 * The cloth hangs from pinned suspension points along the top edge,
 * ripples gently in ambient air, and yields/pulls directly under the cursor.
 */
(() => {
  const hero = document.getElementById("silkHero");
  const canvas = document.getElementById("silkCanvas");
  if (!hero || !canvas) return;

  const ctx = canvas.getContext("2d");
  const COLS = 40;
  const ROWS = 22;
  const GRAVITY = 0.22;
  const DAMPING = 0.968;
  const ITERATIONS = 5;

  let width = 0;
  let height = 0;
  let spacingX = 24;
  let spacingY = 24;
  let points = [];
  let links = [];

  const pointer = {
    x: 0,
    y: 0,
    prevX: 0,
    prevY: 0,
    active: false,
    down: false,
  };

  function buildCloth() {
    points = [];
    links = [];

    const padX = Math.max(24, width * 0.03);
    const usableW = width - padX * 2;
    const usableH = height * 0.94;
    spacingX = usableW / (COLS - 1);
    spacingY = usableH / (ROWS - 1);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = padX + c * spacingX;
        const y = 8 + r * spacingY;
        // Pin suspension points along the top rail every 4 columns so silk drapes naturally.
        const pinned = r === 0 && (c % 4 === 0 || c === COLS - 1);
        points.push({
          x,
          y,
          oldX: x,
          oldY: y,
          pinned,
        });
      }
    }

    const idx = (r, c) => r * COLS + c;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (c < COLS - 1) {
          links.push({ a: idx(r, c), b: idx(r, c + 1), rest: spacingX * 0.995 });
        }
        if (r < ROWS - 1) {
          links.push({ a: idx(r, c), b: idx(r + 1, c), rest: spacingY });
        }
        // Subtle shear diagonal constraints prevent cloth collapse while keeping soft drape.
        if (r < ROWS - 1 && c < COLS - 1) {
          const diag = Math.hypot(spacingX, spacingY);
          links.push({ a: idx(r, c), b: idx(r + 1, c + 1), rest: diag, shear: true });
        }
      }
    }
  }

  function resize() {
    const rect = hero.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildCloth();
  }

  function updatePointer(e) {
    const rect = canvas.getBoundingClientRect();
    const nx = e.clientX - rect.left;
    const ny = e.clientY - rect.top;
    if (!pointer.active) {
      pointer.prevX = nx;
      pointer.prevY = ny;
    } else {
      pointer.prevX = pointer.x;
      pointer.prevY = pointer.y;
    }
    pointer.x = nx;
    pointer.y = ny;
    pointer.active = true;
  }

  hero.addEventListener("pointermove", updatePointer);
  hero.addEventListener("pointerdown", (e) => {
    pointer.down = true;
    updatePointer(e);
  });
  window.addEventListener("pointerup", () => {
    pointer.down = false;
  });
  hero.addEventListener("pointerleave", () => {
    pointer.active = false;
    pointer.down = false;
  });

  function step(timeMs) {
    const t = timeMs * 0.001;
    const vxPointer = Math.max(-28, Math.min(28, pointer.x - pointer.prevX));
    const vyPointer = Math.max(-28, Math.min(28, pointer.y - pointer.prevY));
    const pullRadius = pointer.down ? 175 : 135;
    const pullStrength = pointer.down ? 0.58 : 0.34;

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (p.pinned) continue;

      const vx = (p.x - p.oldX) * DAMPING;
      const vy = (p.y - p.oldY) * DAMPING;
      p.oldX = p.x;
      p.oldY = p.y;

      // Gentle ambient breeze keeps hanging folds subtly alive.
      const breeze = Math.sin(t * 1.15 + p.x * 0.011 + p.y * 0.008) * 0.045;
      p.x += vx + breeze;
      p.y += vy + GRAVITY;

      if (pointer.active) {
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < pullRadius) {
          const falloff = Math.pow(1 - dist / pullRadius, 1.6);
          // Pull cloth smoothly with cursor motion + gentle inward pinch.
          p.x += vxPointer * falloff * pullStrength - dx * falloff * (pointer.down ? 0.09 : 0.03);
          p.y += vyPointer * falloff * pullStrength - dy * falloff * (pointer.down ? 0.09 : 0.03);
        }
      }
    }

    pointer.prevX = pointer.x;
    pointer.prevY = pointer.y;

    for (let iter = 0; iter < ITERATIONS; iter++) {
      for (let i = 0; i < links.length; i++) {
        const link = links[i];
        const a = points[link.a];
        const b = points[link.b];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const diff = (link.rest - dist) / dist;
        const stiffness = link.shear ? 0.25 : 0.55;
        const offsetX = dx * diff * stiffness;
        const offsetY = dy * diff * stiffness;

        if (!a.pinned && !b.pinned) {
          a.x -= offsetX * 0.5;
          a.y -= offsetY * 0.5;
          b.x += offsetX * 0.5;
          b.y += offsetY * 0.5;
        } else if (a.pinned && !b.pinned) {
          b.x += offsetX;
          b.y += offsetY;
        } else if (!a.pinned && b.pinned) {
          a.x -= offsetX;
          a.y -= offsetY;
        }
      }
    }
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function shadeColor(lightFactor) {
    // Palette blend: shadow #b6ab9c (182,171,156) -> base #ece6de (236,230,222) -> sheen #fdfefe / #b9c5cf
    if (lightFactor < 0.5) {
      const k = lightFactor * 2;
      const r = Math.round(lerp(196, 236, k));
      const g = Math.round(lerp(185, 230, k));
      const b = Math.round(lerp(172, 222, k));
      return `rgb(${r}, ${g}, ${b})`;
    }
    const k = (lightFactor - 0.5) * 2;
    const r = Math.round(lerp(236, 245, k));
    const g = Math.round(lerp(230, 248, k));
    const b = Math.round(lerp(222, 250, k));
    return `rgb(${r}, ${g}, ${b})`;
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    const restArea = spacingX * spacingY;
    for (let r = 0; r < ROWS - 1; r++) {
      for (let c = 0; c < COLS - 1; c++) {
        const p00 = points[r * COLS + c];
        const p10 = points[r * COLS + c + 1];
        const p11 = points[(r + 1) * COLS + c + 1];
        const p01 = points[(r + 1) * COLS + c];

        // Estimate surface fold & light reflection from quad compression and horizontal tilt.
        const area =
          Math.abs(
            (p10.x - p00.x) * (p01.y - p00.y) - (p01.x - p00.x) * (p10.y - p00.y)
          ) || restArea;
        const compression = Math.max(0.45, Math.min(1.45, area / restArea));
        const slant = ((p10.y - p00.y) + (p01.x - p00.x)) / (spacingX + spacingY);
        const light = Math.max(0.05, Math.min(0.98, 0.52 + (compression - 1) * 0.65 - slant * 0.45));

        ctx.beginPath();
        ctx.moveTo(p00.x, p00.y);
        ctx.lineTo(p10.x, p10.y);
        ctx.lineTo(p11.x, p11.y);
        ctx.lineTo(p01.x, p01.y);
        ctx.closePath();

        ctx.fillStyle = shadeColor(light);
        ctx.fill();

        // Subtle slate-blue silk sheen on bright crests
        if (light > 0.72) {
          ctx.fillStyle = `rgba(185, 197, 207, ${(light - 0.72) * 0.55})`;
          ctx.fill();
        }

        // Faint woven thread lines for tactile fabric texture
        ctx.strokeStyle = "rgba(182, 171, 156, 0.14)";
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
    }

    // Draw subtle top suspension grommets where the silk hangs
    for (let c = 0; c < COLS; c++) {
      const p = points[c];
      if (!p.pinned) continue;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = "#1f1f1f";
      ctx.fill();
    }
  }

  function loop(timeMs) {
    step(timeMs);
    draw();
    requestAnimationFrame(loop);
  }

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(loop);
})();
