/* Personal site of Dr. Federico Winer. No libraries, no external requests, no tracking.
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
    });

    var copy = byId("copy");
    if (copy) copy.addEventListener("click", function () {
      var done = byId("copied"), address = copy.dataset.address;
      var ok = function () { done.textContent = "Copied"; setTimeout(function () { done.textContent = ""; }, 2500); };
      var no = function () { done.textContent = "Select the address and copy it by hand."; };
      if (navigator.clipboard) navigator.clipboard.writeText(address).then(ok, no); else no();
    });

    var form = byId("contact-form");
    if (form) form.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = new FormData(form), say = byId("form-status"), send = form.querySelector("[type=submit]");
      var get = function (k) { return String(data.get(k) || "").trim(); };
      // No endpoint yet: open the visitor's mail app with the message filled in
      if (form.action.indexOf("mailto:") === 0) {
        location.href = form.action + "?subject=" + encodeURIComponent("Message from " + get("name")) +
          "&body=" + encodeURIComponent(get("message") + "\n\n" + [get("name"), get("email"), get("phone")].filter(Boolean).join("\n"));
        say.textContent = "Your mail app should open now. If not, use the address below.";
        return;
      }
      send.disabled = true;
      say.textContent = "Sending…";
      fetch(form.action, { method: "POST", body: data, headers: { Accept: "application/json" } }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        form.reset();
        say.textContent = "Sent. Thank you.";
      }).catch(function () {
        say.textContent = "That didn’t work. Please use the address below.";
      }).then(function () { send.disabled = false; });
    });
  });
})();
