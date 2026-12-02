/* ---------- seasonal theme ----------
   "holiday" = Christmas colours + snow (css/holiday.css, js/snow.js).
   Set to "" to switch back to the normal blue look.
   Preview either look on any page with ?theme=holiday or ?theme=off. */
const SITE_THEME = "holiday";

(function applySiteTheme() {
    const asked = new URLSearchParams(location.search).get("theme");
    const theme = asked === "off" ? "" : (asked === "holiday" ? "holiday" : SITE_THEME);
    if (theme !== "holiday") return;
    document.documentElement.classList.add("theme-holiday");
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "css/holiday.css";
    document.head.appendChild(css);
    const snow = document.createElement("script");
    snow.src = "js/snow.js";
    snow.defer = true;
    document.body.appendChild(snow);
})();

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