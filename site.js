/* Personal site of Dr. Federico Winer. No libraries. Statistics run unless the visitor switches them off.
   Loaded in the head, so a saved display choice applies before the page is drawn. */
(function () {
  "use strict";
  var doc = document, byId = function (id) { return doc.getElementById(id); };

  // Light, dark, larger text and more contrast: remembered in this browser only
  var root = doc.documentElement, look = { mode: "", large: false, contrast: false };
  try {
    var old = JSON.parse(localStorage.getItem("display") || "[]"); // the format before version 35
    if (old.length) {
      look = { mode: old.indexOf("mode-dark") > -1 ? "dark" : old.indexOf("mode-light") > -1 ? "light" : "", large: old.indexOf("large-text") > -1, contrast: old.indexOf("more-contrast") > -1 };
      localStorage.removeItem("display");
      localStorage.setItem("look", JSON.stringify(look));
    }
    look = Object.assign(look, JSON.parse(localStorage.getItem("look") || "{}"));
  } catch (e) { /* storage is off: the device setting applies */ }
  function applyLook() {
    if (look.mode) root.dataset.theme = look.mode; else delete root.dataset.theme;
    root.classList.toggle("large-text", look.large);
    root.classList.toggle("more-contrast", look.contrast);
  }
  function setLook(change) {
    Object.assign(look, change);
    applyLook();
    try { localStorage.setItem("look", JSON.stringify(look)); } catch (e) { /* nothing to do */ }
  }
  root.classList.add("js");
  applyLook();

  // Statistics: Google Tag Manager loads by default. The privacy page switches it off, and Global Privacy Control is respected
  var gtm = doc.currentScript.dataset.gtm;
  function choice(v) {
    try { if (v) localStorage.setItem("statistics", v); return localStorage.getItem("statistics") || v; } catch (e) { return v; }
  }
  function allowed() {
    var v = choice();
    return v ? v === "yes" : !navigator.globalPrivacyControl;
  }
  function track(name, data) { if (window.dataLayer) window.dataLayer.push(Object.assign({ event: name }, data)); }
  function startStatistics() {
    if (window.dataLayer) return;
    window.dataLayer = [{ "gtm.start": Date.now(), event: "gtm.js" }];
    var s = doc.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtm.js?id=" + gtm;
    doc.head.appendChild(s);
  }
  function forget() {
    doc.cookie.split(";").forEach(function (c) {
      var n = c.split("=")[0].trim();
      if (n.indexOf("_ga") !== 0) return;
      ["", location.hostname, "." + location.hostname, "." + location.hostname.split(".").slice(-2).join(".")].forEach(function (h) {
        doc.cookie = n + "=; max-age=0; path=/" + (h ? "; domain=" + h : "");
      });
    });
  }
  function showState() {
    var on = allowed();
    byId("consent-state").textContent = on ? "Statistics are on." : "Statistics are off.";
    byId("consent-change").textContent = on ? "Switch off" : "Switch on";
  }
  if (gtm && allowed()) startStatistics();

  doc.addEventListener("DOMContentLoaded", function () {
    // Light and dark. Back on the device's own setting, the choice is forgotten, so the page follows the device again
    var device = matchMedia("(prefers-color-scheme: dark)"), mode = byId("mode");
    mode.hidden = byId("options").hidden = false;
    mode.addEventListener("click", function () {
      var dark = look.mode ? look.mode === "dark" : device.matches;
      setLook({ mode: dark === device.matches ? (dark ? "light" : "dark") : "" });
    });
    [["large-text", "large"], ["more-contrast", "contrast"]].forEach(function (x) {
      var button = byId(x[0]), show = function () { button.setAttribute("aria-pressed", String(look[x[1]])); };
      show();
      button.addEventListener("click", function () { var c = {}; c[x[1]] = !look[x[1]]; setLook(c); show(); });
    });

    // Menu on small screens
    var burger = byId("menu-button"), menu = byId("menu");
    burger.hidden = false;
    function setMenu(open) {
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      menu.classList.toggle("open", open);
    }
    var isOpen = function () { return burger.getAttribute("aria-expanded") === "true"; };
    burger.addEventListener("click", function () { setMenu(!isOpen()); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen()) { setMenu(false); burger.focus(); } });
    doc.addEventListener("click", function (e) { if (isOpen() && !e.target.closest(".bar")) setMenu(false); });
    doc.querySelector(".bar").addEventListener("focusout", function (e) {
      if (isOpen() && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMenu(false);
    });

    if (byId("consent-change")) {
      showState();
      byId("consent-change").addEventListener("click", function () {
        var on = !allowed();
        choice(on ? "yes" : "no");
        if (on) startStatistics(); else { forget(); location.reload(); }
        showState();
      });
    }
    byId("year").textContent = new Date().getFullYear();

    // Videos play in a window on this page. YouTube or Vimeo is contacted only after the click
    var player = null;
    doc.addEventListener("click", function (e) {
      var a = e.target.closest("a[data-play]");
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || !window.HTMLDialogElement) return;
      e.preventDefault();
      if (!player) {
        player = doc.createElement("dialog");
        player.className = "player";
        player.innerHTML = '<div class="screen"></div><p><a rel="noopener noreferrer"></a><button type="button">Close</button></p>';
        doc.body.appendChild(player);
        player.addEventListener("click", function (x) { if (x.target === player || x.target.tagName === "BUTTON") player.close(); });
        player.addEventListener("close", function () { player.querySelector(".screen").textContent = ""; });
      }
      var name = a.dataset.title, out = player.querySelector("a");
      var frame = doc.createElement("iframe");
      frame.src = a.dataset.play;
      frame.title = name;
      frame.allow = "autoplay; fullscreen; encrypted-media; picture-in-picture";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      player.setAttribute("aria-label", name);
      player.classList.toggle("tall", a.hasAttribute("data-tall"));
      player.querySelector(".screen").appendChild(frame);
      out.href = a.href;
      out.textContent = /vimeo/.test(a.href) ? "Open in Vimeo" : "Open in YouTube";
      player.showModal();
      track("video_open", { video_title: name });
    });

    var copy = byId("copy");
    if (copy) copy.addEventListener("click", function () {
      var done = byId("copied"), address = copy.dataset.address;
      var ok = function () { done.textContent = "Copied"; setTimeout(function () { done.textContent = ""; }, 2500); };
      var no = function () { done.textContent = "Select the address and copy it by hand."; };
      if (navigator.clipboard) navigator.clipboard.writeText(address).then(function () { ok(); track("email_copy"); }, no); else no();
    });

    var form = byId("contact-form");
    if (form) form.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = new FormData(form), say = byId("form-status"), send = form.querySelector("[type=submit]");
      var get = function (k) { return String(data.get(k) || "").trim(); };
      // No endpoint yet: open the visitor's mail app with the message filled in
      if (form.action.indexOf("mailto:") === 0) {
        track("contact_send", { method: "mail_app" });
        location.href = form.action + "?subject=" + encodeURIComponent("Message from fedewiner.com") +
          "&body=" + encodeURIComponent(get("message") + "\n\n" + get("email"));
        say.textContent = "Your mail app should open now. If not, use the address above.";
        return;
      }
      send.disabled = true;
      say.textContent = "Sending…";
      fetch(form.action, { method: "POST", body: data, headers: { Accept: "application/json" } }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        form.reset();
        say.textContent = "Sent. Thank you.";
        track("contact_send", { method: "form" });
      }).catch(function () {
        say.textContent = "That didn’t work. Please use the address above.";
      }).then(function () { send.disabled = false; });
    });
    // Search in a guide. The list of texts is loaded when the field is used
    var find = byId("find"), texts = null;
    if (find) {
      find.parentNode.hidden = false;
      var list = byId("toc-list"), found = byId("found");
      var search = function () {
        var words = find.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
        list.hidden = words.length > 0;
        found.hidden = !words.length;
        if (!words.length || !texts) return;
        var hits = texts.map(function (t) {
          var title = t.title.toLowerCase(), all = title + " " + t.text.toLowerCase();
          if (!words.every(function (w) { return all.indexOf(w) > -1; })) return null;
          return { t: t, score: words.filter(function (w) { return title.indexOf(w) > -1; }).length };
        }).filter(Boolean).sort(function (a, b) { return b.score - a.score; }).slice(0, 12);
        found.textContent = "";
        hits.forEach(function (h) {
          var li = doc.createElement("li"), a = doc.createElement("a"), s = doc.createElement("small");
          a.href = find.dataset.root + h.t.url;
          a.textContent = h.t.title;
          s.textContent = h.t.page;
          a.appendChild(s);
          li.appendChild(a);
          found.appendChild(li);
        });
        if (!hits.length) { var none = doc.createElement("li"); none.className = "note"; none.textContent = "Nothing found"; found.appendChild(none); }
      };
      find.addEventListener("focus", function () {
        if (texts) return;
        fetch(find.dataset.index).then(function (r) { return r.json(); }).then(function (d) { texts = d; search(); }, function () { /* the contents stay usable */ });
      }, { once: true });
      find.addEventListener("input", search);
    }
    var toc = doc.querySelector("details.toc"), wide = matchMedia("(min-width: 64rem)");
    if (toc) {
      var fit = function () { toc.open = wide.matches; };
      fit();
      wide.addEventListener("change", fit);
    }
  });
})();
