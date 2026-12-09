/* ==========================================================================
   Mana is the best 🍵🐨
   All the little interactive bits.
   ========================================================================== */

(() => {
  'use strict';

  window.__mana = true;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const rand = (lo, hi) => Math.random() * (hi - lo) + lo;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  const docEl = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Run each feature on its own, so one hiccup never breaks the rest of the page.
  const safe = (name, fn) => {
    try {
      fn();
    } catch (err) {
      console.warn('[mana] ' + name + ' hiccup:', err);
    }
  };

  // Fire a callback once, the first time an element scrolls into view.
  const onVisible = (el, cb, threshold = 0.4) => {
    if (!('IntersectionObserver' in window)) {
      cb();
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          io.disconnect();
          cb();
        }
      });
    }, { threshold });
    io.observe(el);
  };

  // Wrap every word of an element in <span class="w"> (keeps <em> etc. intact).
  const splitWords = (root) => {
    const words = [];
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(part));
              return;
            }
            const span = document.createElement('span');
            span.className = 'w';
            span.textContent = part;
            frag.appendChild(span);
            words.push(span);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          walk(child);
        }
      });
    };
    walk(root);
    words.forEach((w, i) => w.style.setProperty('--wi', i));
    return words;
  };

  /* ------------------------------------------------------------------------
     Scroll / resize frame loop
     ------------------------------------------------------------------------ */

  const frameTasks = [];
  let ticking = false;
  const requestFrame = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      frameTasks.forEach((task) => safe('frame', task));
    });
  };
  window.addEventListener('scroll', requestFrame, { passive: true });
  window.addEventListener('resize', requestFrame);

  /* ------------------------------------------------------------------------
     Toast
     ------------------------------------------------------------------------ */

  const toastEl = $('.toast');
  let toastTimer = null;
  const toast = (msg, ms = 2800) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), ms);
  };

  /* ------------------------------------------------------------------------
     Emoji confetti
     ------------------------------------------------------------------------ */

  const MAX_PARTICLES = 180;
  let liveParticles = 0;

  const burst = (x, y, options = {}) => {
    if (!Element.prototype.animate) return;
    const o = Object.assign({
      emojis: ['💚', '🌸', '✨'],
      count: 10,
      angle: -Math.PI / 2,       // direction of travel (up)
      spread: Math.PI * 2,       // how wide the cone is
      speed: [120, 260],         // px travelled in one "duration"
      gravity: 400,              // px pulled down over one "duration"
      duration: [900, 1400],     // ms
      size: [16, 26],            // px
    }, options);

    const n = Math.min(o.count, MAX_PARTICLES - liveParticles);
    for (let i = 0; i < n; i++) {
      const el = document.createElement('span');
      el.className = 'particle';
      el.setAttribute('aria-hidden', 'true');
      el.textContent = pick(o.emojis);
      el.style.fontSize = rand(o.size[0], o.size[1]).toFixed(1) + 'px';
      document.body.appendChild(el);
      liveParticles++;

      const a = o.angle + rand(-o.spread / 2, o.spread / 2);
      const v = rand(o.speed[0], o.speed[1]);
      const vx = Math.cos(a) * v;
      const vy = Math.sin(a) * v;
      const spin = rand(-280, 280);
      const steps = 10;
      const frames = [];
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const px = x + vx * t;
        const py = y + vy * t + 0.5 * o.gravity * t * t;
        frames.push({
          transform: `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(spin * t).toFixed(1)}deg) scale(${s === 0 ? 0.3 : 1})`,
          opacity: t > 0.7 ? (1 - t) / 0.3 : 1,
        });
      }
      const anim = el.animate(frames, {
        duration: rand(o.duration[0], o.duration[1]),
        easing: 'linear',
        fill: 'forwards',
      });
      const cleanup = () => {
        el.remove();
        liveParticles--;
      };
      anim.onfinish = cleanup;
      anim.oncancel = cleanup;
    }
  };

  const koalaRain = (count = 26) => {
    const w = window.innerWidth;
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        burst(rand(20, w - 20), -40, {
          emojis: ['🐨', '🐨', '🐨', '💚', '🍵'],
          count: 1,
          angle: Math.PI / 2,
          spread: 0.5,
          speed: [150, 400],
          gravity: 1400,
          duration: [1700, 2500],
          size: [24, 40],
        });
      }, i * 55);
    }
  };

  /* ------------------------------------------------------------------------
     Split headings into words (before reveals kick in)
     ------------------------------------------------------------------------ */

  safe('chalk words', () => {
    const chalk = $('.chalk-title');
    if (chalk) splitWords(chalk);
  });

  /* ------------------------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------------------------ */

  safe('reveal', () => {
    const els = $$('.reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach((el) => io.observe(el));
  });

  /* ------------------------------------------------------------------------
     Scroll progress + the koala riding along
     ------------------------------------------------------------------------ */

  safe('progress', () => {
    const bar = $('.progress__bar');
    const koala = $('.progress__koala');
    if (!bar || !koala) return;

    frameTasks.push(() => {
      const max = docEl.scrollHeight - window.innerHeight;
      const p = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
      const w = docEl.clientWidth;
      bar.style.transform = `scaleX(${p})`;
      koala.style.transform = `translateX(${clamp(p * w - 14, 0, w - 30)}px)`;
    });

    let found = false;
    koala.addEventListener('click', () => {
      koalaRain();
      toast(found ? 'More koalas, coming right up 🐨' : 'You found the secret koala! 🐨');
      found = true;
    });
  });

  /* ------------------------------------------------------------------------
     Hero: sticker parallax + bouncy letters
     ------------------------------------------------------------------------ */

  safe('hero', () => {
    const stickers = $$('.sticker');
    let mx = 0;
    let my = 0;

    if (!reduceMotion && stickers.length) {
      frameTasks.push(() => {
        const y = window.scrollY;
        if (y > window.innerHeight * 1.3) return;
        stickers.forEach((s) => {
          const depth = parseFloat(s.dataset.depth || '0.3');
          s.style.translate = `${(mx * depth * 40).toFixed(1)}px ${(y * depth * -0.55 + my * depth * 40).toFixed(1)}px`;
        });
      });

      if (finePointer) {
        window.addEventListener('pointermove', (e) => {
          if (window.scrollY > window.innerHeight) return;
          mx = e.clientX / window.innerWidth - 0.5;
          my = e.clientY / window.innerHeight - 0.5;
          requestFrame();
        }, { passive: true });
      }
    }

    $$('.hero__letter > span').forEach((letter) => {
      const boing = () => {
        letter.classList.remove('boing');
        void letter.offsetWidth; // restart the animation
        letter.classList.add('boing');
      };
      letter.addEventListener('pointerenter', boing);
      letter.addEventListener('click', boing);
      letter.addEventListener('animationend', () => letter.classList.remove('boing'));
    });
  });

  /* ------------------------------------------------------------------------
     Tap anywhere for little sparkles
     ------------------------------------------------------------------------ */

  safe('sparkles', () => {
    document.addEventListener('click', (e) => {
      if (e.target.closest('button, a, input, video, [role="button"], .koala-overlay')) return;
      burst(e.clientX, e.clientY, {
        emojis: ['💚', '🌸', '✨', '💗'],
        count: 6,
        speed: [70, 170],
        gravity: 260,
        duration: [700, 1100],
        size: [12, 22],
      });
    });
  });

  /* ------------------------------------------------------------------------
     Sakura petals
     ------------------------------------------------------------------------ */

  safe('petals', () => {
    const canvas = $('.petals');
    if (!canvas || reduceMotion || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const COLORS = ['#ffc7d5', '#fbb3c6', '#ffd9e2', '#f7a6bc', '#ffe3ea'];
    const petals = [];
    let W = 0;
    let H = 0;
    let base = 16;
    let extra = 0;
    let last = performance.now();

    const resize = (force) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      // Mobile browsers resize constantly as the toolbar hides; ignore small height changes.
      if (!force && w === W && Math.abs(h - H) < 140) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = w;
      H = h;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      base = Math.round(clamp((W * H) / 45000, 9, 28));
    };

    const spawn = (p, anywhere) => {
      p.x = rand(-20, W + 20);
      p.y = anywhere ? rand(-H * 0.2, H) : rand(-80, -20);
      p.size = rand(5, 10.5);
      p.vy = rand(0.45, 1.05);
      p.vx = rand(-0.1, 0.45);
      p.sway = rand(0.3, 1.1);
      p.phase = rand(0, Math.PI * 2);
      p.rot = rand(0, Math.PI * 2);
      p.vr = rand(-0.025, 0.025);
      p.flip = rand(0, Math.PI * 2);
      p.vf = rand(0.015, 0.05);
      p.color = pick(COLORS);
      p.alpha = rand(0.6, 0.95);
      return p;
    };

    const draw = (p) => {
      const s = p.size;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(Math.max(0.15, Math.abs(Math.cos(p.flip))), 1);
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, s);
      ctx.bezierCurveTo(-s * 0.95, s * 0.35, -s * 0.75, -s * 0.85, -s * 0.22, -s);
      ctx.lineTo(0, -s * 0.72); // the little notch at the tip of a sakura petal
      ctx.lineTo(s * 0.22, -s);
      ctx.bezierCurveTo(s * 0.75, -s * 0.85, s * 0.95, s * 0.35, 0, s);
      ctx.fill();
      ctx.restore();
    };

    const tick = (now) => {
      const dt = clamp((now - last) / 16.67, 0, 3);
      last = now;
      ctx.clearRect(0, 0, W, H);
      const want = base + extra;
      while (petals.length < want) petals.push(spawn({}, false));
      for (let i = petals.length - 1; i >= 0; i--) {
        const p = petals[i];
        p.phase += 0.015 * dt;
        p.x += (p.vx + Math.sin(p.phase) * p.sway * 0.5) * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        p.flip += p.vf * dt;
        if (p.y > H + 30 || p.x > W + 40 || p.x < -40) {
          if (petals.length > want) {
            petals.splice(i, 1);
            continue;
          }
          spawn(p, false);
        }
        draw(p);
      }
      requestAnimationFrame(tick);
    };

    resize(true);
    for (let i = 0; i < base; i++) petals.push(spawn({}, true));
    window.addEventListener('resize', () => resize(false));
    requestAnimationFrame(tick);

    // A little extra petal weather while Exhibit C (the beauty) is on screen.
    const beauty = $('#exhibit-c');
    if (beauty && 'IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          extra = entry.isIntersecting ? Math.round(base * 1.3) : 0;
        });
      }, { threshold: 0.1 }).observe(beauty);
    }
  });

  /* ------------------------------------------------------------------------
     Exhibit A: holographic player card tilt
     ------------------------------------------------------------------------ */

  safe('player card', () => {
    const card = $('.player-card');
    if (!card || !finePointer || reduceMotion) return;
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.transform = `rotateX(${((0.5 - py) * 12).toFixed(2)}deg) rotateY(${((px - 0.5) * 14).toFixed(2)}deg) scale(1.02)`;
      card.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
      card.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });

  /* ------------------------------------------------------------------------
     Exhibit B: pop quiz (every answer is correct)
     ------------------------------------------------------------------------ */

  safe('quiz', () => {
    const quiz = $('.quiz');
    if (!quiz) return;
    const result = $('.quiz__result', quiz);
    const options = $$('.quiz__opt', quiz);
    let celebrated = false;

    options.forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.classList.add('is-correct');
        btn.setAttribute('aria-pressed', 'true');
        result.textContent = btn.dataset.reply;
        result.classList.remove('pop');
        void result.offsetWidth;
        result.classList.add('pop');

        const r = btn.getBoundingClientRect();
        burst(r.right - 32, r.top + r.height / 2, {
          emojis: ['💯', '⭐', '✏️', '🍎'],
          count: 9,
          speed: [140, 280],
          gravity: 520,
          size: [16, 26],
        });

        if (!celebrated && options.every((o) => o.classList.contains('is-correct'))) {
          celebrated = true;
          setTimeout(() => toast("Perfect score: 410/100. Teacher's pet! 🍎"), 500);
        }
      });
    });
  });

  /* ------------------------------------------------------------------------
     Exhibit C: scroll-scrubbed words
     ------------------------------------------------------------------------ */

  safe('scrub', () => {
    const wrap = $('.beauty-scroll');
    const text = $('[data-scrub-text]');
    if (!wrap || !text) return;
    if (reduceMotion) {
      docEl.classList.add('no-scrub');
      return;
    }
    const words = splitWords(text);
    const shown = new Array(words.length).fill(-1);

    frameTasks.push(() => {
      const r = wrap.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.bottom < -vh || r.top > vh * 1.5) return;
      const start = vh * 0.45;
      const span = Math.max(1, r.height - vh * 1.25);
      const p = clamp((start - r.top) / (start + span), 0, 1);
      const head = p * (words.length + 2);
      words.forEach((w, i) => {
        const o = Math.round(clamp(head - i, 0, 1) * 100) / 100;
        if (o !== shown[i]) {
          shown[i] = o;
          w.style.opacity = (0.14 + o * 0.86).toFixed(2);
        }
      });
    });
  });

  /* ------------------------------------------------------------------------
     Exhibit C: the mirror (front camera, nothing saved)
     ------------------------------------------------------------------------ */

  safe('mirror', () => {
    const mirror = $('.mirror');
    const btn = $('#mirror-btn');
    const video = $('.mirror__video');
    const caption = $('.mirror-caption');
    if (!mirror || !btn || !video) return;
    let stream = null;

    const sparkle = () => {
      const r = mirror.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.width / 2, {
        emojis: ['✨', '💕', '🌸', '💖'],
        count: 18,
        speed: [180, 360],
        gravity: 300,
        size: [16, 28],
      });
    };

    const showFallback = () => {
      mirror.classList.remove('is-live');
      mirror.classList.add('is-fallback');
      caption.textContent = '(The camera is being shy, but trust me on this one.)';
      btn.textContent = 'Show me again 🪞';
      sparkle();
    };

    const open = async () => {
      mirror.classList.remove('is-fallback');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showFallback();
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Polishing the mirror…';
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
        video.srcObject = stream;
        await video.play().catch(() => {});
        mirror.classList.add('is-live');
        caption.textContent = 'There she is. Told you. 💕';
        btn.textContent = 'Close the mirror';
        sparkle();
      } catch (err) {
        stream = null;
        showFallback();
      } finally {
        btn.disabled = false;
      }
    };

    const close = () => {
      if (stream) stream.getTracks().forEach((t) => t.stop());
      stream = null;
      video.srcObject = null;
      mirror.classList.remove('is-live');
      btn.textContent = 'Show me again 🪞';
    };

    btn.addEventListener('click', () => (stream ? close() : open()));

    // Never leave the camera running: switch it off when she scrolls away or leaves the tab.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting && stream) close();
        });
      }).observe(mirror);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && stream) close();
    });
  });

  /* ------------------------------------------------------------------------
     Exhibit D: counters, benchmark tooltips, koala mode
     ------------------------------------------------------------------------ */

  safe('counters', () => {
    $$('[data-count]').forEach((el) => {
      const to = parseFloat(el.dataset.count) || 0;
      const from = parseFloat(el.dataset.from || '0');
      if (reduceMotion) {
        el.textContent = String(to);
        return;
      }
      el.textContent = String(from);
      onVisible(el, () => {
        const t0 = performance.now();
        const dur = 1600;
        const step = (now) => {
          const t = clamp((now - t0) / dur, 0, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent = String(Math.round(from + (to - from) * eased));
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, 0.6);
    });
  });

  safe('benchmark', () => {
    const bench = $('.bench');
    if (!bench) return;
    const tip = $('.bench__tooltip', bench);
    const rows = $$('.bench__row', bench);
    let active = null;
    let lastPointer = 'mouse';

    const show = (row) => {
      active = row;
      rows.forEach((r) => r.setAttribute('aria-expanded', r === row ? 'true' : 'false'));
      tip.textContent = $('.bench__note', row).textContent;
      const box = bench.getBoundingClientRect();
      const bar = $('.bench__bar', row).getBoundingClientRect();
      const track = $('.bench__track', row).getBoundingClientRect();
      const tw = tip.offsetWidth;
      const anchor = Math.min(bar.right, box.right - 24) - box.left;
      const x = clamp(anchor, tw / 2 + 12, box.width - tw / 2 - 12);
      tip.style.left = x + 'px';
      tip.style.top = (track.top - box.top - 4) + 'px';
      tip.style.setProperty('--arrow', clamp(anchor - x + tw / 2, 16, tw - 16) + 'px');
      tip.classList.add('is-on');
    };

    const hide = () => {
      active = null;
      rows.forEach((r) => r.setAttribute('aria-expanded', 'false'));
      tip.classList.remove('is-on');
    };

    rows.forEach((row) => {
      row.addEventListener('pointerdown', (e) => {
        lastPointer = e.pointerType;
      });
      row.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') show(row);
      });
      row.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'mouse') hide();
      });
      row.addEventListener('focus', () => {
        if (row.matches(':focus-visible')) show(row);
      });
      row.addEventListener('blur', () => {
        if (active === row) hide();
      });
      row.addEventListener('click', () => {
        if (lastPointer === 'mouse' && finePointer) {
          show(row);
          return;
        }
        if (active === row) hide();
        else show(row);
      });
    });

    document.addEventListener('click', (e) => {
      if (active && !bench.contains(e.target)) hide();
    });
    window.addEventListener('resize', hide);
  });

  safe('koala mode', () => {
    const overlay = $('#koala-overlay');
    const openBtn = $('#koala-btn');
    if (!overlay || !openBtn) return;
    const card = $('.koala-card', overlay);
    const escapeBtn = $('.escape-btn', overlay);
    const labels = ['Escape (not recommended)', 'Nope 🐨', 'Nice try', 'Okay, fine…'];
    let tries = 0;
    let heartTimer = null;
    let lastFocus = null;

    const open = () => {
      lastFocus = document.activeElement;
      tries = 0;
      escapeBtn.textContent = labels[0];
      escapeBtn.style.translate = '';
      overlay.hidden = false;
      docEl.classList.add('is-locked');
      if (navigator.vibrate) navigator.vibrate([40, 60, 40]);
      heartTimer = setInterval(() => {
        burst(rand(0, window.innerWidth), window.innerHeight + 30, {
          emojis: ['💗', '💚', '🐨', '🌸', '💕'],
          count: 1,
          angle: -Math.PI / 2,
          spread: 0.5,
          speed: [window.innerHeight * 0.7, window.innerHeight * 1.1],
          gravity: 200,
          duration: [2200, 3200],
          size: [18, 34],
        });
      }, 160);
      setTimeout(() => escapeBtn.focus({ preventScroll: true }), 60);
    };

    const close = () => {
      overlay.hidden = true;
      docEl.classList.remove('is-locked');
      clearInterval(heartTimer);
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
      toast('Koala Mode will return. It always does. 🐨');
    };

    const dodge = () => {
      tries++;
      escapeBtn.textContent = labels[Math.min(tries, labels.length - 1)];
      const c = card.getBoundingClientRect();
      const b = escapeBtn.getBoundingClientRect();
      const maxX = Math.max(0, c.width / 2 - b.width / 2 - 12);
      const dx = rand(0.45, 1) * maxX * (Math.random() < 0.5 ? -1 : 1);
      const dy = -rand(24, 70);
      escapeBtn.style.translate = `${dx.toFixed(0)}px ${dy.toFixed(0)}px`;
    };

    openBtn.addEventListener('click', open);
    escapeBtn.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse' && tries < 3) dodge();
    });
    escapeBtn.addEventListener('click', () => {
      if (tries < 3) dodge();
      else close();
    });
    overlay.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        close();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        escapeBtn.focus();
      }
    });
  });

  /* ------------------------------------------------------------------------
     Macha: Mana-chan -> Macha, and the whisking bowl
     ------------------------------------------------------------------------ */

  safe('macha equation', () => {
    const eq = $('.macha-eq');
    if (!eq) return;
    let timer = null;
    const collapse = (delay) => {
      clearTimeout(timer);
      timer = setTimeout(() => eq.classList.add('is-collapsed'), reduceMotion ? 0 : delay);
    };
    onVisible(eq, () => collapse(900), 0.6);
    const replay = () => {
      eq.classList.remove('is-collapsed');
      collapse(1100);
    };
    eq.addEventListener('click', replay);
    eq.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        replay();
      }
    });
  });

  safe('whisk', () => {
    const bowl = $('#bowl');
    if (!bowl) return;
    const fill = $('.froth__fill');
    const label = $('.froth__label b');
    const recipe = $('.recipe');
    let froth = 0;
    let done = false;
    let whiskTimer = null;
    let lastX = null;
    let lastY = null;
    let dragging = false;

    const whiskAnim = () => {
      bowl.classList.add('is-whisking');
      clearTimeout(whiskTimer);
      whiskTimer = setTimeout(() => bowl.classList.remove('is-whisking'), 380);
    };

    const finish = () => {
      done = true;
      bowl.classList.add('is-done');
      label.textContent = '100%, perfect!';
      const r = bowl.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height * 0.45, {
        emojis: ['🍵', '💚', '✨', '🌸'],
        count: 26,
        speed: [260, 620],
        gravity: 800,
        size: [18, 30],
      });
      toast('Perfectly frothy! 100% sweet, 0% bitter. Just like you 🍵');
      if (recipe) {
        recipe.classList.remove('is-locked');
        recipe.classList.add('is-unlocked');
      }
    };

    const setFroth = (v) => {
      // Round so ten taps of 0.1 really do add up to 1 (floating point says 0.9999…).
      froth = clamp(Math.round(v * 1000) / 1000, 0, 1);
      bowl.style.setProperty('--f', froth.toFixed(3));
      fill.style.width = (froth * 100).toFixed(1) + '%';
      if (!done) label.textContent = Math.round(froth * 100) + '%';
      if (froth >= 1 && !done) finish();
    };

    bowl.addEventListener('click', () => {
      whiskAnim();
      if (done) {
        const r = bowl.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height * 0.4, { emojis: ['💚', '🍵'], count: 5, speed: [120, 240], gravity: 300 });
        return;
      }
      setFroth(froth + 0.1);
    });

    bowl.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    window.addEventListener('pointerup', () => {
      dragging = false;
      lastX = null;
    });
    bowl.addEventListener('pointerleave', () => {
      lastX = null;
    });
    bowl.addEventListener('pointermove', (e) => {
      // Touch: scrub with a finger. Mouse: just wiggle over the bowl.
      if (!dragging && e.pointerType !== 'mouse') return;
      if (lastX === null) {
        lastX = e.clientX;
        lastY = e.clientY;
        return;
      }
      const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
      lastX = e.clientX;
      lastY = e.clientY;
      if (dist < 2) return;
      whiskAnim();
      if (!done) setFroth(froth + dist / 1600);
    });
  });

  /* ------------------------------------------------------------------------
     Fortune box (rigged, in her favor)
     ------------------------------------------------------------------------ */

  safe('fortune', () => {
    const box = $('#omikuji-btn');
    const slip = $('#fortune-slip');
    const again = $('#omikuji-again');
    if (!box || !slip) return;

    const FORTUNES = [
      'A surprise hug is headed your way. Brace yourself.',
      "Someone thinks you are amazing. (It's me. I'm someone.)",
      'Your koala mode will reach new and powerful levels.',
      'Today you will be extremely cute. As usual. Nothing can be done about it.',
      'Your students will learn something wonderful from you. Again.',
      'A cozy nap is in your near future. Take it. You deserve it.',
      'Snacks are coming. Possibly matcha flavored.',
      "You will be told you're beautiful very soon. Like, right now. You're beautiful.",
      'Good things are coming, because you make good things happen.',
      'Your matcha will be perfectly frothy today.',
      "Someone out there is very lucky to have you. (Hi, it's me.)",
    ];
    const ITEMS = ['A fluffy blanket', 'A warm cup of matcha', 'Your comfiest hoodie', 'A koala plushie', 'Fresh strawberries', 'A sunny window seat', 'Mochi', 'Fuzzy socks'];
    const COLORS = ['Matcha green', 'Sakura pink', 'Sunrise peach', 'Cozy cream', 'Koala gray'];
    const LOVE = ['Already found. (Hi.)', 'Off the charts', 'Ridiculously good', 'Locked in. No take-backs.', 'Overflowing'];
    const HUGS = ['Plentiful', 'Incoming at high speed', 'Unlimited refills', 'Koala-grade', 'Mandatory'];

    const field = (name) => $(`[data-f="${name}"]`, slip);
    const drawnEl = $('[data-stat="drawn"]');
    const greatEl = $('[data-stat="great"]');
    let drawn = 0;
    let lastIndex = -1;
    let busy = false;

    const draw = () => {
      if (busy) return;
      busy = true;
      slip.classList.remove('is-open');
      box.classList.remove('is-out', 'is-shaking');
      void box.offsetWidth;
      box.classList.add('is-shaking');

      setTimeout(() => {
        box.classList.remove('is-shaking');
        box.classList.add('is-out');
      }, reduceMotion ? 0 : 900);

      setTimeout(() => {
        let idx;
        do {
          idx = Math.floor(Math.random() * FORTUNES.length);
        } while (idx === lastIndex && FORTUNES.length > 1);
        lastIndex = idx;

        field('no').textContent = String(Math.floor(rand(1, 100))).padStart(2, '0');
        field('msg').textContent = FORTUNES[idx];
        field('item').textContent = pick(ITEMS);
        field('color').textContent = pick(COLORS);
        field('love').textContent = pick(LOVE);
        field('hugs').textContent = pick(HUGS);

        slip.hidden = false;
        void slip.offsetWidth;
        slip.classList.add('is-open');

        drawn++;
        if (drawnEl) drawnEl.textContent = String(drawn);
        if (greatEl) greatEl.textContent = String(drawn);

        const r = slip.getBoundingClientRect();
        if (r.top < 0 || r.bottom > window.innerHeight) {
          slip.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
        }
        setTimeout(() => {
          const rr = slip.getBoundingClientRect();
          burst(rr.left + rr.width / 2, rr.top + 70, {
            emojis: ['✨', '🌸', '⭐', '💮'],
            count: 16,
            speed: [200, 420],
            gravity: 500,
            size: [16, 26],
          });
        }, reduceMotion ? 0 : 450);
        busy = false;
      }, reduceMotion ? 60 : 1350);
    };

    box.addEventListener('click', draw);
    if (again) again.addEventListener('click', draw);
  });

  /* ------------------------------------------------------------------------
     Fortune: a sky full of stars
     ------------------------------------------------------------------------ */

  safe('stars', () => {
    const sky = $('.sky');
    if (!sky) return;
    const count = window.innerWidth < 600 ? 45 : 90;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const s = document.createElement('span');
      s.className = 'star';
      const size = rand(1, 2.8).toFixed(1) + 'px';
      s.style.width = size;
      s.style.height = size;
      s.style.left = rand(0, 100).toFixed(2) + '%';
      s.style.top = rand(0, 100).toFixed(2) + '%';
      s.style.setProperty('--dur', rand(2, 5).toFixed(2) + 's');
      s.style.setProperty('--delay', rand(-5, 0).toFixed(2) + 's');
      frag.appendChild(s);
    }
    sky.appendChild(frag);
  });

  /* ------------------------------------------------------------------------
     The verdict: rising sun + celebration
     ------------------------------------------------------------------------ */

  safe('sunrise', () => {
    const verdict = $('.verdict');
    const sun = $('.sun');
    if (!verdict || !sun || reduceMotion) return;
    frameTasks.push(() => {
      const r = verdict.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.top > vh || r.bottom < 0) return;
      const p = clamp((vh - r.top) / (vh * 1.1), 0, 1);
      sun.style.translate = `-50% ${((1 - p) * 45).toFixed(1)}%`;
    });
  });

  safe('celebrate', () => {
    const btn = $('#celebrate-btn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const k = Math.min(1, h / 900);
      const narrow = w < 640;
      const emojis = ['🍵', '🐨', '🌸', '💚', '✨', '🎉', '💗'];
      const shared = {
        emojis,
        count: narrow ? 28 : 40,
        spread: 0.6,
        speed: [1400 * k, 2300 * k],
        gravity: 2900 * k,
        duration: [2000, 2800],
        size: [18, 34],
      };
      burst(0, h, Object.assign({}, shared, { angle: narrow ? -1.25 : -1.0 }));
      burst(w, h, Object.assign({}, shared, { angle: -(Math.PI - (narrow ? 1.25 : 1.0)) }));
      const r = btn.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top, {
        emojis,
        count: 18,
        spread: 1.4,
        speed: [500, 900],
        gravity: 1100,
        size: [18, 30],
      });
      if (navigator.vibrate) navigator.vibrate(30);
      toast('Verdict confirmed: Mana is the best. Officially. 💚');
    });
  });

  requestFrame();
})();
