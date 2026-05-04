/* Laarish — main.js
   - Sticky header scroll state
   - Mobile nav toggle (hamburger + overlay + focus trap + ESC)
   - Active nav link based on current path
   No dependencies. Defer-loaded. */

(function () {
  'use strict';

  // ---- Sticky header shadow on scroll ------------------------------------
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () {
      if (window.scrollY > 8) header.classList.add('is-scrolled');
      else header.classList.remove('is-scrolled');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // ---- Mobile nav --------------------------------------------------------
  var toggle = document.querySelector('.nav-toggle');
  var overlay = document.querySelector('.mobile-nav');
  var body = document.body;

  function openNav() {
    body.classList.add('nav-open');
    if (toggle) toggle.setAttribute('aria-expanded', 'true');
    if (overlay) {
      overlay.removeAttribute('aria-hidden');
      var firstLink = overlay.querySelector('a, button');
      if (firstLink) firstLink.focus();
    }
  }
  function closeNav() {
    body.classList.remove('nav-open');
    if (toggle) {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.focus();
    }
    if (overlay) overlay.setAttribute('aria-hidden', 'true');
  }
  if (toggle && overlay) {
    toggle.addEventListener('click', function () {
      if (body.classList.contains('nav-open')) closeNav();
      else openNav();
    });
    overlay.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') closeNav();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && body.classList.contains('nav-open')) closeNav();
    });
  }

  // ---- Active nav link ---------------------------------------------------
  var path = window.location.pathname.replace(/\/$/, '') || '/';
  var basename = path.split('/').pop() || 'index';
  document.querySelectorAll('[data-nav-link]').forEach(function (link) {
    var match = link.getAttribute('data-nav-link');
    if (
      (match === 'home' && (path === '/' || basename === 'index' || basename === 'index.html')) ||
      basename === match ||
      basename === match + '.html'
    ) {
      link.classList.add('is-active');
      link.setAttribute('aria-current', 'page');
    }
  });

  // ---- Footer year -------------------------------------------------------
  var year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

  // ---- Coming Soon modal -------------------------------------------------
  // Intercepts "Explore Kits" and "Learn More" clicks across all pages.
  var modal = document.createElement('div');
  modal.id = 'coming-soon-modal';
  modal.innerHTML =
    '<div class="coming-soon-card">' +
      '<h2>Coming Soon</h2>' +
      '<p>We\'re working on this. Check back soon!</p>' +
      '<button class="btn btn--primary" id="coming-soon-close">Got it</button>' +
    '</div>';
  document.body.appendChild(modal);

  function openComingSoon(e) {
    e.preventDefault();
    modal.classList.add('is-open');
    document.getElementById('coming-soon-close').focus();
  }
  function closeComingSoon() {
    modal.classList.remove('is-open');
  }

  document.getElementById('coming-soon-close').addEventListener('click', closeComingSoon);
  modal.addEventListener('click', function (e) {
    if (e.target === modal) closeComingSoon();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeComingSoon();
  });

  document.addEventListener('click', function (e) {
    var el = e.target.closest('a, button, [role="button"]');
    if (!el) return;
    // Explicit opt-in via class — used by the App page's QR card + store buttons
    // for the as-yet-unreleased mobile app.
    if (el.classList.contains('js-coming-soon') || el.closest('.js-coming-soon')) {
      openComingSoon(e);
    }
  });

  // Keyboard support for tabindexed coming-soon triggers (e.g., the QR card).
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var el = e.target;
    if (el.classList && el.classList.contains('js-coming-soon')) {
      e.preventDefault();
      openComingSoon(e);
    }
  });
})();
