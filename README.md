# rafiur.github.io

Personal portfolio of Rafiur Khan, backend engineer (Go, Python, applied AI) in Dhaka.

Live: https://rafiur.github.io

## Stack

Plain HTML, CSS and JavaScript. No framework, no build step, served by GitHub Pages from the `main` branch root.

```
index.html          all page content
assets/style.css    styles (dark and light themes)
assets/main.js      clock, theme toggle, Ctrl+K command menu, terminal, copy buttons
assets/Rafiur_Khan_CV.pdf   CV download (links hide themselves if this file is missing)
404.html            custom not-found page
favicon.svg
.nojekyll           tells Pages to serve files as-is
```

## Run locally

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Update content

Edit text in `index.html`. Terminal command output lives in the `T` object in `assets/main.js`, so update both when a project or role changes.
