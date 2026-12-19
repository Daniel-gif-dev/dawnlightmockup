/* ==========================================================
   Dawnlight Electrical Services: page behaviour
   1. Settings
   2. Smooth scroll with sticky-header offset
   3. Mobile menu
   4. Open Now indicator (West Africa Time)
   5. Scroll reveal
   6. Quote form with confirmation
   ========================================================== */

(function () {
  "use strict";

  /* ---------- 1. Settings ---------- */
  var HEADER_OFFSET = 72;                    // matches --header-h in styles.css
  var QUOTE_EMAIL = "dawnlightelectricalservices@gmail.com";
  var TIMEZONE = "Africa/Lagos";             // West Africa Time, UTC+1, no daylight saving
  var OPEN_DAYS = [1, 2, 3, 4, 5, 6];        // Monday to Saturday (0 = Sunday)
  var OPEN_HOUR = 8, CLOSE_HOUR = 17;        // 8:00 AM to 5:00 PM

  document.documentElement.classList.add("js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 2. Smooth scroll with offset ---------- */
  document.addEventListener("click", function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link) return;
    var id = link.getAttribute("href");
    if (id.length < 2) return;
    var target = document.querySelector(id);
    if (!target) return;

    e.preventDefault();
    var top = target.getBoundingClientRect().top + window.pageYOffset - HEADER_OFFSET;
    window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? "auto" : "smooth" });

    if (history.replaceState) history.replaceState(null, "", id);
    // Move keyboard focus to the section so screen readers follow the jump
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  });

  /* ---------- 3. Mobile menu ---------- */
  var nav = document.getElementById("siteNav");
  var toggle = document.getElementById("navToggle");

  function setMenu(open) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  toggle.addEventListener("click", function () {
    setMenu(toggle.getAttribute("aria-expanded") !== "true");
  });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  window.addEventListener("resize", function () { if (window.innerWidth > 768) setMenu(false); });

  // Highlight the nav link for the section in view
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".site-nav li a:not(.btn)"));
  if ("IntersectionObserver" in window) {
    var sections = navLinks.map(function (a) { return document.querySelector(a.getAttribute("href")); }).filter(Boolean);
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) { a.classList.toggle("is-active", a.getAttribute("href") === "#" + entry.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- 4. Open Now indicator ---------- */
  var statusEl = document.getElementById("openStatus");
  var statusText = document.getElementById("openStatusText");

  function lagosNow() {
    var parts = new Intl.DateTimeFormat("en-US", {
      timeZone: TIMEZONE, weekday: "short", hour: "numeric", minute: "numeric", hour12: false
    }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    var map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { day: map[o.weekday], minutes: (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10) };
  }

  function updateStatus() {
    var now;
    try { now = lagosNow(); } catch (err) { statusText.textContent = "Mon to Sat, 8 AM to 5 PM"; return; }
    var open = OPEN_DAYS.indexOf(now.day) !== -1 && now.minutes >= OPEN_HOUR * 60 && now.minutes < CLOSE_HOUR * 60;
    statusEl.setAttribute("data-open", String(open));
    statusText.textContent = open ? "Open Now" : "Currently Closed";
  }
  updateStatus();
  setInterval(updateStatus, 60000);

  /* ---------- 5. Scroll reveal ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var revealObs = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); obs.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { revealObs.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- 6. Quote form ---------- */
  var form = document.getElementById("quoteForm");
  var confirmBox = document.getElementById("quoteConfirm");

  var fields = [
    { input: document.getElementById("qName"), error: document.getElementById("qNameError"), valid: function (v) { return v.trim().length > 1; } },
    { input: document.getElementById("qPhone"), error: document.getElementById("qPhoneError"), valid: function (v) { return v.replace(/\D/g, "").length >= 7; } }
  ];

  function showError(f, on) {
    f.error.hidden = !on;
    if (on) {
      f.input.setAttribute("aria-invalid", "true");
      f.input.setAttribute("aria-describedby", f.error.id);
    } else {
      f.input.removeAttribute("aria-invalid");
      f.input.removeAttribute("aria-describedby");
    }
  }

  fields.forEach(function (f) {
    f.input.addEventListener("input", function () { if (f.valid(f.input.value)) showError(f, false); });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var firstBad = null;
    fields.forEach(function (f) {
      var ok = f.valid(f.input.value);
      showError(f, !ok);
      if (!ok && !firstBad) firstBad = f.input;
    });
    if (firstBad) { firstBad.focus(); return; }

    var name = document.getElementById("qName").value.trim();
    var phone = document.getElementById("qPhone").value.trim();
    var service = document.getElementById("qService").value;
    var location = document.getElementById("qLocation").value.trim();
    var details = document.getElementById("qDetails").value.trim();

    /*
      NOTE: this page has no server, so nothing is delivered automatically.
      The confirmation offers an email with the details filled in. To receive
      requests directly, post the form data to a service such as Formspree
      or Netlify Forms in this handler.
    */
    var body =
      "Hello Dawnlight Electrical Services,\n\n" +
      "Name: " + name + "\n" +
      "Phone: " + phone + "\n" +
      "Service needed: " + service + "\n" +
      (location ? "Location: " + location + "\n" : "") +
      (details ? "\nProject details:\n" + details + "\n" : "");

    document.getElementById("confirmName").textContent = name.split(" ")[0];
    document.getElementById("confirmService").textContent = service;
    document.getElementById("confirmMail").href =
      "mailto:" + QUOTE_EMAIL + "?subject=" + encodeURIComponent("Quote request: " + service) +
      "&body=" + encodeURIComponent(body);

    form.hidden = true;
    confirmBox.hidden = false;
    confirmBox.focus();
  });

  document.getElementById("quoteReset").addEventListener("click", function () {
    form.reset();
    fields.forEach(function (f) { showError(f, false); });
    confirmBox.hidden = true;
    form.hidden = false;
    document.getElementById("qName").focus();
  });
})();
