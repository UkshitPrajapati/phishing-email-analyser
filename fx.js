/* Motion and page behaviour. Nothing here reads or sends the email. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Navigation shrinks into a floating bar; on phones it opens a menu. */
  var nav = $("nav"), menuBtn = $("menu-btn");
  function onScroll() { nav.classList.toggle("scrolled", window.scrollY > 20); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  function menu(open) {
    nav.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.textContent = open ? "Close" : "Menu";
  }
  menuBtn.addEventListener("click", function () { menu(!nav.classList.contains("open")); });
  $("menu").addEventListener("click", function () { menu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") menu(false); });

  document.querySelectorAll(".rule-count").forEach(function (n) { n.textContent = Object.keys(window.Analyser.RULES).length; });

  /* Headline word */
  var words = ["click.", "reply.", "pay.", "sign in."], w = 0;
  function showWord() {
    var letters = words[w].split("").map(function (c, i) {
      var s = document.createElement("span");
      s.textContent = c;
      s.style.animationDelay = i * 45 + "ms";
      return s;
    });
    $("word").replaceChildren.apply($("word"), letters);
  }
  if (!still) setInterval(function () { w = (w + 1) % words.length; showWord(); }, 2600);

  /* Run a canvas drawing only while it is on screen. */
  function animate(canvas, draw) {
    var ctx = canvas.getContext("2d"), t = 0, frame = 0, visible = false, width = 0, height = 0;
    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth; height = canvas.clientHeight;
      canvas.width = width * dpr; canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function paint() {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = getComputedStyle(document.body).color;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      draw(ctx, width, height, t);
    }
    function loop() { t += 0.012; paint(); frame = requestAnimationFrame(loop); }
    size();
    window.addEventListener("resize", function () { size(); paint(); });
    paint();
    if (still) return;
    new IntersectionObserver(function (entries) {
      var now = entries[entries.length - 1].isIntersecting;
      if (now && !visible) loop(); else if (!now) cancelAnimationFrame(frame);
      visible = now;
    }).observe(canvas);
  }

  /* A turning globe made of email characters; it leans toward the pointer. */
  var lean = { x: 0, y: 0 }, goal = { x: 0, y: 0 };
  window.addEventListener("pointermove", function (e) {
    goal.x = e.clientX / window.innerWidth - 0.5;
    goal.y = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });
  var chars = ".·:-=+*#%@";
  animate($("sphere"), function (ctx, w, h, t) {
    lean.x += (goal.x - lean.x) * 0.05; lean.y += (goal.y - lean.y) * 0.05;
    var r = Math.min(w, h) * 0.47, a = t * 0.45 + lean.x * 1.6, b = 0.35 + lean.y * 1.2;
    ctx.font = "13px ui-monospace, monospace";
    for (var lat = 1; lat < 22; lat++) {
      var th = Math.PI * lat / 22, ring = Math.max(6, Math.round(44 * Math.sin(th)));
      for (var k = 0; k < ring; k++) {
        var ph = Math.PI * 2 * k / ring + a;
        var x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph);
        var y2 = y * Math.cos(b) - z * Math.sin(b), z2 = y * Math.sin(b) + z * Math.cos(b);
        var depth = (z2 + 1) / 2;
        ctx.globalAlpha = 0.15 + depth * 0.85;
        ctx.fillText(chars[Math.floor(depth * (chars.length - 1))], w / 2 + x * r, h / 2 + y2 * r);
      }
    }
    ctx.globalAlpha = 1;
  });

  animate($("wave"), function (ctx, w, h, t) {
    ctx.font = "14px ui-monospace, monospace";
    for (var x = 10; x < w; x += 22) for (var y = 10; y < h; y += 22) {
      var v = (Math.sin(x * 0.012 + t * 2) + Math.cos(y * 0.03 + x * 0.006 + t * 1.4) + 2) / 4;
      ctx.globalAlpha = 0.1 + v * 0.9;
      ctx.fillText("·∘○◌●"[Math.floor(v * 4.99)], x, y);
    }
    ctx.globalAlpha = 1;
  });

  /* How it works */
  var scenes = [
    ["your-email.txt", ["From: \"IT Desk\" <help@acme-login.example>", "Subject: Password expires today", "", "Dear User,", "Confirm your password within 2 hours", "at http://192.0.2.10/login"]],
    ["matching-rules", ["\"expires today\"         urgency", "\"Dear User\"             generic greeting", "\"Confirm your password\" asks for password", "\"192.0.2.10\"            number address"]],
    ["score", ["asks for password      +25", "number address         +20", "urgency                +10", "generic greeting       +10", "", "total                   65  High Risk"]]
  ];
  var steps = document.querySelectorAll(".step"), current = 0, timer = 0;
  function show(i) {
    current = i;
    steps.forEach(function (s, k) { s.setAttribute("aria-pressed", String(k === i)); });
    $("window-name").textContent = scenes[i][0];
    $("window-body").replaceChildren.apply($("window-body"), scenes[i][1].map(function (line, k) {
      var s = document.createElement("span");
      s.textContent = line || " ";
      s.style.animationDelay = k * 90 + "ms";
      return s;
    }));
  }
  steps.forEach(function (s, i) {
    s.addEventListener("click", function () { clearInterval(timer); document.body.classList.remove("how-running"); document.body.classList.add("how-paused"); show(i); });
  });
  show(0);
  if (still) document.body.classList.add("how-paused");
  else new IntersectionObserver(function (entries, observer) {
    if (!entries[0].isIntersecting || document.body.classList.contains("how-paused")) return;
    observer.disconnect();
    show(0);
    document.body.classList.add("how-running");
    timer = setInterval(function () { show((current + 1) % 3); }, 5000);
  }, { threshold: 0.4 }).observe($("how"));

  if (!still && "IntersectionObserver" in window) {
    var reveal = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("seen"); reveal.unobserve(e.target); } });
    }, { threshold: 0.15 });
    document.querySelectorAll(".reveal").forEach(function (n) { reveal.observe(n); });
    document.body.classList.add("js-reveal");
  }
})();
