#!/usr/bin/env node
/* Dependency-free sanity checks for the site. Run: node scripts/check.mjs
   Catches the mistakes a hand-edited static page actually makes: dead anchors,
   missing assets, duplicate ids, markup the CSP would block, and the hero JSON
   drifting away from the real endpoint it claims to show. */
import { readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const OPTIONAL = new Set(["assets/Rafiur_Khan_CV.pdf"]); /* the page degrades to print when this is absent */
const errors = [];
const fail = (msg) => errors.push(msg);

function checkPage(file) {
  const html = read(file);
  const body = html.replace(/<!--[\s\S]*?-->/g, "");

  const ids = [...body.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const seen = new Set();
  for (const id of ids) {
    if (seen.has(id)) fail(`${file}: duplicate id "${id}"`);
    seen.add(id);
  }

  for (const [, ref] of body.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|data:)/.test(ref)) continue;
    if (ref.startsWith("#")) {
      if (ref.length > 1 && !seen.has(ref.slice(1))) fail(`${file}: anchor ${ref} has no target`);
      continue;
    }
    const path = ref.replace(/[?#].*$/, "").replace(/^\//, "") || "index.html";
    if (!existsSync(join(root, path)) && !OPTIONAL.has(path)) fail(`${file}: missing file ${ref}`);
  }

  /* The Content-Security-Policy allows no inline script or style, so none may creep back in. */
  if (/\sstyle="/.test(body)) fail(`${file}: inline style attribute (blocked by the CSP)`);
  if (/\son[a-z]+="/.test(body)) fail(`${file}: inline event handler (blocked by the CSP)`);
  for (const [, attrs, code] of body.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (!/\ssrc=/.test(attrs) && !/application\/ld\+json/.test(attrs) && code.trim()) {
      fail(`${file}: inline script (blocked by the CSP)`);
    }
  }
  if (/<style[\s>]/.test(body)) fail(`${file}: inline <style> block (blocked by the CSP)`);

  for (const [tag] of body.matchAll(/<a\s[^>]*>/g)) {
    if (/target="_blank"/.test(tag) && !/rel="[^"]*noopener/.test(tag)) fail(`${file}: target="_blank" link without rel="noopener"`);
  }
  return body;
}

const index = checkPage("index.html");
checkPage("404.html");

/* Structured data must parse. */
const ld = index.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
try { JSON.parse(ld[1]); } catch (e) { fail(`index.html: JSON-LD does not parse (${e.message})`); }

/* The hero shows the response of a real endpoint; the two must say the same thing. */
const endpoint = index.match(/id="api-link" href="([^"]+)"/)?.[1];
const shown = index.match(/<pre[^>]*id="hero-json"[^>]*>([\s\S]*?)<\/pre>/)?.[1];
if (!endpoint || !shown) {
  fail("index.html: hero endpoint link or JSON block not found");
} else {
  const decode = (s) => s.replace(/<[^>]+>/g, "").replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  try {
    if (!isDeepStrictEqual(JSON.parse(decode(shown)), JSON.parse(read(endpoint)))) {
      fail(`index.html: hero JSON differs from ${endpoint}`);
    }
  } catch (e) {
    fail(`hero JSON or ${endpoint} does not parse (${e.message})`);
  }
}

/* Every section in the nav exists, and every numbered section is in order. */
const numbers = [...index.matchAll(/<span class="idx">(\d+)<\/span>/g)].map((m) => Number(m[1]));
numbers.forEach((n, i) => { if (n !== i + 1) fail(`index.html: section number ${n} is out of order`); });

if (errors.length) {
  console.error(errors.map((e) => "FAIL  " + e).join("\n"));
  process.exit(1);
}
console.log("ok: anchors, assets, ids, CSP-safe markup, structured data, hero JSON");
