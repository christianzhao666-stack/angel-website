/* =====================================================================
   header.js —— 当页面停在首屏大图上时，让页头稍微透出一点点背景照片
   ---------------------------------------------------------------------
   为什么单独写一小段 JS？
   - 纯 CSS 不知道"现在页面滚到哪里了"。
   - 这段代码做的事很简单：
     1. 给 <html> 加上 class="header-overlay"，让首屏上移到页头背后；
     2. 监听滚动：当首屏大图还在页头下面时，给页头加上 class="is-over-hero"
        （半透明 + 轻微毛玻璃，隐约透出仓库照片的灯光）；
        滚过首屏后，去掉这个 class，页头变回实心深色。
   - 如果访客的浏览器禁用了 JS，这两行都不会执行，页面自动退回到
     原来的实心页头 + 普通排版，完全不影响阅读。
   ===================================================================== */
(function () {
  var header = document.querySelector(".site-header");
  var hero = document.querySelector(".hero");
  if (!header || !hero) return;

  document.documentElement.classList.add("header-overlay");

  function update() {
    /* hero.getBoundingClientRect().bottom = 首屏底部距离屏幕顶部的像素数 */
    var overHero = hero.getBoundingClientRect().bottom > header.offsetHeight;
    header.classList.toggle("is-over-hero", overHero);
  }

  update();
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
})();
