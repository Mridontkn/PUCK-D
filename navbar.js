/* ---------- seasonal theme ----------
   Christmas can be previewed with ?theme=holiday. The New Year theme runs
   automatically in Eastern time from Dec 29 until midnight on Jan 1. */
function easternDateParts(date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        year: "numeric",
        month: "numeric",
        day: "numeric"
    }).formatToParts(date);
    return parts.reduce((dateParts, part) => {
        if (part.type !== "literal") dateParts[part.type] = Number(part.value);
        return dateParts;
    }, {});
}

function nextNewYearTarget(date = new Date()) {
    return Date.UTC(easternDateParts(date).year + 1, 0, 1, 5);
}

function automaticNewYearTarget(date = new Date()) {
    const parts = easternDateParts(date);
    if (parts.month !== 12 || parts.day < 29) return null;
    return Date.UTC(parts.year + 1, 0, 1, 5);
}

const AUTO_NEW_YEAR_TARGET = automaticNewYearTarget();
const SITE_THEME = AUTO_NEW_YEAR_TARGET ? "new-year" : "";

(function applySiteTheme() {
    const asked = new URLSearchParams(location.search).get("theme");
    const theme = asked === "off" ? ""
        : asked === "holiday" ? "holiday"
        : asked === "new-year" ? "new-year"
        : SITE_THEME;
    window.PUCKD_THEME = theme;
    if (theme === "new-year") {
        window.PUCKD_NEW_YEAR_TARGET = AUTO_NEW_YEAR_TARGET || nextNewYearTarget();
        document.documentElement.classList.add("theme-new-year");
        const css = document.createElement("link");
        css.rel = "stylesheet";
        css.href = "css/new-year.css";
        document.head.appendChild(css);
        return;
    }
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
    // Snow zones (see js/snow.js): whole page on Sweet 16, Shop, and the homepage;
    // The Lineup on About. Reading-heavy pages get no drifting snow.
    const page = (location.pathname.split("/").pop() || "index").toLowerCase().replace(/\.html$/, "");
    const SNOW_ZONES = { about: ["section.lineup"], "power-rankings": ["page"], shop: ["page"], index: ["page"] };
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

function initNewYearCountdown() {
    if (window.PUCKD_THEME !== "new-year") return;

    const countdown = document.getElementById("newYearCountdown");
    const target = window.PUCKD_NEW_YEAR_TARGET;
    const units = ["days", "hours", "minutes", "seconds"];
    const displays = units.reduce((result, unit) => {
        result[unit] = document.getElementById("newYear" + unit[0].toUpperCase() + unit.slice(1));
        return result;
    }, {});
    const yearDisplay = document.getElementById("newYearYear");

    if (!countdown || !target || !yearDisplay || units.some(unit => !displays[unit])) {
        console.error("New Year countdown markup is incomplete");
        return;
    }

    yearDisplay.textContent = new Date(target).getUTCFullYear();
    countdown.hidden = false;

    let timer;
    function updateCountdown() {
        const remaining = target - Date.now();
        if (remaining <= 0) {
            window.clearInterval(timer);
            countdown.hidden = true;
            document.documentElement.classList.remove("theme-new-year");
            window.PUCKD_THEME = "";
            return;
        }

        const values = [
            Math.floor(remaining / 86400000),
            Math.floor((remaining % 86400000) / 3600000),
            Math.floor((remaining % 3600000) / 60000),
            Math.floor((remaining % 60000) / 1000)
        ];
        units.forEach((unit, index) => {
            displays[unit].textContent = String(values[index]).padStart(2, "0");
        });
    }

    updateCountdown();
    if (target > Date.now()) timer = window.setInterval(updateCountdown, 1000);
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
    initNewYearCountdown();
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