// L'ouverture du menu est gérée par la barre commune (scripts/barre-menu.py).
(function () {
  'use strict';
  if (document.body.classList.contains('premium-calculator')) {
    var categories = document.querySelectorAll('.main-cat');
    categories.forEach(function (category) {
      category.addEventListener('click', function () {
        categories.forEach(function (item) {
          item.setAttribute('aria-pressed', String(item === category));
        });
      });
    });
  }
})();
