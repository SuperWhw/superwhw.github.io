(() => {
  "use strict";

  const STORAGE_LANG = "hw-lang";
  const STORAGE_THEME = "hw-theme";
  const EMAIL = "wanghanwei7@163.com";

  const htmlEl = document.documentElement;
  const content = window.SITE_CONTENT || {};

  /* ------------------------------------------------------------------------
     Helper: dot-path lookup in content dictionary
     ------------------------------------------------------------------------ */
  function getByPath(obj, path) {
    return path.split(".").reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
  }

  /* ------------------------------------------------------------------------
     Theme Management (Light / Dark)
     ------------------------------------------------------------------------ */
  function getPreferredTheme() {
    const saved = localStorage.getItem(STORAGE_THEME);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function applyTheme(theme, persist = false) {
    htmlEl.setAttribute("data-theme", theme);
    if (persist) {
      try {
        localStorage.setItem(STORAGE_THEME, theme);
      } catch {
        // Ignore storage errors in private browsing
      }
    }
    const toggleBtn = document.getElementById("theme-toggle");
    if (toggleBtn) {
      toggleBtn.setAttribute("aria-pressed", String(theme === "dark"));
    }
  }

  /* ------------------------------------------------------------------------
     Language Management (EN / ZH)
     ------------------------------------------------------------------------ */
  function getPreferredLang() {
    const params = new URLSearchParams(window.location.search);
    const paramLang = params.get("lang");
    if (paramLang === "zh" || paramLang === "en") return paramLang;

    try {
      const saved = localStorage.getItem(STORAGE_LANG);
      if (saved === "zh" || saved === "en") return saved;
    } catch {
      // Ignore storage errors
    }

    return "en";
  }

  let currentLang = getPreferredLang();

  function applyLanguage(lang, persist = false) {
    const dict = content[lang] || content.en;
    if (!dict) return;
    currentLang = lang;

    htmlEl.setAttribute("lang", dict.meta.lang);
    document.title = dict.meta.title;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", dict.meta.description);

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = getByPath(dict, key);
      if (typeof val === "string") {
        el.textContent = val;
      }
    });

    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria");
      const val = getByPath(dict, key);
      if (typeof val === "string") {
        el.setAttribute("aria-label", val);
      }
    });

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      const active = btn.getAttribute("data-lang") === lang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    if (persist) {
      try {
        localStorage.setItem(STORAGE_LANG, lang);
      } catch {
        // Ignore storage errors
      }
      // Keep URL clean & shareable when switching language
      const url = new URL(window.location.href);
      if (lang === "zh") {
        url.searchParams.set("lang", "zh");
      } else {
        url.searchParams.delete("lang");
      }
      window.history.replaceState({}, "", url.toString());
    }
  }

  /* ------------------------------------------------------------------------
     Toast Notification & Copy Email
     ------------------------------------------------------------------------ */
  let toastTimer = null;

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2400);
  }

  async function copyEmail(triggerBtn) {
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(EMAIL);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      const ta = document.createElement("textarea");
      ta.value = EMAIL;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        copied = true;
      } catch {
        copied = false;
      }
      document.body.removeChild(ta);
    }

    const dict = content[currentLang] || content.en;
    if (copied) {
      showToast(dict.contact.toastCopied);
      if (triggerBtn && triggerBtn.classList.contains("copy-pill")) {
        triggerBtn.textContent = dict.contact.copiedBtn;
        setTimeout(() => {
          const latest = content[currentLang] || content.en;
          triggerBtn.textContent = latest.contact.copyBtn;
        }, 1800);
      }
    } else {
      window.location.href = `mailto:${EMAIL}`;
    }
  }

  /* ------------------------------------------------------------------------
     Experience Category Filtering
     ------------------------------------------------------------------------ */
  function initExperienceFilters() {
    const buttons = document.querySelectorAll(".filter-btn");
    const cards = document.querySelectorAll(".exp-card");

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const category = btn.getAttribute("data-filter");
        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });

        cards.forEach((card) => {
          const cardCat = card.getAttribute("data-category");
          const show = category === "all" || cardCat === category;
          card.classList.toggle("is-hidden", !show);
          if (show) {
            card.classList.add("is-visible");
          }
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  function initMobileMenu() {
    const menuBtn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-nav");
    if (!menuBtn || !drawer) return;

    function setOpen(open) {
      drawer.classList.toggle("is-open", open);
      drawer.setAttribute("aria-hidden", String(!open));
      menuBtn.setAttribute("aria-expanded", String(open));
      document.body.style.overflow = open ? "hidden" : "";
    }

    menuBtn.addEventListener("click", () => {
      setOpen(!drawer.classList.contains("is-open"));
    });

    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setOpen(false));
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) {
        setOpen(false);
        menuBtn.focus();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Scroll Progress Bar & Active Nav Section Spy
     ------------------------------------------------------------------------ */
  function initScrollTracking() {
    const progressEl = document.getElementById("nav-progress");
    const navLinks = Array.from(document.querySelectorAll(".nav-link"));
    const sections = navLinks
      .map((link) => {
        const id = link.getAttribute("href")?.replace("#", "");
        return id ? document.getElementById(id) : null;
      })
      .filter(Boolean);

    function updateProgress() {
      const scrollTop = window.scrollY;
      if (progressEl) {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const pct = maxScroll > 0 ? Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)) : 0;
        progressEl.style.width = `${pct.toFixed(2)}%`;
      }
      if (scrollTop < 140) {
        navLinks.forEach((link) => link.classList.remove("is-active"));
      }
    }

    window.addEventListener("scroll", updateProgress, { passive: true });
    updateProgress();

    if ("IntersectionObserver" in window && sections.length > 0) {
      const spy = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = entry.target.id;
              navLinks.forEach((link) => {
                link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`);
              });
            }
          });
        },
        { rootMargin: "-22% 0px -65% 0px", threshold: 0.01 }
      );

      sections.forEach((sec) => spy.observe(sec));
    }
  }

  /* ------------------------------------------------------------------------
     Graceful Reveal on Scroll
     ------------------------------------------------------------------------ */
  function initRevealAnimations() {
    const items = document.querySelectorAll(".reveal");
    if (!items.length) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
    );

    items.forEach((el) => observer.observe(el));

    // Safety fallback so above-the-fold items never stay hidden
    setTimeout(() => {
      items.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 1.1) {
          el.classList.add("is-visible");
        }
      });
    }, 350);
  }

  /* ------------------------------------------------------------------------
     Subtle Interactive Tilt on Hero Cartographic Frame
     ------------------------------------------------------------------------ */
  function initArtworkParallax() {
    const frame = document.getElementById("hero-artwork-frame");
    if (!frame) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarsePointer =
      window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    if (prefersReduced || coarsePointer) return;

    frame.addEventListener("mousemove", (e) => {
      const rect = frame.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      const rotateY = (x * 4.5).toFixed(2);
      const rotateX = (-y * 4.5).toFixed(2);
      frame.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });

    frame.addEventListener("mouseleave", () => {
      frame.style.transform = "rotateX(0deg) rotateY(0deg)";
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    applyTheme(getPreferredTheme(), false);
    applyLanguage(currentLang, false);

    const themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        const next = htmlEl.getAttribute("data-theme") === "dark" ? "light" : "dark";
        applyTheme(next, true);
      });
    }

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lang = btn.getAttribute("data-lang");
        if (lang && lang !== currentLang) {
          applyLanguage(lang, true);
        }
      });
    });

    document.querySelectorAll("[data-copy-email]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        copyEmail(btn);
      });
    });

    initExperienceFilters();
    initMobileMenu();
    initScrollTracking();
    initRevealAnimations();
    initArtworkParallax();
  });
})();
