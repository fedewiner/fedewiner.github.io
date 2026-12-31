/* Personal site of Dr. Federico Winer. No libraries. Google is contacted only after the visitor agrees.
   Loaded right after the header, so a saved display choice applies before the page is drawn. */
(function () {
  "use strict";
  var doc = document, byId = function (id) { return doc.getElementById(id); };

  // Display settings: remembered in this browser only
  var fields = ["mode-auto", "mode-light", "mode-dark", "large-text", "more-contrast"].map(byId);
  try {
    var saved = JSON.parse(localStorage.getItem("display") || "[]");
    if (saved.length) fields.forEach(function (f) { f.checked = saved.indexOf(f.id) > -1; });
  } catch (e) { /* storage is off: the device setting applies */ }
  byId("settings").addEventListener("change", function () {
    try {
      localStorage.setItem("display", JSON.stringify(fields.filter(function (f) { return f.checked; }).map(function (f) { return f.id; })));
    } catch (e) { /* nothing to do */ }
  });

  // Statistics: Google Tag Manager loads only after a yes (Section 25 TDDDG). A no loads nothing
  var gtm = doc.currentScript.dataset.gtm;
  function choice(v) {
    try { if (v) localStorage.setItem("statistics", v); return localStorage.getItem("statistics") || v; } catch (e) { return v; }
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
    var s = byId("consent-state"), v = choice();
    if (s) s.textContent = v === "yes" ? "Your choice: Yes." : v === "no" ? "Your choice: No." : "You have not chosen yet.";
  }
  function ask() {
    if (byId("consent")) return;
    var box = doc.createElement("section");
    box.id = "consent";
    box.setAttribute("aria-label", "Statistics");
    box.innerHTML = '<p>May this site use Google Analytics cookies to count visits and clicks? <a href="privacy.html">Privacy</a></p>' +
      '<div><button class="cta glass" type="button" value="no">No</button><button class="cta glass" type="button" value="yes">Yes</button></div>';
    box.addEventListener("click", function (e) {
      var v = e.target.value;
      if (!v) return;
      var was = window.dataLayer;
      choice(v);
      box.remove();
      showState();
      if (v === "yes") startStatistics();
      else { forget(); if (was) location.reload(); }
    });
    doc.body.appendChild(box);
  }
  if (gtm && choice() === "yes") startStatistics();

  // Menu on small screens
  var burger = byId("menu-button"), menu = byId("menu");
  function setMenu(open) {
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  var isOpen = function () { return burger.getAttribute("aria-expanded") === "true"; };
  burger.addEventListener("click", function () { setMenu(!isOpen()); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen()) { setMenu(false); burger.focus(); } });
  doc.addEventListener("click", function (e) { if (isOpen() && !e.target.closest(".bar")) setMenu(false); });
  doc.querySelector(".bar").addEventListener("focusout", function (e) {
    if (isOpen() && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMenu(false);
  });

  doc.addEventListener("DOMContentLoaded", function () {
    if (gtm && !choice()) ask();
    showState();
    var change = byId("consent-change");
    if (change) change.addEventListener("click", ask);
    byId("year").textContent = new Date().getFullYear();

    // Cards and rows fade in once. Whatever is already on screen stays still
    if ("IntersectionObserver" in window && matchMedia("(prefers-reduced-motion: no-preference)").matches) {
      var seen = new IntersectionObserver(function (list) {
        list.forEach(function (x) {
          if (!x.isIntersecting && x.boundingClientRect.top > 0) return;
          x.target.classList.add("shown");
          seen.unobserve(x.target);
        });
      }, { rootMargin: "0px 0px -6% 0px" });
      doc.querySelectorAll(".part h2, .card, .rows li").forEach(function (el) {
        if (el.getBoundingClientRect().top < innerHeight) return;
        el.classList.add("reveal");
        seen.observe(el);
        el.addEventListener("transitionend", function (e) {
          if (e.target === el && e.propertyName === "opacity") el.classList.remove("reveal", "shown");
        });
      });
    }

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
      var name = (a.querySelector("h3") || a.querySelector("span")).textContent, out = player.querySelector("a");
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
  });
})();
