/* ==========================================================================
   MathHelp — Mathematical HTML/CSS Renderer (Zero raw LaTeX exposed)
   ========================================================================== */
(function (global) {
  'use strict';

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function eqBlockHTML(innerHTML) {
    return '<div class="math-block"><div class="math-eq">' + innerHTML + '</div></div>';
  }

  global.MathRender = {escapeHTML,eqBlockHTML};
})(window);
