/*
 * Mascot for the logic-puzzle prototypes (art: Tatiana Pridchenko, ru-catfishing/lovable-preview/src/assets/mascots).
 *
 * Include once per page:
 *   <script src="../_shared/mascot.js" data-game="akari" data-back="/purgatory"></script>
 * It adds a top bar (back link + mascot) before <main>/#app and exposes window.Mascot:
 *   Mascot.screen(name)        "list" -> sleep pose; "tutorial" / "game" -> think pose; resets the baseline
 *   Mascot.feed({bad, good, win})  call after every board update; reacts only to changes:
 *                              win -> win pose (stays); more bad cells -> bad (1.6 s); more done units -> good (1.6 s)
 *   Mascot.react(pose)         one-off "good" / "bad" (for tutorial taps on the wrong cell)
 * Poses: think (calm, while playing), good, bad, win, sleep (list screen, or 60 s without input).
 */
(function () {
  "use strict";
  var me = document.currentScript;
  var game = (me && me.dataset.game) || "akari";
  var back = me && me.dataset.back;
  var lang = (function () {
    var m = /[?&]lang=(en|ru)\b/.exec(location.search);
    if (m) return m[1];
    m = /(?:^|;\s*)ig-lang=(en|ru)\b/.exec(document.cookie || "");
    return m ? m[1] : "ru";
  })();
  var base = me ? new URL("mascots/", me.src).href : "mascots/";
  var POSES = ["think", "good", "bad", "win", "sleep"];
  var FLASH_MS = 1600, SLEEP_MS = 60000;
  var srcOf = function (p) { return base + game + "-" + p + ".webp"; };
  POSES.forEach(function (p) { var i = new Image(); i.src = srcOf(p); });

  var css = document.createElement("style");
  css.textContent =
    ".pz-bar{max-width:560px;margin:0 auto;padding:10px 16px 0;display:flex;align-items:flex-end;justify-content:space-between;gap:12px}" +
    ".pz-bar a{font:15px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#6b6b66;text-decoration:underline;padding:6px 0}" +
    ".pz-mascot{width:96px;height:96px;flex:none;margin-left:auto;transition:transform .25s ease}" +
    ".pz-mascot img{width:100%;height:100%;object-fit:contain;display:block}" +
    ".pz-mascot[data-pose=good],.pz-mascot[data-pose=win]{transform:translateY(-4px) scale(1.06)}" +
    ".pz-mascot[data-pose=bad]{animation:pz-shake .35s}" +
    "@keyframes pz-shake{0%,100%{transform:none}30%{transform:translateX(-4px)}70%{transform:translateX(4px)}}" +
    "@media (prefers-reduced-motion:reduce){.pz-mascot{transition:none;animation:none!important}}";
  document.head.appendChild(css);

  var bar = document.createElement("div");
  bar.className = "pz-bar";
  if (back) {
    var a = document.createElement("a");
    a.href = back;
    a.textContent = lang === "en" ? "\u2190 Purgatory" : "← Чистилище";
    bar.appendChild(a);
  }
  var box = document.createElement("div");
  box.className = "pz-mascot";
  var img = document.createElement("img");
  img.alt = "";
  img.width = 96; img.height = 96;
  box.appendChild(img);
  bar.appendChild(box);
  var anchor = document.querySelector("main") || document.getElementById("app") || document.body.firstChild;
  document.body.insertBefore(bar, anchor);

  var calm = "think", flashTimer = 0, sleepTimer = 0, asleep = false, prev = null;
  function paint(p) { box.dataset.pose = p; img.src = srcOf(p); }
  function settle() { flashTimer = 0; paint(asleep ? "sleep" : calm); }
  function flash(p) {
    asleep = false;
    if (calm === "win") return;
    clearTimeout(flashTimer);
    paint(p);
    flashTimer = setTimeout(settle, FLASH_MS);
  }
  function wake() {
    clearTimeout(sleepTimer);
    if (asleep) { asleep = false; if (!flashTimer) settle(); }
    sleepTimer = setTimeout(function () { if (calm === "think") { asleep = true; if (!flashTimer) settle(); } }, SLEEP_MS);
  }
  ["pointerdown", "keydown"].forEach(function (t) { document.addEventListener(t, wake, true); });

  window.Mascot = {
    screen: function (name) {
      prev = null;
      clearTimeout(flashTimer); flashTimer = 0;
      calm = "think";
      asleep = name === "list";
      if (!asleep) wake();
      settle();
    },
    feed: function (s) {
      var now = { bad: s.bad || 0, good: s.good || 0, win: !!s.win };
      var was = prev;
      prev = now;
      if (now.win) { if (calm !== "win") { calm = "win"; asleep = false; clearTimeout(flashTimer); settle(); } return; }
      if (calm === "win") { calm = "think"; settle(); }
      if (!was) return;
      if (now.bad > was.bad) flash("bad");
      else if (now.good > was.good) flash("good");
    },
    react: function (p) { flash(p); }
  };
  paint("think");
  wake();
})();
