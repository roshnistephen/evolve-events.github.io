/* =========================================================================
   Evolve Events and Promotions — site behaviour
   Every module guards for missing elements so one page's markup can't
   break the shared script.
   ========================================================================= */

(function () {
  'use strict';

  var WHATSAPP_NUMBER = '919846090694';
  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------------
     Mobile navigation
     --------------------------------------------------------------------- */
  function initNav() {
    var nav = document.querySelector('.site-nav');
    var toggle = document.getElementById('navToggle');
    var links = document.getElementById('navLinks');

    if (nav) {
      var onScroll = function () {
        nav.classList.toggle('is-scrolled', window.scrollY > 40);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    if (!toggle || !links) return;

    var close = function () {
      toggle.setAttribute('aria-expanded', 'false');
      links.classList.remove('is-open');
    };

    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      links.classList.toggle('is-open', !open);
    });

    links.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', close);
    });

    document.addEventListener('click', function (event) {
      if (!links.classList.contains('is-open')) return;
      if (toggle.contains(event.target) || links.contains(event.target)) return;
      close();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') close();
    });

    // Reset menu state when the layout returns to desktop.
    window.matchMedia('(min-width: 901px)').addEventListener('change', function (e) {
      if (e.matches) close();
    });
  }

  /* ---------------------------------------------------------------------
     Scroll reveal
     --------------------------------------------------------------------- */
  function initReveal() {
    var items = document.querySelectorAll('.reveal');
    if (!items.length) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        // Also reveal anything already scrolled past — a jump to an anchor or a
        // fast flick can skip an element entirely, leaving it stuck at opacity 0.
        var alreadyPassed = entry.boundingClientRect.bottom < 0;
        if (!entry.isIntersecting && !alreadyPassed) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

    items.forEach(function (el, index) {
      // Stagger siblings inside the same grid without hard-coding delays.
      var offset = Number(el.dataset.revealDelay);
      el.style.transitionDelay = (isNaN(offset) ? Math.min(index % 4, 3) * 90 : offset) + 'ms';
      observer.observe(el);
    });
  }

  /* ---------------------------------------------------------------------
     Animated stat counters
     --------------------------------------------------------------------- */
  function initCounters() {
    var counters = document.querySelectorAll('[data-count]');
    if (!counters.length) return;

    var run = function (el) {
      var target = Number(el.dataset.count);
      if (isNaN(target)) return;
      var suffix = el.dataset.countSuffix || '';

      if (prefersReducedMotion) {
        el.textContent = target + suffix;
        return;
      }

      var duration = 1400;
      var start = null;

      var tick = function (timestamp) {
        if (start === null) start = timestamp;
        var progress = Math.min((timestamp - start) / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (progress < 1) requestAnimationFrame(tick);
      };

      requestAnimationFrame(tick);
    };

    if (!('IntersectionObserver' in window)) {
      counters.forEach(run);
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        run(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.5 });

    counters.forEach(function (el) { observer.observe(el); });
  }

  /* ---------------------------------------------------------------------
     Gallery lightbox
     --------------------------------------------------------------------- */
  function initLightbox() {
    var triggers = Array.prototype.slice.call(document.querySelectorAll('.gallery__item'));
    var lightbox = document.getElementById('lightbox');
    if (!triggers.length || !lightbox) return;

    var image = lightbox.querySelector('.lightbox__img');
    var caption = lightbox.querySelector('.lightbox__caption');
    var btnClose = lightbox.querySelector('.lightbox__btn--close');
    var btnPrev = lightbox.querySelector('.lightbox__btn--prev');
    var btnNext = lightbox.querySelector('.lightbox__btn--next');
    var index = 0;
    var lastFocused = null;

    var show = function (i) {
      index = (i + triggers.length) % triggers.length;
      var source = triggers[index].querySelector('img');
      if (!source) return;
      image.src = source.currentSrc || source.src;
      image.alt = source.alt;
      caption.textContent = source.alt;
      caption.setAttribute('aria-label', 'Image ' + (index + 1) + ' of ' + triggers.length);
    };

    var open = function (i) {
      lastFocused = document.activeElement;
      show(i);
      lightbox.classList.add('is-open');
      lightbox.removeAttribute('aria-hidden');
      document.body.style.overflow = 'hidden';
      // The dialog is still `visibility: hidden` this frame, so focus() would
      // be ignored — wait for the style change to land.
      requestAnimationFrame(function () { btnClose.focus(); });
    };

    var close = function () {
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      image.removeAttribute('src');
      if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    };

    triggers.forEach(function (trigger, i) {
      trigger.addEventListener('click', function () { open(i); });
    });

    btnClose.addEventListener('click', close);
    btnPrev.addEventListener('click', function () { show(index - 1); });
    btnNext.addEventListener('click', function () { show(index + 1); });

    lightbox.addEventListener('click', function (event) {
      if (event.target === lightbox) close();
    });

    document.addEventListener('keydown', function (event) {
      if (!lightbox.classList.contains('is-open')) return;
      if (event.key === 'Escape') close();
      if (event.key === 'ArrowLeft') show(index - 1);
      if (event.key === 'ArrowRight') show(index + 1);
      if (event.key === 'Tab') {
        // Keep focus inside the dialog.
        var focusables = [btnClose, btnPrev, btnNext];
        var pos = focusables.indexOf(document.activeElement);
        event.preventDefault();
        var next = event.shiftKey ? pos - 1 : pos + 1;
        focusables[(next + focusables.length) % focusables.length].focus();
      }
    });
  }

  /* ---------------------------------------------------------------------
     Contact form → WhatsApp
     --------------------------------------------------------------------- */
  function initContactForm() {
    var form = document.getElementById('contactForm');
    if (!form) return;

    var status = document.getElementById('formStatus');

    var setError = function (field, message) {
      var wrap = field.closest('.form-field');
      if (!wrap) return;
      var slot = wrap.querySelector('.error');
      wrap.classList.toggle('has-error', Boolean(message));
      field.setAttribute('aria-invalid', message ? 'true' : 'false');
      if (slot) slot.textContent = message || '';
    };

    var validate = function () {
      var ok = true;
      var name = form.elements.name;
      var phone = form.elements.phone;
      var message = form.elements.message;

      if (!name.value.trim()) {
        setError(name, 'Please enter your name.');
        ok = false;
      } else {
        setError(name, '');
      }

      // Accept 10–15 digits, ignoring spaces, dashes, brackets and a leading +.
      var digits = phone.value.replace(/[^\d]/g, '');
      if (digits.length < 10 || digits.length > 15) {
        setError(phone, 'Please enter a valid phone number.');
        ok = false;
      } else {
        setError(phone, '');
      }

      if (message.value.trim().length < 10) {
        setError(message, 'Please tell us a little more (at least 10 characters).');
        ok = false;
      } else {
        setError(message, '');
      }

      return ok;
    };

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      if (!validate()) {
        var firstError = form.querySelector('.has-error input, .has-error textarea');
        if (firstError) firstError.focus();
        return;
      }

      var lines = [
        'Hi Evolve Events, I would like to enquire.',
        '',
        'Name: ' + form.elements.name.value.trim(),
        'Phone: ' + form.elements.phone.value.trim()
      ];

      if (form.elements.service.value) {
        lines.push('Service: ' + form.elements.service.value);
      }

      lines.push('', 'Message:', form.elements.message.value.trim());

      var url = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(lines.join('\n'));
      var opened = window.open(url, '_blank', 'noopener');

      if (!opened) {
        // Popup blocked — navigate in place rather than silently failing.
        window.location.href = url;
        return;
      }

      form.reset();
      if (status) {
        status.hidden = false;
        status.textContent = 'Thanks! WhatsApp is opening with your message — press send to reach us.';
      }
    });

    // Clear an error as soon as the visitor starts fixing it.
    form.querySelectorAll('input, textarea').forEach(function (field) {
      field.addEventListener('input', function () {
        var wrap = field.closest('.form-field');
        if (wrap && wrap.classList.contains('has-error')) setError(field, '');
      });
    });
  }

  /* ---------------------------------------------------------------------
     Current year in the footer
     --------------------------------------------------------------------- */
  function initYear() {
    document.querySelectorAll('[data-year]').forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initNav();
    initReveal();
    initCounters();
    initLightbox();
    initContactForm();
    initYear();
  });
})();
