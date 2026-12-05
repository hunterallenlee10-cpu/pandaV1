/* Entry points into the online roof estimate: the hero address box hands the address to
   /roof-estimate/ through sessionStorage (never in the link), the phone bar shows once the
   hero's own buttons scroll away and hides while a field is being typed in, and the first
   page a visitor lands on is kept (no personal data) so a lead can say where it came from. */
(function () {
  'use strict';
  try {
    if (!localStorage.getItem('pest-first-touch')) {
      var q = new URLSearchParams(location.search), ref = '';
      try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
      if (ref === location.hostname) ref = '';
      localStorage.setItem('pest-first-touch', JSON.stringify({ page: location.pathname, ref: ref, utm_source: q.get('utm_source') || '', utm_medium: q.get('utm_medium') || '', utm_campaign: q.get('utm_campaign') || '', at: new Date().toISOString().slice(0, 10) }));
    }
  } catch (e) {}

  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.matches || !f.matches('[data-pest-form]')) return;
    ev.preventDefault();
    var street = f.querySelector('[data-pest-street]'), zip = f.querySelector('[data-pest-zip]'), err = f.querySelector('.pest-box__err');
    var s = (street.value || '').trim(), z = (zip.value || '').replace(/\D/g, '').slice(0, 5);
    if (s.length < 4) { err.textContent = 'Enter your street address.'; street.focus(); return; }
    if (z.length !== 5) { err.textContent = 'Enter your 5-digit ZIP code.'; zip.focus(); return; }
    try { sessionStorage.setItem('pest-start', JSON.stringify({ street: s, zip: z })); } catch (e) {}
    try { (window.dataLayer = window.dataLayer || []).push({ event: 'estimate_start', from: location.pathname }); } catch (e) {}
    location.href = '/roof-estimate/';
  });

  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href="#pest-box"]');
    if (!a) return;
    var box = document.getElementById('pest-box');
    if (!box) return;
    ev.preventDefault();
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    var i = box.querySelector('[data-pest-street]');
    if (i) setTimeout(function () { i.focus({ preventScroll: true }); }, 350);
  });

  var bar = document.querySelector('.pest-bar');
  if (!bar || !('IntersectionObserver' in window)) { if (bar) bar.classList.add('is-on'); return; }
  document.body.classList.add('pest-has-bar');
  var watched = document.querySelectorAll('[data-pest-hero], .pest-box');
  var visible = new Set(), typing = false;
  var update = function () { bar.classList.toggle('is-on', visible.size === 0 && !typing && window.scrollY > 200); };
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); });
    update();
  }, { rootMargin: '-130px 0px -90px 0px' });
  watched.forEach(function (w) { io.observe(w); });
  window.addEventListener('scroll', update, { passive: true });
  document.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches('input,select,textarea')) { typing = true; update(); } });
  document.addEventListener('focusout', function () { typing = false; setTimeout(update, 50); });
  update();
})();
