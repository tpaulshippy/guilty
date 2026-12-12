/* whenifeelguilty.com — quiet scroll choreography.
   Progressive enhancement only: with JS disabled, all text is
   fully visible (initial hidden states live behind `html.js`). */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- 1. Split phrases into words for the staggered unfurl.
         Runs on elements with [data-split]; preserves <em>. ---- */
  function splitWords(el) {
    var nodes = Array.prototype.slice.call(el.childNodes);
    var index = 0;

    el.setAttribute("aria-label", el.textContent.trim().replace(/\s+/g, " "));
    el.classList.add("split");

    nodes.forEach(function (node) {
      var frag = document.createDocumentFragment();
      var text = node.textContent;
      var isEm = node.nodeType === 1;
      var words = text.split(/(\s+)/);

      words.forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(" "));
          return;
        }
        var w = document.createElement("span");
        w.className = "w";
        w.setAttribute("aria-hidden", "true");
        w.style.setProperty("--i", String(index++));
        if (isEm) {
          var em = document.createElement("em");
          em.textContent = part;
          w.appendChild(em);
        } else {
          w.textContent = part;
        }
        frag.appendChild(w);
      });

      el.replaceChild(frag, node);
    });
  }

  if (!reduceMotion) {
    document.querySelectorAll("[data-split]").forEach(splitWords);
  }

  /* ---- 2. Reveal on entry: phrases + quiet blocks ---- */
  var revealTargets = document.querySelectorAll(".reveal, [data-split]");

  if ("IntersectionObserver" in window && !reduceMotion) {
    var revealer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            revealer.unobserve(entry.target);
          }
        });
      },
      // Trigger early (bottom margin extends the viewport) at a low
      // threshold, so the next phrase begins emerging while the
      // current one is still on screen — continuous flow, no voids.
      { threshold: 0.15, rootMargin: "0px 0px 12% 0px" }
    );
    revealTargets.forEach(function (el) {
      revealer.observe(el);
    });
  } else {
    // No observer, or reduced motion: show everything at once.
    revealTargets.forEach(function (el) {
      el.classList.add("in");
    });
  }

  if (reduceMotion) return; // Stillness from here on. Nothing below runs.

  /* ---- 3. Reading progress (rAF-throttled) ---- */
  var progressFill = document.querySelector(".progress span");
  var ticking = false;

  function updateProgress() {
    ticking = false;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progressFill.style.transform = "scaleX(" + p.toFixed(4) + ")";
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateProgress);
    }
    // The scroll cue belongs to the hero only — fade it once reading begins.
    document.body.classList.toggle("scrolled", window.scrollY > 60);
    updateStage();
    updateDrift();
  }

  /* ---- 4. Atmosphere stage: which section owns the viewport? ---- */
  var staged = document.querySelectorAll("[data-stage]");
  var currentStage = "0";

  function updateStage() {
    var mid = window.scrollY + window.innerHeight * 0.5;
    var best = "0";
    staged.forEach(function (el) {
      if (el.offsetTop <= mid) best = el.getAttribute("data-stage");
    });
    if (best !== currentStage) {
      currentStage = best;
      document.body.setAttribute("data-stage", best);
    }
  }

  /* ---- 5. Faint parallax: visible phrases drift a breath ---- */
  var phrases = document.querySelectorAll(".phrase");

  function updateDrift() {
    var vh = window.innerHeight;
    phrases.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) return;
      var center = r.top + r.height / 2 - vh / 2;
      var drift = Math.max(-1, Math.min(1, center / vh)) * -26;
      el.style.setProperty("--drift", drift.toFixed(1) + "px");
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  document.body.classList.toggle("scrolled", window.scrollY > 60);
  updateProgress();
  updateStage();
  updateDrift();
})();
