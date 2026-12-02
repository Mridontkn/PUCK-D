/* ---------- seasonal theme ----------
   "holiday" = Christmas colours + snow (css/holiday.css, js/snow.js).
   Set to "" to switch back to the normal blue look.
   Preview either look on any page with ?theme=holiday or ?theme=off. */
const SITE_THEME = "holiday";

(function applySiteTheme() {
    const asked = new URLSearchParams(location.search).get("theme");
    const theme = asked === "off" ? "" : (asked === "holiday" ? "holiday" : SITE_THEME);
    window.PUCKD_THEME = theme;
    if (theme !== "holiday") return;
    document.documentElement.classList.add("theme-holiday");
    // Browser-tab icon (favicon) and home-screen icon
    document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach(l => { l.href = "/favicon-holiday.png"; });
    if (!document.querySelector('link[rel="icon"]')) {
        const icon = document.createElement("link");
        icon.rel = "icon";
        icon.type = "image/png";
        icon.href = "/favicon-holiday.png";
        document.head.appendChild(icon);
    }
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "css/holiday.css";
    document.head.appendChild(css);
    // Snow zones (see js/snow.js): whole page on Sweet 16 and Shop; The Lineup on About; the hero and
    // Standings on the homepage; the "Never Miss A Shift." sign-up block and the
    // footer on every page that has them. Reading-heavy pages get nothing else.
    const page = (location.pathname.split("/").pop() || "index").toLowerCase().replace(/\.html$/, "");
    const SNOW_ZONES = { about: ["section.lineup"], "power-rankings": ["page"], shop: ["page"], index: ["#hero", "#standings"] };
    const zones = SNOW_ZONES[page] || [];
    window.PUCKD_SNOW = (zones.includes("page") ? zones : zones.concat("section.newsletter", "#footer > footer"))
        .concat({ sel: "#navbar > header", density: 0.9, alpha: 0.7 });   // light dusting in the navbar, every page
})();

// Holiday extras: Santa-hat logo, and string lights on the homepage hero divider.
function decorateHoliday() {
    if (window.PUCKD_THEME !== "holiday") return;
    if (window.PUCKD_SNOW && window.PUCKD_SNOW.length) {
        const snow = document.createElement("script");
        snow.src = "js/snow.js";
        document.body.appendChild(snow);
    }
    document.querySelectorAll('img[src="logo.png"]').forEach(img => { img.src = "logo-holiday.png"; });
    const heroCol = document.querySelector("body.variant-b .hero-grid > div:first-child");
    if (heroCol && !heroCol.querySelector(".hero-lights")) {
        const lights = document.createElement("div");
        lights.className = "hero-lights";
        lights.setAttribute("aria-hidden", "true");
        for (let i = 0; i < 14; i++) {
            const bulb = document.createElement("i");
            bulb.style.setProperty("--i", i);
            bulb.style.setProperty("--d", (Math.random() * 2.5).toFixed(2) + "s");
            bulb.style.setProperty("--t", (2.6 + Math.random() * 1.6).toFixed(2) + "s");
            lights.appendChild(bulb);
        }
        heroCol.appendChild(lights);
    }
}

async function loadComponent(id, file) {
    const response = await fetch(file);

    if (!response.ok) {
        console.error(`Failed to load ${file}`);
        return;
    }

    document.getElementById(id).innerHTML = await response.text();
}
(async () => {

    await loadComponent("ticker", "ticker.html");
    await loadComponent("navbar", "navbar.html");
    await loadComponent("footer", "footer.html");
    decorateHoliday();

    // Reveal the page once the header is in and fonts are ready (don't wait long for fonts)
    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([fontsReady, new Promise(r => setTimeout(r, 800))])
        .then(() => document.documentElement.classList.remove("is-loading"));

    // Mark the current page's nav link (works with or without ".html" in the URL)
    const clean = path => (path.split("?")[0].split("#")[0].split("/").pop() || "index").toLowerCase().replace(/\.html$/, "");
    const page = clean(location.pathname);
    ["#navbar nav.primary", "#navbar .mobile-menu"].forEach(sel => {
        const match = [...document.querySelectorAll(`${sel} a`)]
            .find(a => clean(a.getAttribute("href") || "") === page);
        if (match) {
            match.classList.add("is-active");
            match.setAttribute("aria-current", "page");
        }
    });

    // Load ticker on every page
    if (typeof initTicker === "function") {
        await initTicker();
    }

    // Initialize search
    if (typeof initSearch === "function") {
        initSearch();
    }

    // Mobile menu
    const hamburger = document.getElementById("hamburgerBtn");
    const mobileMenu = document.getElementById("mobileMenu");

    if (hamburger && mobileMenu) {

        hamburger.addEventListener("click", () => {

            mobileMenu.classList.toggle("active");

            hamburger.textContent = mobileMenu.classList.contains("active")
                ? "✕"
                : "☰";

        });

    }

})();