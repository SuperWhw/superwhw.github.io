# Hanwei Wang (`SuperWhw`) — Personal Website

Live site: [https://superwhw.github.io/](https://superwhw.github.io/)

A custom-designed, zero-dependency bilingual (English / 中文) static personal website with light & dark mode support and automatic GitHub Pages deployment.

## Structure

- `site/index.html` — Semantic single-page personal homepage
- `site/css/style.css` — Custom design system, light/dark themes, responsive layout, and print stylesheet
- `site/js/content.js` — Structured bilingual (EN / ZH) text dictionary for easy updates
- `site/js/main.js` — Theme switching, language toggle, experience filters, scroll tracking, and clipboard copy
- `site/assets/` — Custom San Francisco Bay Area topographic contour illustrations (light & dark variants)
- `site/portfolio/`, `site/zh/` — Legacy route redirects for backward compatibility

## Local Preview

```bash
python3 -m http.server 8080 --directory site
```

Then open `http://localhost:8080` in your browser.

## Deployment

Pushes to `master` automatically deploy `site/` to the `gh-pages` branch via `.github/workflows/deploy-docs.yml`.
