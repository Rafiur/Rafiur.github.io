/* Interactions only. All content lives in index.html: the command menu and the
   terminal read it from the page, so there is one place to edit and nothing to keep in sync. */
(function () {
  "use strict";

  var root = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var text = function (el) { return el ? el.textContent.replace(/\s+/g, " ").trim() : ""; };
  var served = location.protocol.indexOf("http") === 0;

  /* ---------- toast and copy ---------- */
  var toastEl = $("#toast"), toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 1800);
  }
  function fallbackCopy(value) {
    var ta = document.createElement("textarea");
    ta.value = value; ta.setAttribute("readonly", "");
    ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    return ok;
  }
  function copy(value) {
    var done = function () { toast("copied: " + value); };
    var failed = function () { toast("copy failed, select it by hand"); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(done, function () { (fallbackCopy(value) ? done : failed)(); });
    } else { (fallbackCopy(value) ? done : failed)(); }
  }
  $$("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () { copy(b.getAttribute("data-copy")); });
  });

  /* ---------- theme (initial value is set by theme.js before first paint) ---------- */
  var themeMeta = $('meta[name="theme-color"]');
  function applyTheme(t) {
    root.setAttribute("data-theme", t);
    if (themeMeta) themeMeta.setAttribute("content", t === "light" ? "#f6f5f1" : "#0a0d12");
  }
  function storedTheme() { try { return localStorage.getItem("theme"); } catch (e) { return null; } }
  function toggleTheme() {
    var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    applyTheme(next);
    try { localStorage.setItem("theme", next); } catch (e) {}
  }
  applyTheme(root.getAttribute("data-theme") === "light" ? "light" : "dark");
  $("#theme-toggle").addEventListener("click", toggleTheme);
  var mq = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)");
  if (mq && mq.addEventListener) {
    mq.addEventListener("change", function (e) { if (!storedTheme()) applyTheme(e.matches ? "light" : "dark"); });
  }

  /* ---------- Dhaka clock ---------- */
  var clockEl = $("#clock"), clockFmt = null;
  try {
    clockFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Dhaka" });
  } catch (e) {}
  if (clockEl && clockFmt) {
    var tick = function () { clockEl.textContent = clockFmt.format(new Date()); };
    tick(); setInterval(tick, 10000);
    $("#clock-wrap").hidden = false;
  }

  /* ---------- hero console: every number shown is measured, none are made up ---------- */
  var apiLink = $("#api-link");
  if (apiLink && served && window.fetch && window.performance) {
    var t0 = performance.now();
    fetch(apiLink.getAttribute("href"), { cache: "no-store" }).then(function (r) {
      var status = $("#api-status");
      status.textContent = r.ok ? "200 OK" : String(r.status);
      status.className = r.ok ? "code-ok" : "code-err";
      $("#api-latency").textContent = String(Math.max(1, Math.round(performance.now() - t0)));
      $("#api-timing").hidden = false;
    }).catch(function () {});
  }
  /* On GitHub Pages the Last-Modified header is the deploy time. */
  if (served && document.lastModified) {
    var modified = new Date(document.lastModified);
    if (!isNaN(modified)) {
      $("#last-sync").textContent = modified.toISOString().slice(0, 10);
      $("#deploy-gauge").hidden = false;
    }
  }

  $("#year").textContent = String(new Date().getFullYear());

  /* ---------- tenure of the current role ---------- */
  $$("[data-since]").forEach(function (el) {
    var m = /^(\d{4})-(\d{2})$/.exec(el.getAttribute("data-since"));
    if (!m) return;
    var now = new Date();
    var months = (now.getFullYear() - Number(m[1])) * 12 + (now.getMonth() + 1 - Number(m[2])) + 1;
    if (months < 1) return;
    var y = Math.floor(months / 12), mo = months % 12, parts = [];
    if (y) parts.push(y + (y === 1 ? " yr" : " yrs"));
    if (mo) parts.push(mo + (mo === 1 ? " mo" : " mos"));
    el.textContent = parts.join(" ");
  });

  /* ---------- avatar fallback ---------- */
  var avatar = $("#avatar");
  if (avatar) {
    var noImg = function () { avatar.parentNode.classList.add("no-img"); };
    if (avatar.complete && avatar.naturalWidth === 0) noImg();
    else avatar.addEventListener("error", noImg);
  }

  /* ---------- CV: if the PDF is not deployed, offer the print layout instead of a dead link ---------- */
  var cvLinks = $$("a[data-cv]");
  var cvUrl = cvLinks.length ? cvLinks[0].getAttribute("href") : "";
  var cvAvailable = true;
  function printPage() { window.print(); }
  function cvMissing() {
    cvAvailable = false;
    $$("[data-cv-row]").forEach(function (row) { row.hidden = true; });
    cvLinks.forEach(function (a) {
      if (a.closest("[data-cv-row]")) return;
      a.textContent = "Print r\u00e9sum\u00e9";
      a.removeAttribute("download");
      a.setAttribute("href", "#top");
      a.setAttribute("role", "button");
      a.addEventListener("click", function (e) { e.preventDefault(); printPage(); });
    });
  }
  function getCv() {
    if (cvAvailable && cvUrl) location.href = cvUrl; else printPage();
  }
  if (cvUrl && served && window.fetch) {
    fetch(cvUrl, { method: "HEAD" }).then(function (r) { if (!r.ok) cvMissing(); }).catch(cvMissing);
  }

  /* ---------- reveal on scroll and active nav link ---------- */
  var reveals = $$(".reveal");
  if ("IntersectionObserver" in window) {
    /* Anything already on screen stays as it is, so nothing visible ever blinks out. */
    reveals.forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("in");
    });
    root.classList.add("reveal-on");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    reveals.forEach(function (el) { if (!el.classList.contains("in")) io.observe(el); });
    /* Printing must never catch a section mid-fade. */
    window.addEventListener("beforeprint", function () {
      reveals.forEach(function (el) { el.classList.add("in"); });
    });

    var navLinks = $$(".nav a"), navMap = {};
    navLinks.forEach(function (a) { navMap[a.getAttribute("href").slice(1)] = a; });
    var navIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting || !navMap[en.target.id]) return;
        navLinks.forEach(function (a) { a.classList.remove("active"); a.removeAttribute("aria-current"); });
        navMap[en.target.id].classList.add("active");
        navMap[en.target.id].setAttribute("aria-current", "true");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main section[id]").forEach(function (s) { navIo.observe(s); });
  }

  function goTo(id) {
    var el = document.getElementById(id);
    if (el) el.scrollIntoView();
    return !!el;
  }

  /* ---------- command menu (built from the page) ---------- */
  var palette = $("#palette"), pInput = $("#palette-input"), pList = $("#palette-list");
  var sel = 0, filtered = [], lastFocus = null;
  var contactHref = function (key) { var a = $('[data-contact="' + key + '"] a'); return a ? a.href : ""; };
  var email = text($('[data-contact="email"] a'));

  var commands = $$("main section[id]").filter(function (s) { return s.id !== "top"; }).map(function (s) {
    var label = text($("h2", s)).replace(/^\d+\s*/, "");
    return {
      label: label.charAt(0).toUpperCase() + label.slice(1), hint: "section",
      run: function () {
        goTo(s.id);
        if (s.id === "shell") setTimeout(function () { $("#term-input").focus({ preventScroll: true }); }, 400);
      }
    };
  });
  commands.push({ label: "Case study: 12 GB to 4.5 GB", hint: "impact", run: function () { goTo("case-study"); } });
  $$(".project").forEach(function (p) {
    $$(".p-links a", p).forEach(function (a) {
      commands.push({
        label: "Open " + text($("h3", p)) + " (" + text(a).replace(/[^a-z ]/gi, "").trim() + ")",
        hint: a.hostname, run: function () { window.open(a.href, "_blank", "noopener"); }
      });
    });
  });
  if (email) commands.push({ label: "Copy email", hint: email, run: function () { copy(email); } });
  commands.push({ label: "Download CV", hint: "pdf or print", run: getCv });
  ["github", "linkedin"].forEach(function (key) {
    var href = contactHref(key);
    if (href) commands.push({
      label: "Open " + (key === "github" ? "GitHub" : "LinkedIn"), hint: text($('[data-contact="' + key + '"] a')),
      run: function () { window.open(href, "_blank", "noopener"); }
    });
  });
  commands.push({ label: "Print this page", hint: "one-file résumé", run: printPage });
  commands.push({ label: "Toggle theme", hint: "light / dark", run: toggleTheme });

  function mark() {
    $$("li[role=option]", pList).forEach(function (li, i) {
      li.setAttribute("aria-selected", i === sel ? "true" : "false");
      if (i === sel) { pInput.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); }
    });
  }
  function renderPalette() {
    var q = pInput.value.trim().toLowerCase();
    filtered = commands.filter(function (c) { return !q || (c.label + " " + c.hint).toLowerCase().indexOf(q) !== -1; });
    if (sel >= filtered.length) sel = 0;
    pList.textContent = "";
    pInput.removeAttribute("aria-activedescendant");
    if (!filtered.length) {
      var none = document.createElement("li");
      none.className = "empty"; none.textContent = "No matching command";
      pList.appendChild(none);
      return;
    }
    filtered.forEach(function (c, i) {
      var li = document.createElement("li");
      li.id = "pal-" + i;
      li.setAttribute("role", "option");
      var a = document.createElement("span"); a.textContent = c.label;
      var b = document.createElement("span"); b.className = "hint"; b.textContent = c.hint;
      li.appendChild(a); li.appendChild(b);
      li.addEventListener("mousemove", function () { if (sel !== i) { sel = i; mark(); } });
      li.addEventListener("click", function () { runSel(i); });
      pList.appendChild(li);
    });
    mark();
  }
  function openPalette() {
    lastFocus = document.activeElement;
    palette.hidden = false; pInput.value = ""; sel = 0;
    renderPalette(); pInput.focus();
  }
  function closePalette(restoreFocus) {
    palette.hidden = true;
    if (restoreFocus !== false && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function runSel(i) { var c = filtered[i]; closePalette(false); if (c) c.run(); }

  $("#open-palette").addEventListener("click", openPalette);
  palette.addEventListener("mousedown", function (e) { if (e.target === palette) closePalette(); });
  pInput.addEventListener("input", function () { sel = 0; renderPalette(); });
  pInput.addEventListener("keydown", function (e) {
    var n = filtered.length;
    if (e.key === "ArrowDown") { e.preventDefault(); if (n) { sel = (sel + 1) % n; mark(); } }
    else if (e.key === "ArrowUp") { e.preventDefault(); if (n) { sel = (sel - 1 + n) % n; mark(); } }
    else if (e.key === "Enter") { e.preventDefault(); if (n) runSel(sel); }
    else if (e.key === "Tab") { e.preventDefault(); } /* the input is the only focusable element in the dialog */
  });
  document.addEventListener("keydown", function (e) {
    var active = document.activeElement;
    var typing = !!active && (/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) || active.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (palette.hidden) openPalette(); else closePalette();
    } else if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && palette.hidden) {
      e.preventDefault(); openPalette();
    } else if (e.key === "Escape" && !palette.hidden) {
      closePalette();
    }
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform || "")) {
    $$("kbd").forEach(function (k) { if (k.textContent === "Ctrl") k.textContent = "\u2318"; });
  }

  /* ---------- terminal (prints what the page already says) ---------- */
  var out = $("#term-out"), form = $("#term-form"), input = $("#term-input");
  var promptText = text($("label", form)) + " ";
  var past = [], pastIdx = 0;

  function table(rows) {
    var width = rows.reduce(function (w, r) { return Math.max(w, r[0].length); }, 0);
    return rows.map(function (r) { return r[0] + new Array(width - r[0].length + 3).join(" ") + r[1]; });
  }
  var sectionIds = function () { return $$("main section[id]").map(function (s) { return s.id; }).filter(function (id) { return id !== "top"; }); };

  var views = {
    whoami: function () {
      return [
        text($("h1")) + ". " + text($(".eyebrow")) + ".",
        text($(".tagline")),
        $$(".meta-line span:not(.sep)").map(text).join(" / ")
      ];
    },
    experience: function () {
      return table($$(".log").map(function (li) {
        return [text($(".ts", li)), text($(".role", li)) + ", " + text($(".at", li))];
      }));
    },
    projects: function () {
      return table($$(".project").map(function (p) {
        return ["[" + text($(".pill", p)) + "] " + text($("h3", p)), $$(".tags span", p).map(text).join(", ")];
      }));
    },
    stack: function () {
      return table($$(".stack-group").map(function (g) { return [text($("h3", g)) + ":", text($("p", g))]; }));
    },
    learning: function () { return [$$(".now .tags span").map(text).join(", ")]; },
    contact: function () {
      return table($$(".contact-list li").filter(function (li) { return !li.hidden; }).map(function (li) {
        return [text($(".fk", li)) + ":", text(li.children[1])];
      }));
    }
  };
  var help = [
    ["whoami", "short intro"],
    ["experience", "where I've worked"],
    ["projects", "what I've built"],
    ["stack", "tools I use in production"],
    ["learning", "what I'm working on next"],
    ["contact", "how to reach me"],
    ["cv", "download my CV"],
    ["ls", "list sections"],
    ["cd <section>", "jump to a section"],
    ["theme", "toggle light / dark"],
    ["clear", "clear the screen"]
  ];

  function line(value, cls) {
    var p = document.createElement("p");
    if (cls) p.className = cls;
    p.textContent = value;
    out.appendChild(p);
  }
  function echo(cmd) {
    var p = document.createElement("p");
    p.className = "cmd";
    var b = document.createElement("b"); b.textContent = promptText;
    p.appendChild(b); p.appendChild(document.createTextNode(cmd));
    out.appendChild(p);
  }
  function run(raw) {
    var cmd = raw.trim();
    echo(cmd);
    var c = cmd.toLowerCase().replace(/\s+/g, " ");
    if (!c) return;
    if (c === "clear") { out.textContent = ""; return; }
    if (c === "help") { line("commands:"); table(help).forEach(function (t) { line("  " + t); }); return; }
    if (c === "theme") { toggleTheme(); line("theme -> " + root.getAttribute("data-theme")); return; }
    if (c === "cv") {
      line(cvAvailable && cvUrl ? "downloading " + cvUrl + " ..." : "no PDF deployed yet, opening the print layout instead ...");
      getCv();
      return;
    }
    if (c === "sudo hire-me" || c === "sudo hire me") {
      line("permission granted. opening mail client ...");
      if (email) location.href = "mailto:" + email + "?subject=" + encodeURIComponent("Hello " + text($("h1")).split(" ")[0]);
      return;
    }
    if (c === "ls") { line(sectionIds().join("  ")); return; }
    if (c === "cd" || c.indexOf("cd ") === 0) {
      var id = c.slice(3).replace(/[^a-z-]/g, "");
      if (sectionIds().indexOf(id) !== -1 && goTo(id)) line("-> " + id);
      else line("cd: no such section: " + (id || "(none)") + ". Try 'ls'.", "err");
      return;
    }
    if (views.hasOwnProperty(c)) { views[c]().forEach(function (t) { line(t); }); return; }
    line("command not found: " + cmd + ". Type 'help'.", "err");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = input.value;
    if (v.trim()) { past.push(v); pastIdx = past.length; }
    run(v);
    input.value = "";
    out.scrollTop = out.scrollHeight;
  });
  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowUp" && past.length) { e.preventDefault(); pastIdx = Math.max(0, pastIdx - 1); input.value = past[pastIdx]; }
    else if (e.key === "ArrowDown" && past.length) { e.preventDefault(); pastIdx = Math.min(past.length, pastIdx + 1); input.value = past[pastIdx] || ""; }
    else if (e.key === "Tab" && input.value) {
      /* Complete only when there is something to complete, so Tab still leaves the field when it is empty. */
      var v = input.value.toLowerCase();
      var names = Object.keys(views).concat(["help", "clear", "theme", "cv", "ls", "cd "]);
      var hit = names.filter(function (n) { return n.indexOf(v) === 0; });
      if (hit.length === 1) { e.preventDefault(); input.value = hit[0]; }
    }
  });
  $("#terminal").addEventListener("click", function (e) {
    if (e.target.tagName !== "A" && !String(window.getSelection())) input.focus({ preventScroll: true });
  });
})();
