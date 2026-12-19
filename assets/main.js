/* Rafiur Khan portfolio: interactions only. Content lives in index.html. */
(function () {
  "use strict";

  var EMAIL = "orkrafiur@gmail.com";
  var GITHUB = "https://github.com/Rafiur";
  var LINKEDIN = "https://www.linkedin.com/in/rafiur-ork/";
  var CV_URL = "assets/Rafiur_Khan_CV.pdf";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- toast ---------- */
  var toastEl = $("#toast"), toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 1800);
  }

  function copy(text) {
    var done = function () { toast("copied: " + text); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }
  $$("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () { copy(b.getAttribute("data-copy")); });
  });

  /* ---------- theme ---------- */
  function setTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "light" ? "#f6f5f1" : "#0a0d12");
    try { localStorage.setItem("theme", t); } catch (e) {}
  }
  function toggleTheme() {
    var cur = document.documentElement.getAttribute("data-theme");
    setTheme(cur === "light" ? "dark" : "light");
  }
  $("#theme-toggle").addEventListener("click", toggleTheme);

  /* ---------- clock, uptime, latency ---------- */
  var clockEl = $("#clock");
  var fmt;
  try {
    fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: "Asia/Dhaka" });
  } catch (e) { fmt = null; }
  function tick() { if (fmt) clockEl.textContent = fmt.format(new Date()); }
  tick(); setInterval(tick, 1000);


  var lat = $("#latency");
  if (lat && window.performance) {
    var ms = Math.max(8, Math.round(performance.now() % 40));
    lat.textContent = String(ms);
  }

  var sync = $("#last-sync");
  if (sync && document.lastModified) {
    var d = new Date(document.lastModified);
    if (!isNaN(d)) sync.textContent = d.toISOString().slice(0, 10);
  }

  $("#year").textContent = String(new Date().getFullYear());

  /* ---------- hide CV links if the PDF is missing ---------- */
  if (location.protocol.indexOf("http") === 0 && window.fetch) {
    fetch(CV_URL, { method: "HEAD" }).then(function (r) {
      if (!r.ok) hideCv();
    }).catch(hideCv);
  }
  var cvAvailable = true;
  function hideCv() {
    cvAvailable = false;
    $$("[data-cv]").forEach(function (a) { a.style.display = "none"; });
    $$("[data-cv-row]").forEach(function (r) { r.style.display = "none"; });
  }

  /* ---------- reveal on scroll ---------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    $$(".reveal").forEach(function (el) { io.observe(el); });

    /* active nav link */
    var links = $$(".nav a");
    var map = {};
    links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var navIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          links.forEach(function (a) { a.classList.remove("active"); });
          map[en.target.id].classList.add("active");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main section[id]").forEach(function (s) { navIo.observe(s); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- command palette ---------- */
  var palette = $("#palette"), pInput = $("#palette-input"), pList = $("#palette-list");
  var sel = 0, filtered = [];
  function go(id) { return function () { var el = document.getElementById(id); if (el) el.scrollIntoView(); }; }
  var commands = [
    { label: "About", hint: "section", run: go("about") },
    { label: "Impact", hint: "section", run: go("impact") },
    { label: "Experience", hint: "section", run: go("experience") },
    { label: "Projects", hint: "section", run: go("projects") },
    { label: "Stack", hint: "section", run: go("stack") },
    { label: "Shell", hint: "section", run: function () { go("shell")(); setTimeout(function () { $("#term-input").focus(); }, 300); } },
    { label: "Contact", hint: "section", run: go("contact") },
    { label: "Copy email", hint: EMAIL, run: function () { copy(EMAIL); } },
    { label: "Download CV", hint: "pdf", run: function () { if (cvAvailable) location.href = CV_URL; else toast("CV not uploaded yet"); } },
    { label: "Open GitHub", hint: "github.com/Rafiur", run: function () { window.open(GITHUB, "_blank", "noopener"); } },
    { label: "Open LinkedIn", hint: "rafiur-ork", run: function () { window.open(LINKEDIN, "_blank", "noopener"); } },
    { label: "Toggle theme", hint: "light / dark", run: toggleTheme }
  ];
  function renderPalette() {
    var q = pInput.value.trim().toLowerCase();
    filtered = commands.filter(function (c) { return !q || (c.label + " " + c.hint).toLowerCase().indexOf(q) !== -1; });
    if (sel >= filtered.length) sel = 0;
    pList.innerHTML = "";
    filtered.forEach(function (c, i) {
      var li = document.createElement("li");
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", i === sel ? "true" : "false");
      var a = document.createElement("span"); a.textContent = c.label;
      var b = document.createElement("span"); b.className = "hint"; b.textContent = c.hint;
      li.appendChild(a); li.appendChild(b);
      li.addEventListener("mouseenter", function () { sel = i; mark(); });
      li.addEventListener("click", function () { runSel(i); });
      pList.appendChild(li);
    });
  }
  function mark() { $$("li", pList).forEach(function (li, i) { li.setAttribute("aria-selected", i === sel ? "true" : "false"); }); }
  function runSel(i) { var c = filtered[i]; closePalette(); if (c) c.run(); }
  function openPalette() { palette.hidden = false; pInput.value = ""; sel = 0; renderPalette(); pInput.focus(); }
  function closePalette() { palette.hidden = true; }

  $("#open-palette").addEventListener("click", openPalette);
  palette.addEventListener("click", function (e) { if (e.target === palette) closePalette(); });
  pInput.addEventListener("input", function () { sel = 0; renderPalette(); });
  pInput.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); sel = (sel + 1) % Math.max(1, filtered.length); mark(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); sel = (sel - 1 + filtered.length) % Math.max(1, filtered.length); mark(); }
    else if (e.key === "Enter") { e.preventDefault(); runSel(sel); }
    else if (e.key === "Escape") { closePalette(); }
  });
  document.addEventListener("keydown", function (e) {
    var typing = /INPUT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); palette.hidden ? openPalette() : closePalette(); }
    else if (e.key === "/" && !typing && palette.hidden) { e.preventDefault(); openPalette(); }
    else if (e.key === "Escape" && !palette.hidden) { closePalette(); }
  });
  /* show Cmd on Mac */
  if (/Mac|iPhone|iPad/.test(navigator.platform || "")) {
    $$("kbd").forEach(function (k) { if (k.textContent === "Ctrl") k.textContent = "\u2318"; });
  }

  /* ---------- terminal ---------- */
  var out = $("#term-out"), form = $("#term-form"), input = $("#term-input");
  var history = [], hIdx = 0;

  var T = {
    help: [
      "commands:",
      "  whoami       short intro",
      "  experience   where I've worked",
      "  projects     what I've built",
      "  stack        tools I use in production",
      "  learning     what I'm working on next",
      "  contact      how to reach me",
      "  cv           download my CV",
      "  theme        toggle light / dark",
      "  clear        clear the screen"
    ],
    whoami: [
      "Rafiur Khan, backend engineer in Dhaka (UTC+6).",
      "~3 years shipping Go and Python services; platforms with 200,000+ users.",
      "I like small memory footprints, honest error paths, and RAG systems that abstain."
    ],
    experience: [
      "2025-10 -> now    Junior Software Engineer  Technonext -> Takeoff Travels (AI/ML team)",
      "2024-07 -> 2025-09 Junior Software Engineer  Gononet Online Solutions",
      "2021-11 -> 2022-05 Software Engineer Trainee Brainstation-23"
    ],
    projects: [
      "[public]   arxiv-rag-pipeline  FastAPI, pgvector, reranker, calibrated abstain",
      "[live]     go-url-shortener    Go, Echo, PostgreSQL, Redis, GitHub Actions",
      "[building] bd-tax-rag          RAG over Bangladesh income-tax law (Bangla + Banglish)",
      "[building] traffic-vision      YOLO detection, tracking, BD number-plate OCR"
    ],
    stack: [
      "go:        Echo, Gin, gRPC, Bun ORM",
      "python:    FastAPI, Pydantic, SQLAlchemy, Alembic, asyncio, Celery, pytest",
      "data:      PostgreSQL, pgvector, MongoDB, Redis",
      "messaging: Kafka, NATS, RabbitMQ",
      "delivery:  Docker, GitHub Actions, Linux"
    ],
    learning: [
      "Go internals (GC, escape analysis, profiling), Kubernetes, AWS, React, LangChain / LlamaIndex."
    ],
    contact: [
      "email:    " + EMAIL,
      "linkedin: linkedin.com/in/rafiur-ork",
      "github:   github.com/Rafiur"
    ]
  };

  function line(text, cls) {
    var p = document.createElement("p");
    if (cls) p.className = cls;
    p.textContent = text;
    out.appendChild(p);
  }
  function echo(cmd) {
    var p = document.createElement("p");
    p.className = "cmd";
    var b = document.createElement("b"); b.textContent = "rafiur@dhaka:~$ ";
    p.appendChild(b); p.appendChild(document.createTextNode(cmd));
    out.appendChild(p);
  }
  function run(raw) {
    var cmd = raw.trim();
    echo(cmd);
    var c = cmd.toLowerCase();
    if (!c) return;
    if (c === "clear") { out.innerHTML = ""; return; }
    if (c === "theme") { toggleTheme(); line("theme -> " + document.documentElement.getAttribute("data-theme")); return; }
    if (c === "cv") {
      if (cvAvailable) { line("downloading " + CV_URL + " ..."); location.href = CV_URL; }
      else line("CV not uploaded yet. Email me and I'll send it.", "err");
      return;
    }
    if (c === "sudo hire-me" || c === "sudo hire me") { line("permission granted. opening mail client ..."); location.href = "mailto:" + EMAIL + "?subject=Hello%20Rafiur"; return; }
    if (c === "ls") { line("about  impact  experience  projects  stack  shell  contact"); return; }
    if (c.indexOf("cd ") === 0) {
      var id = c.slice(3).replace(/[^a-z]/g, "");
      var el = document.getElementById(id);
      if (el) { el.scrollIntoView(); line("-> " + id); } else line("cd: no such section: " + id, "err");
      return;
    }
    if (T[c]) { T[c].forEach(function (t) { line(t); }); return; }
    line("command not found: " + cmd + ". Type 'help'.", "err");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = input.value;
    if (v.trim()) { history.push(v); hIdx = history.length; }
    run(v);
    input.value = "";
    out.scrollTop = out.scrollHeight;
  });
  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowUp" && history.length) { e.preventDefault(); hIdx = Math.max(0, hIdx - 1); input.value = history[hIdx]; }
    else if (e.key === "ArrowDown" && history.length) { e.preventDefault(); hIdx = Math.min(history.length, hIdx + 1); input.value = history[hIdx] || ""; }
    else if (e.key === "Tab") {
      e.preventDefault();
      var v = input.value.toLowerCase();
      var names = Object.keys(T).concat(["clear", "theme", "cv", "ls"]);
      var hit = names.filter(function (n) { return n.indexOf(v) === 0; });
      if (hit.length === 1) input.value = hit[0];
    }
  });
  $("#terminal").addEventListener("click", function (e) { if (e.target.tagName !== "A") input.focus(); });
})();
