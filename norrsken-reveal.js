/* Single, one-time reveal of headings, intro text and content groups on the two Norrsken pages.
   Content stays visible without JavaScript, without IntersectionObserver and with reduced motion. */
(function () {
  'use strict';
  if (!('IntersectionObserver' in window) || !window.matchMedia) return;
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (mq.matches) return;
  var main = document.querySelector('.nx-main');
  if (!main) return;

  // Sections that hold forms, interactive tools or the essential cohort and programme information, and the hero, never animate.
  var skip = '.nx-hero, .nx-facts, #apply, #review, #agenda, #journey, #cohorts, #programme';
  var targets = [];
  Array.prototype.forEach.call(main.querySelectorAll('section'), function (s) {
    if (s.matches(skip) || s.hidden) return;
    var wrap = s.querySelector(':scope > .nx-wrap') || s;
    var i = 0;
    Array.prototype.forEach.call(wrap.children, function (el) {
      if (el.hidden || el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.matches('.nx-pick, form, .nx-calc')) return;
      el.setAttribute('data-rv', String(Math.min(i, 5)));
      targets.push(el);
      i++;
    });
  });
  if (!targets.length) return;

  var vh = window.innerHeight || document.documentElement.clientHeight;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('nx-rv-in');
      io.unobserve(en.target);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -4% 0px' });

  targets.forEach(function (el) {
    // Anything already on screen at load stays as it is: no flash, no layout shift.
    if (el.getBoundingClientRect().top < vh * 0.92) return;
    el.classList.add('nx-rv');
    io.observe(el);
  });

  // Never leave content hidden: print, or a late change to reduced motion, shows everything.
  function showAll() { targets.forEach(function (el) { el.classList.add('nx-rv-in'); }); }
  window.addEventListener('beforeprint', showAll);
  if (mq.addEventListener) mq.addEventListener('change', function (e) { if (e.matches) showAll(); });
  // Safety net for in-page jumps that land past an element before the observer reports it.
  window.addEventListener('hashchange', function () { setTimeout(function () { targets.forEach(function (el) { if (el.getBoundingClientRect().top < vh) el.classList.add('nx-rv-in'); }); }, 600); });
})();
