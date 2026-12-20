# rafiur.github.io

Personal portfolio of Rafiur Khan, backend engineer (Go, Python, applied AI) in Dhaka.

Live: https://rafiur.github.io

## Stack

Hand-written HTML, CSS and JavaScript. No framework, no build step, no runtime dependencies. GitHub Pages serves the `main` branch root as-is.

```
index.html                       all page content (the single source of truth)
404.html                         not-found page
api/v1/engineers/rafiur.json     the endpoint shown in the hero; a real static file you can curl
assets/style.css                 styles: dark and light themes, responsive, print
assets/theme.js                  picks the theme before first paint
assets/main.js                   clock, theme toggle, command menu, terminal, copy buttons
assets/404.js                    shows the requested path on the 404 page
assets/fonts/                    self-hosted IBM Plex Sans and JetBrains Mono (latin, woff2)
assets/og.png                    1200x630 link-preview image
assets/Rafiur_Khan_CV.pdf        CV download (optional, see below)
scripts/check.mjs                dependency-free checks, also run in CI
.github/workflows/check.yml      runs the checks on every push and pull request
```

## Design decisions

- **One place to edit.** The terminal and the command menu (`Ctrl K`) read their content from the page at runtime. Change a role, project or link in `index.html` and both follow.
- **Nothing on the page is made up.** The hero shows a real endpoint. The latency next to it is measured in the visitor's browser, and "last deploy" comes from the `Last-Modified` header.
- **Works without JavaScript.** All content is in the HTML. Scroll animations are switched on by the script itself, so a failed script can never leave content hidden.
- **No third-party code.** Fonts are self-hosted and there are no analytics. A Content-Security-Policy allows scripts and styles from this origin only, with no inline exceptions. The one external request is the profile photo from GitHub.
- **Prints as a résumé.** The print stylesheet turns the page into a compact three-page document. Until a CV PDF is deployed, the CV button opens the print dialog instead of pointing at a missing file.
- **Accessible by default.** Skip link, visible focus, keyboard-operable command menu with focus return, reduced-motion support, and the system colour scheme is respected until the visitor picks one.

## Run locally

```
python -m http.server 8000
```

Then open http://localhost:8000. Open it through a server, not as a file, so the endpoint and CV checks can run.

## Check before pushing

```
node scripts/check.mjs
```

It fails on dead anchors, missing assets, duplicate ids, inline script or style that the CSP would block, and the hero JSON drifting from `api/v1/engineers/rafiur.json`.

## Update content

- **Text, roles, projects, links:** edit `index.html`. Nothing else needs to change.
- **Hero JSON:** edit both the `<pre id="hero-json">` block and `api/v1/engineers/rafiur.json`. The check script fails if they differ.
- **CV:** drop the PDF at `assets/Rafiur_Khan_CV.pdf`. The CV buttons switch from print to download on their own.
- **Link preview:** `assets/og.png` is a 1200x630 screenshot of a small HTML card. Regenerate it if the name, role or tagline changes.

## Licences

IBM Plex Sans and JetBrains Mono are distributed under the SIL Open Font License 1.1.
