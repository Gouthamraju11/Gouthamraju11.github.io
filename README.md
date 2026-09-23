# Goutham Raju — Software Engineering and AI Portfolio

A modern, responsive portfolio for a software engineer working across production AI, backend systems, and application security. It is built with semantic HTML, CSS, and JavaScript and deploys directly to GitHub Pages without a framework or package installation.

## Local preview

Run `python3 -m http.server 8765` and visit `http://localhost:8765`.

## Validate and prepare a Sites preview

Run `python3 scripts/build_static.py` (Python 3 and Node.js required). This checks local asset paths, section anchors, unique IDs, and JavaScript syntax, then stages public files in `dist/`. `.openai/hosting.json` associates the private Sites preview with this checkout. GitHub Pages continues to use the root files.

## Content

- `index.html`: positioning, professional experience, selected systems, engineering stack, credentials, and contact details.
- `assets/Goutham_Raju_Resume.pdf`: current AI/ML software engineering resume, linked from the navigation and contact section.
- `css/style.css`: responsive layout, dark/light themes, and print styles.
- `js/main.js`: theme preference, mobile navigation, and email composition form.

The contact form opens the visitor's email application; it does not send or store messages. Direct email and professional profile links are also available.

Experience, impact metrics, contact details, and technical focus were aligned to the supplied AI/ML software engineering resume in September 2026. The profile photo uses its original full-color source, and the interface supports dark and light themes, reduced motion, keyboard navigation, and responsive layouts.
