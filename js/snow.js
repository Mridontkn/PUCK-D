/* PUCK'D — light snowfall for the holiday theme (loaded by navbar.js).
   window.PUCKD_SNOW = "full" -> snow behind the whole page
                       "hero" -> snow only inside the homepage hero (#hero)
   One canvas, no libraries. Off for people who prefer reduced motion,
   paused while the tab is hidden, fewer flakes on phones. */
(function () {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (document.getElementById('puckd-snow')) return;

    const mode = window.PUCKD_SNOW || 'full';
    const host = mode === 'hero' ? document.getElementById('hero') : document.body;
    if (!host) return;

    const canvas = document.createElement('canvas');
    canvas.id = 'puckd-snow';
    canvas.setAttribute('aria-hidden', 'true');
    if (mode === 'hero') canvas.className = 'in-hero';
    host.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    let w = 0, h = 0, dpr = 1, flakes = [], last = 0, running = true;

    function makeFlake(randomY) {
        const r = 0.8 + Math.random() * 2.2;
        return {
            x: Math.random() * w,
            y: randomY ? Math.random() * h : -10,
            r,
            speed: 18 + r * 16 + Math.random() * 14,     // px per second
            drift: (Math.random() - 0.5) * 18,
            sway: Math.random() * Math.PI * 2,
            swaySpeed: 0.4 + Math.random() * 0.8,
            alpha: 0.35 + Math.random() * 0.5
        };
    }

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (mode === 'hero') {
            w = host.clientWidth;
            h = host.clientHeight;
        } else {
            w = window.innerWidth;
            h = window.innerHeight;
        }
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const target = Math.round(Math.min(110, Math.max(35, (w * h) / 14000)));
        while (flakes.length < target) flakes.push(makeFlake(true));
        flakes.length = target;
    }

    function frame(t) {
        if (!running) return;
        const dt = Math.min(0.05, (t - (last || t)) / 1000);
        last = t;
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#FFFFFF';
        for (const f of flakes) {
            f.sway += f.swaySpeed * dt;
            f.y += f.speed * dt;
            f.x += (f.drift + Math.sin(f.sway) * 12) * dt;
            if (f.y > h + 10) Object.assign(f, makeFlake(false));
            if (f.x < -10) f.x = w + 10;
            else if (f.x > w + 10) f.x = -10;
            ctx.globalAlpha = f.alpha;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fill();
        }
        requestAnimationFrame(frame);
    }

    document.addEventListener('visibilitychange', () => {
        running = !document.hidden;
        if (running) { last = 0; requestAnimationFrame(frame); }
    });
    window.addEventListener('resize', resize, { passive: true });
    if (mode === 'hero' && window.ResizeObserver) new ResizeObserver(resize).observe(host);

    resize();
    requestAnimationFrame(frame);
})();
