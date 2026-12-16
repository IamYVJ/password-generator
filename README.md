# Password Generator

A privacy-first, fully client-side random password generator built with vanilla HTML, CSS, and JavaScript. Deployed on GitHub Pages with no backend, no framework, and no build step.

Live site → [iamyvj.github.io/password-generator](https://iamyvj.github.io/password-generator/)

---

## Features

### Core
- Generate cryptographically random passwords using the Web Crypto API (`crypto.getRandomValues`), with rejection sampling to avoid modulo bias
- Refuses to generate if Web Crypto is unavailable — it never falls back to `Math.random()`
- Adjustable length slider (8–64 characters)
- Toggle uppercase letters, lowercase letters, numbers, and symbols individually; every selected type is guaranteed to appear
- Optionally exclude visually similar characters (O, 0, o, I, l, 1, |)
- Custom characters, merged into the pool or used on their own; emoji and other Unicode characters are supported
- The password regenerates automatically whenever a setting changes, so what you see always matches your settings
- Strength meter based on estimated entropy (length × log₂ of the character pool size), shown in bits
- Copy to clipboard with Clipboard API and a manual fallback

### UI & Experience
- Full-viewport landing page with hero, three info cards, and an animated scroll CTA
- DM Serif Display editorial serif for headings; Plus Jakarta Sans for body text
- Dark and light theme toggle with system preference detection and `localStorage` persistence, applied before first paint so there is no theme flash
- Smooth scroll to the generator section
- Strength bar with animated fill and red-to-green colours tuned for each theme
- Accessible: keyboard-friendly controls, screen-reader labels, and WCAG AA text contrast in both themes

### Privacy
- All generation logic runs in the browser — passwords never touch a server or storage
- Passwords are never logged, transmitted, or persisted beyond the current tab
- An anonymous visit count is recorded with a GoatCounter image pixel, so no third-party JavaScript runs on the page
- A Content-Security-Policy limits the page's scripts to one network destination: the visitor-count endpoint

---

## Tech stack

| Layer | Choice |
|---|---|
| Markup | Semantic HTML5 |
| Styles | Vanilla CSS with custom properties |
| Logic | Vanilla ES6+ JavaScript (IIFE, no modules) |
| Fonts | Google Fonts (DM Serif Display + Plus Jakarta Sans) |
| Hosting | GitHub Pages |
| Dependencies | None |

---

## Project files

| File | Purpose |
|---|---|
| `index.html` | Page markup, metadata and Content-Security-Policy |
| `style.css` | Theme tokens, layout and components |
| `script.js` | Password generation, strength estimate, copy and theme toggle |
| `theme-init.js` | Applies the saved theme in `<head>` before the page renders |
| `favicon.svg` | Site icon |
| `og-image.png` | Social preview image (1200×630) |