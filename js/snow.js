/* PUCK'D — light snowfall for the holiday theme (loaded by navbar.js).
   window.PUCKD_SNOW is a list of zones:
     "page"      -> snow behind the whole page (fixed to the screen)
     "<selector>" -> snow inside that section only, behind its content
     { sel: "<selector>", density: 0.3, alpha: 0.6 } -> same, lighter
   One animation loop for all zones; zones off screen pause. Off for people
   who prefer reduced motion, paused while the tab is hidden. */
(function () {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.__puckdSnow) return;
    window.__puckdSnow = true;

    const zones = [];

    function addZone(spec) {
        const opts = typeof spec === 'string' ? { sel: spec } : spec;
        const page = opts.sel === 'page';
        const host = page ? document.body : document.querySelector(opts.sel);
        if (!host) return;
        const canvas = document.createElement('canvas');
        canvas.className = page ? 'puckd-snow' : 'puckd-snow in-section';
        if (host.id) canvas.classList.add('in-' + host.id);
        canvas.setAttribute('aria-hidden', 'true');
        host.appendChild(canvas);
        const zone = { page, host, canvas, ctx: canvas.getContext('2d'), w: 0, h: 0, flakes: [], visible: true,
                       density: opts.density || 1, alpha: opts.alpha || 1 };
        zones.push(zone);
        resize(zone);
        if (!page) {
            if (window.ResizeObserver) new ResizeObserver(() => resize(zone)).observe(host);
            if (window.IntersectionObserver) {
                new IntersectionObserver(([e]) => { zone.visible = e.isIntersecting; }).observe(host);
            }
        }
    }

    function makeFlake(z, randomY) {
        const r = 0.8 + Math.random() * 2.2;
        return {
            x: Math.random() * z.w,
            y: randomY ? Math.random() * z.h : -10,
            r,
            speed: 18 + r * 16 + Math.random() * 14,     // px per second
            drift: (Math.random() - 0.5) * 18,
            sway: Math.random() * Math.PI * 2,
            swaySpeed: 0.4 + Math.random() * 0.8,
            alpha: (0.35 + Math.random() * 0.5) * z.alpha
        };
    }

    function resize(z) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        z.w = z.page
            ? Math.max(document.documentElement.scrollWidth, document.body.scrollWidth, window.innerWidth)
            : z.host.clientWidth;
        z.h = z.page
            ? Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)
            : z.host.clientHeight;
        z.canvas.width = Math.round(z.w * dpr);
        z.canvas.height = Math.round(z.h * dpr);
        z.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const min = z.density < 1 ? 4 : 25;
        const target = z.w && z.h ? Math.round(Math.min(110, Math.max(min, (z.w * z.h) / 14000 * z.density))) : 0;
        while (z.flakes.length < target) z.flakes.push(makeFlake(z, true));
        z.flakes.length = target;
    }

    let last = 0, running = true;
    function frame(t) {
        if (!running) return;
        const dt = Math.min(0.05, (t - (last || t)) / 1000);
        last = t;
        for (const z of zones) {
            if (!z.visible || !z.w || !z.h) continue;
            const { ctx } = z;
            ctx.clearRect(0, 0, z.w, z.h);
            ctx.fillStyle = '#FFFFFF';
            for (const f of z.flakes) {
                f.sway += f.swaySpeed * dt;
                f.y += f.speed * dt;
                f.x += (f.drift + Math.sin(f.sway) * 12) * dt;
                if (f.y > z.h + 10) Object.assign(f, makeFlake(z, false));
                if (f.x < -10) f.x = z.w + 10;
                else if (f.x > z.w + 10) f.x = -10;
                ctx.globalAlpha = f.alpha;
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        requestAnimationFrame(frame);
    }

    document.addEventListener('visibilitychange', () => {
        running = !document.hidden;
        if (running) { last = 0; requestAnimationFrame(frame); }
    });
    window.addEventListener('resize', () => zones.forEach(resize), { passive: true });
    if (window.ResizeObserver) {
        const documentResizeObserver = new ResizeObserver(() => {
            zones.filter(zone => zone.page).forEach(resize);
        });
        documentResizeObserver.observe(document.body);
    }

    (window.PUCKD_SNOW || ['page']).forEach(addZone);
    requestAnimationFrame(frame);
})();
