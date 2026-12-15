/*
 * The interface. Pasted content is only ever written to the page with
 * textContent, so it appears as harmless text and is never run or loaded.
 */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var box = $("email");
  var clipboardLinks = [];

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") node.textContent = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { node.append(c); });
    return node;
  }

  var level = function (points) { return points >= 20 ? "high" : points >= 15 ? "mid" : "low"; };

  /* ---------- theme ---------- */
  function setTheme(theme, remember) {
    document.documentElement.dataset.theme = theme;
    $("theme").textContent = theme === "dark" ? "Light theme" : "Dark theme";
    if (remember) try { localStorage.setItem("theme", theme); } catch (e) { /* storage unavailable */ }
  }
  var saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) { /* storage unavailable */ }
  setTheme(saved === "dark" ? "dark" : "light");
  $("theme").addEventListener("click", function () {
    setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark", true);
  });

  /* ---------- input ---------- */
  function edited() {
    $("status").textContent = "";
    if (!$("results").hidden) $("stale").hidden = false;
    document.querySelectorAll(".example").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
    if (!box.value.trim()) forgetLinks();
  }

  function forgetLinks() {
    clipboardLinks = [];
    $("paste-note").hidden = true;
  }

  box.addEventListener("input", edited);

  /* Copying from an email page also copies hidden link addresses. Read them as text, on this device. */
  box.addEventListener("paste", function (event) {
    var html = event.clipboardData && event.clipboardData.getData("text/html");
    var replacing = box.selectionStart === 0 && box.selectionEnd === box.value.length;
    if (replacing) forgetLinks();
    if (!html) return;
    var re = /<a\b[^<>]*?\shref\s*=\s*(?:"([^"]*)"|'([^']*)')[^<>]*>([\s\S]{0,300}?)<\/a>/gi, m, added = 0;
    html = html.slice(0, 500000);
    while ((m = re.exec(html)) && clipboardLinks.length < 60) {
      var url = (m[1] || m[2] || "").replace(/&amp;/g, "&").trim();
      var text = m[3].replace(/<[^<>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
      if (/^https?:/i.test(url) && text) { clipboardLinks.push({ url: url, text: text }); added++; }
    }
    if (added) {
      $("paste-note").textContent = "Your copy also included " + added + (added === 1 ? " hidden link address" : " hidden link addresses") + ". They’ll be checked too.";
      $("paste-note").hidden = false;
    }
  });

  window.EXAMPLES.forEach(function (ex) {
    var button = el("button", { type: "button", class: "example", "aria-pressed": "false", title: ex.hint, text: ex.name });
    button.addEventListener("click", function () {
      forgetLinks();
      box.value = ex.body;
      box.scrollTop = 0;
      edited();
      button.setAttribute("aria-pressed", "true");
      run();
    });
    $("examples").append(el("li", {}, [button]));
  });

  $("clear").addEventListener("click", function () {
    box.value = "";
    edited();
    $("results").hidden = true;
    ["marked", "findings", "advice", "links", "segments", "auth", "unchecked"].forEach(function (id) { $(id).replaceChildren(); });
    box.focus();
  });

  $("analyse").addEventListener("click", run);
  box.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) run();
  });

  /* ---------- results ---------- */
  function run() {
    if (!box.value.trim()) {
      $("status").textContent = "Paste an email first, or choose an example.";
      box.focus();
      return;
    }
    var result = window.Analyser.analyse(box.value, { extraLinks: clipboardLinks });
    render(result);
    $("results").hidden = false;
    $("stale").hidden = true;
    $("verdict-title").focus({ preventScroll: true });
    $("results").scrollIntoView();
  }

  function select(index, from) {
    var item = $("finding-" + index);
    var wasOpen = item.classList.contains("on");
    var open = !(from === "list" && wasOpen);
    document.querySelectorAll("#results .on").forEach(function (n) { n.classList.remove("on"); });
    document.querySelectorAll(".finding").forEach(function (n) {
      n.querySelector("button").setAttribute("aria-expanded", "false");
      n.querySelector(".more").hidden = true;
    });
    if (!open) return;
    item.classList.add("on");
    item.querySelector("button").setAttribute("aria-expanded", "true");
    item.querySelector(".more").hidden = false;
    var marks = Array.prototype.filter.call(document.querySelectorAll("#marked mark"), function (m) {
      return m.dataset.findings.split(" ").indexOf(String(index)) !== -1;
    });
    marks.forEach(function (m) { m.classList.add("on"); });
    var seg = document.querySelector('.seg[data-index="' + index + '"]');
    if (seg) seg.classList.add("on");
    if (marks.length) {
      var pane = $("marked");
      pane.scrollTop += marks[0].getBoundingClientRect().top - pane.getBoundingClientRect().top - 60;
    }
    if (from !== "list") item.scrollIntoView({ block: "nearest" });
  }

  /* Highlight evidence. Overlapping findings share one mark that lists each of them. */
  function markUp(result) {
    var spans = [], cuts = [0, result.text.length];
    result.findings.forEach(function (f, i) {
      f.evidence.forEach(function (e) {
        if (e.start >= 0 && e.end > e.start) {
          spans.push({ start: e.start, end: e.end, index: i, points: f.points });
          cuts.push(e.start, e.end);
        }
      });
    });
    cuts = cuts.sort(function (a, b) { return a - b; }).filter(function (c, i, all) { return i === 0 || c !== all[i - 1]; });
    var out = [], labelled = {};
    for (var i = 0; i < cuts.length - 1; i++) {
      var a = cuts[i], b = cuts[i + 1], piece = result.text.slice(a, b);
      var covering = spans.filter(function (s) { return s.start <= a && s.end >= b; });
      if (!covering.length) { out.push(document.createTextNode(piece)); continue; }
      var ids = covering.map(function (s) { return s.index; }).filter(function (v, k, all) { return all.indexOf(v) === k; }).sort(function (x, y) { return x - y; });
      var mark = el("mark", { class: level(Math.max.apply(null, covering.map(function (s) { return s.points; }))), text: piece });
      mark.dataset.findings = ids.join(" ");
      /* number each finding once, where its highlight ends */
      ids.forEach(function (id) {
        var endsHere = covering.some(function (s) { return s.index === id && s.end === b; });
        if (endsHere && !labelled[id]) { labelled[id] = true; mark.append(el("sup", { text: String(id + 1) })); }
      });
      mark.addEventListener("click", function () {
        var list = this.dataset.findings.split(" ").map(Number);
        var current = list.findIndex(function (n) { return $("finding-" + n).classList.contains("on"); });
        select(list[(current + 1) % list.length], "mark");
      });
      out.push(mark);
    }
    $("marked").replaceChildren.apply($("marked"), out);
    $("marked").scrollTop = 0;
  }

  var SUMMARY = {
    low: "Few warning signs were found. That does not mean the email is safe, so check anything unexpected.",
    suspicious: "At least one warning sign here deserves caution. Verify it independently before you act.",
    high: "This email shows strong signs of phishing or fraud. Don’t act on it until you have verified it another way."
  };

  function advice(result) {
    var has = function () {
      return Array.prototype.some.call(arguments, function (id) { return result.findings.some(function (f) { return f.id === id; }); });
    };
    var list = [];
    if (result.tier.id === "low") list.push("If the message is unexpected or asks for something important, confirm it with the sender through a contact you already have.");
    else list.push("Don’t reply, click, download or pay while you are unsure.");
    list.push("Verify through the organisation’s official website or app, typed or opened by you, not through anything in this email.");
    if (has("linkMismatch", "linkIp", "linkLookalike", "linkDeceptive", "linkShort", "linkSuspicious")) list.push("Leave the links alone. Visiting a suspicious link just to check it can put you at risk.");
    if (has("executable", "macros", "unusualFile", "doubleExtension")) list.push("Do not open the attachment. If it came to a work account, let your IT team inspect it.");
    if (has("password", "harvest", "loginForm", "linkLookalike", "linkMismatch")) list.push("If you already entered a password, change it now on the real site, change it anywhere else you used it, and turn on multi-factor authentication.");
    if (has("mfa")) list.push("If you shared a code or approved a sign-in, change your password, sign out of all devices and contact the service.");
    if (has("bankChange", "payment", "invoice")) list.push("If money has already been sent, call your bank immediately, then report it to the police or your national fraud reporting service.");
    if (result.tier.id !== "low") list.push("Report it: use your email app’s “Report phishing” button, or tell your IT team. Then delete it.");
    return list;
  }

  var counter = 0;
  function countUp(target) {
    cancelAnimationFrame(counter);
    var node = $("score-num");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { node.textContent = target; return; }
    var began = null;
    counter = requestAnimationFrame(function step(now) {
      if (began === null) began = now;
      var t = Math.min((now - began) / 700, 1);
      node.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) counter = requestAnimationFrame(step);
    });
  }

  function render(r) {
    $("verdict").dataset.tier = r.tier.id;
    countUp(r.score);
    $("verdict-title").textContent = r.tier.label;
    $("verdict-title").setAttribute("aria-label", r.tier.label + ", score " + r.score + " out of 100");
    $("verdict-line").textContent = r.findings.length ? SUMMARY[r.tier.id] : "No warning signs from our list were found. That does not mean the email is safe.";

    /* The bar is built from the findings, so its length is the score. */
    var used = 0;
    var segments = [];
    r.findings.forEach(function (f, i) {
      var width = Math.min(f.points, 100 - used);
      used += width;
      if (width <= 0) return;
      var seg = el("button", { type: "button", class: "seg " + level(f.points), title: f.title + ": " + f.points + " points", "aria-label": f.title + ", " + f.points + " points", text: width >= 5 ? String(i + 1) : "" });
      seg.style.width = width + "%";
      seg.style.animationDelay = i * 60 + "ms";
      seg.dataset.index = i;
      seg.addEventListener("click", function () { select(i, "bar"); });
      segments.push(seg);
    });
    $("segments").replaceChildren.apply($("segments"), segments);

    var items = r.findings.map(function (f, i) {
      var button = el("button", { type: "button", "aria-expanded": "false", "aria-controls": "more-" + i }, [
        el("span", { class: "num", text: String(i + 1) }),
        el("span", { text: f.title }),
        el("span", { class: "pts " + level(f.points), text: "+" + f.points })
      ]);
      button.addEventListener("click", function () { select(i, "list"); });
      var seen = [];
      f.evidence.forEach(function (e) {
        var quote = e.start >= 0 ? r.text.slice(e.start, e.end) : "";
        var line = e.note || "Found: “" + quote + "”";
        if (seen.indexOf(line) === -1) seen.push(line);
      });
      var more = el("div", { class: "more", id: "more-" + i }, [
        el("ul", {}, seen.slice(0, 5).map(function (s) { return el("li", { text: s }); })),
        el("p", { text: f.why }),
        el("p", {}, [el("strong", { text: f.action })])
      ]);
      more.hidden = true;
      var item = el("li", { class: "finding", id: "finding-" + i }, [button, more]);
      var peek = function (on) {
        document.querySelectorAll("#marked mark").forEach(function (m) {
          if (m.dataset.findings.split(" ").indexOf(String(i)) !== -1) m.classList.toggle("peek", on);
        });
      };
      item.addEventListener("mouseenter", function () { peek(true); });
      item.addEventListener("mouseleave", function () { peek(false); });
      return item;
    });
    if (!items.length) items = [el("li", { class: "empty", text: "Nothing matched. A carefully written scam can still get this result, so judge whether you expected the message and what it asks you to do." })];
    $("findings").replaceChildren.apply($("findings"), items);
    $("sum").textContent = r.findings.length
      ? (r.total > 100 ? "These add up to " + r.total + " points. The score stops at 100." : "Total: " + r.score + " points.")
      : "Total: 0 points.";

    markUp(r);
    $("advice").replaceChildren.apply($("advice"), advice(r).map(function (t) { return el("li", { text: t }); }));

    var words = { pass: "Passed", fail: "Failed", softfail: "Soft fail", none: "Not set up", neutral: "Neutral", temperror: "Temporary error", permerror: "Setup error" };
    $("auth").replaceChildren.apply($("auth"), ["spf", "dkim", "dmarc"].map(function (k) {
      var v = r.auth[k];
      var tone = v === "pass" ? "good" : v === "fail" || v === "softfail" ? "bad" : "";
      return el("div", {}, [el("dt", { text: k.toUpperCase() }), el("dd", { class: tone, text: v ? words[v] || v : "Not available" })]);
    }));
    $("unchecked").replaceChildren.apply($("unchecked"), r.notChecked.map(function (t) { return el("li", { text: t }); }));

    $("links-block").hidden = !r.links.length;
    $("links").replaceChildren.apply($("links"), r.links.map(function (link) {
      var names = link.issues.map(function (id) { return window.Analyser.RULES[id].title; });
      var rows = [el("strong", { text: link.url })];
      if (link.text) rows.push(el("span", { text: "Shown as: " + link.text }));
      rows.push(el("span", { class: names.length ? "bad" : "", text: names.length ? names.join(". ") : "No warning signs in the address itself." }));
      return el("li", {}, rows);
    }));

    if (r.findings.length && window.matchMedia("(min-width: 901px)").matches) select(0, "bar-initial");
  }

  /* ---------- scoring table ---------- */
  var rules = window.Analyser.RULES;
  $("rules").replaceChildren.apply($("rules"), Object.keys(rules)
    .sort(function (a, b) { return rules[b].points - rules[a].points; })
    .map(function (id) { return el("tr", {}, [el("td", { text: rules[id].title }), el("td", { text: String(rules[id].points) })]); }));

  /* Buttons elsewhere on the page can load an example. */
  document.querySelectorAll("[data-demo]").forEach(function (b) {
    b.addEventListener("click", function () {
      var i = window.EXAMPLES.findIndex(function (e) { return e.id === b.dataset.demo; });
      document.querySelectorAll(".example")[i].click();
    });
  });
})();
