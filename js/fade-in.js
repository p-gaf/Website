// Fade photos in as they finish loading. Space for each image is already
// reserved by its width/height attributes, so nothing shifts — this only
// softens the moment the picture appears.
//
// Loaded in <head> so the class lands before first paint. The hiding CSS is
// scoped to html.fade-ready, so if this script never runs, images simply show.
(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.add("fade-ready");

  var SELECTOR = ".gallery img, .project-photos img";

  function reveal(img) { img.classList.add("is-loaded"); }

  // load/error don't bubble, but they do reach a capturing listener on document,
  // which also catches the gallery images inserted later by photography.html.
  function onDone(e) {
    var t = e.target;
    if (t && t.tagName === "IMG" && t.matches(SELECTOR)) reveal(t);
  }
  document.addEventListener("load", onDone, true);
  document.addEventListener("error", onDone, true);   // never leave a broken image invisible

  // Images that finished before we were listening (e.g. from cache).
  function sweep() {
    var imgs = document.querySelectorAll(SELECTOR + ":not(.is-loaded)");
    for (var i = 0; i < imgs.length; i++) {
      if (imgs[i].complete && imgs[i].naturalWidth) reveal(imgs[i]);
    }
  }
  document.addEventListener("DOMContentLoaded", function () {
    sweep();
    // The gallery is built after a fetch; catch any of its images already cached.
    new MutationObserver(sweep).observe(document.body, { childList: true, subtree: true });
  });
})();
