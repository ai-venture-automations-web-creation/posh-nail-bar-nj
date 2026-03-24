/**
 * Posh Nail Bar NJ — Main Script
 * Features: sticky header, mobile menu, scroll animations,
 *           counter animation, smooth scroll, gallery lightbox
 */

'use strict';

/* ============================================================
   UTILITIES
   ============================================================ */
function qs(selector, scope) {
  return (scope || document).querySelector(selector);
}

function qsAll(selector, scope) {
  return Array.from((scope || document).querySelectorAll(selector));
}

function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

/* ============================================================
   STICKY HEADER + SCROLL SHADOW
   ============================================================ */
(function initHeader() {
  const header = qs('#site-header');
  if (!header) return;

  let lastScroll = 0;
  let ticking = false;

  function handleScroll() {
    const scrollY = window.scrollY;

    if (scrollY > 60) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }

    lastScroll = scrollY;
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(handleScroll);
      ticking = true;
    }
  }, { passive: true });

  // Initial check
  handleScroll();
})();

/* ============================================================
   MOBILE MENU
   ============================================================ */
(function initMobileMenu() {
  const btn   = qs('#mobile-menu-btn');
  const nav   = qs('#nav-mobile');
  const links = qsAll('.nav-link', nav);
  if (!btn || !nav) return;

  let isOpen = false;

  function openMenu() {
    isOpen = true;
    btn.classList.add('open');
    nav.classList.add('open');
    nav.classList.remove('closed');
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', 'Close menu');
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    isOpen = false;
    btn.classList.remove('open');
    nav.classList.remove('open');
    nav.classList.add('closed');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Open menu');
    document.body.style.overflow = '';
  }

  btn.addEventListener('click', () => {
    isOpen ? closeMenu() : openMenu();
  });

  // Close on nav link click
  links.forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  // Close on outside click
  document.addEventListener('click', (e) => {
    if (isOpen && !nav.contains(e.target) && !btn.contains(e.target)) {
      closeMenu();
    }
  });

  // Close on Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) closeMenu();
  });

  // Close on resize to desktop
  const mq = window.matchMedia('(min-width: 768px)');
  mq.addEventListener('change', (e) => {
    if (e.matches && isOpen) closeMenu();
  });
})();

/* ============================================================
   INTERSECTION OBSERVER — FADE-UP ANIMATIONS
   ============================================================ */
(function initAnimations() {
  if (!('IntersectionObserver' in window)) {
    // Fallback: show all elements
    qsAll('.fade-up').forEach(el => el.classList.add('in-view'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -40px 0px'
  });

  qsAll('.fade-up').forEach(el => observer.observe(el));
})();

/* ============================================================
   COUNTER ANIMATION — STATS BAR
   ============================================================ */
(function initCounters() {
  const counters = qsAll('[data-target]');
  if (!counters.length) return;

  let hasStarted = false;

  function animateCounter(el) {
    const target = parseFloat(el.getAttribute('data-target'));
    const duration = 1600;
    const start = performance.now();
    const isFloat = target % 1 !== 0;

    function step(now) {
      const progress = clamp((now - start) / duration, 0, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = eased * target;

      el.textContent = isFloat
        ? current.toFixed(1)
        : Math.floor(current).toString();

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = isFloat ? target.toFixed(1) : target.toString();
      }
    }

    requestAnimationFrame(step);
  }

  if (!('IntersectionObserver' in window)) {
    counters.forEach(animateCounter);
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && !hasStarted) {
        hasStarted = true;
        counters.forEach(animateCounter);
        observer.disconnect();
      }
    });
  }, { threshold: 0.4 });

  const statsBar = qs('.stats-bar');
  if (statsBar) observer.observe(statsBar);
})();

/* ============================================================
   SMOOTH SCROLL — INTERNAL ANCHOR LINKS
   ============================================================ */
(function initSmoothScroll() {
  const headerHeight = parseInt(
    getComputedStyle(document.documentElement).getPropertyValue('--header-h') || '72'
  );

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;

    const hash = link.getAttribute('href');
    if (hash === '#') return;

    const target = qs(hash);
    if (!target) return;

    e.preventDefault();

    const top = target.getBoundingClientRect().top + window.scrollY - headerHeight - 8;

    window.scrollTo({ top, behavior: 'smooth' });

    // Update URL without jump
    if (history.pushState) {
      history.pushState(null, '', hash);
    }
  });
})();

/* ============================================================
   ACTIVE NAV HIGHLIGHT ON SCROLL
   ============================================================ */
(function initActiveNav() {
  const sections = qsAll('section[id]');
  const navLinks = qsAll('.nav-desktop a');
  if (!sections.length || !navLinks.length) return;

  let ticking = false;

  function updateActive() {
    const scrollMid = window.scrollY + window.innerHeight / 3;

    let current = '';
    sections.forEach(section => {
      if (section.offsetTop <= scrollMid) {
        current = section.id;
      }
    });

    navLinks.forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === '#' + current) {
        link.classList.add('active');
      }
    });

    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(updateActive);
      ticking = true;
    }
  }, { passive: true });

  updateActive();
})();

/* ============================================================
   HERO PARALLAX (subtle, performance-safe)
   ============================================================ */
(function initParallax() {
  const heroImg = qs('.hero-img');
  if (!heroImg) return;

  // Only on desktop — skip on mobile for performance
  const mq = window.matchMedia('(min-width: 768px) and (prefers-reduced-motion: no-preference)');
  if (!mq.matches) return;

  let ticking = false;

  function applyParallax() {
    const scrollY = window.scrollY;
    const heroEl  = qs('.hero');
    if (!heroEl) return;

    const heroBottom = heroEl.offsetTop + heroEl.offsetHeight;
    if (scrollY > heroBottom) {
      ticking = false;
      return;
    }

    const rate = scrollY * 0.3;
    heroImg.style.transform = `translateY(${rate}px)`;
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(applyParallax);
      ticking = true;
    }
  }, { passive: true });
})();

/* ============================================================
   SERVICE CARDS — STAGGER ON SCROLL
   ============================================================ */
(function initServiceStagger() {
  const cards = qsAll('.service-card');
  if (!cards.length || !('IntersectionObserver' in window)) return;

  cards.forEach((card, i) => {
    card.style.transitionDelay = `${(i % 3) * 0.1}s`;
  });
})();

/* ============================================================
   GALLERY — SIMPLE LIGHTBOX
   ============================================================ */
(function initGalleryLightbox() {
  const items = qsAll('.gallery-item');
  if (!items.length) return;

  // Build lightbox DOM
  const overlay = document.createElement('div');
  overlay.id = 'gallery-lightbox';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Image lightbox');
  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 9999;
    background: rgba(0,0,0,0.92);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2rem;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.3s ease;
    cursor: pointer;
  `;

  const imgEl = document.createElement('img');
  imgEl.style.cssText = `
    max-width: 90vw;
    max-height: 85vh;
    object-fit: contain;
    border-radius: 8px;
    box-shadow: 0 30px 80px rgba(0,0,0,0.6);
    transform: scale(0.95);
    transition: transform 0.3s ease;
    cursor: default;
    display: block;
  `;

  const closeBtn = document.createElement('button');
  closeBtn.setAttribute('aria-label', 'Close lightbox');
  closeBtn.style.cssText = `
    position: fixed;
    top: 1.5rem;
    right: 1.5rem;
    background: rgba(255,255,255,0.12);
    border: 1px solid rgba(255,255,255,0.2);
    color: white;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    font-size: 1.4rem;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.2s;
    line-height: 1;
  `;
  closeBtn.innerHTML = '&times;';
  closeBtn.addEventListener('mouseover', () => closeBtn.style.background = 'rgba(255,255,255,0.25)');
  closeBtn.addEventListener('mouseout',  () => closeBtn.style.background = 'rgba(255,255,255,0.12)');

  const captionEl = document.createElement('p');
  captionEl.style.cssText = `
    position: fixed;
    bottom: 2rem;
    left: 50%;
    transform: translateX(-50%);
    color: rgba(255,255,255,0.7);
    font-family: 'Cormorant Garamond', serif;
    font-style: italic;
    font-size: 1.1rem;
    letter-spacing: 0.05em;
    pointer-events: none;
  `;

  overlay.appendChild(imgEl);
  overlay.appendChild(closeBtn);
  overlay.appendChild(captionEl);
  document.body.appendChild(overlay);

  function openLightbox(src, alt) {
    imgEl.src = src;
    imgEl.alt = alt || '';
    captionEl.textContent = alt || '';
    overlay.style.pointerEvents = 'auto';
    overlay.style.opacity = '1';
    imgEl.style.transform = 'scale(1)';
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    overlay.style.opacity = '0';
    overlay.style.pointerEvents = 'none';
    imgEl.style.transform = 'scale(0.95)';
    document.body.style.overflow = '';
  }

  items.forEach(item => {
    item.addEventListener('click', () => {
      const img = item.querySelector('img');
      if (img) openLightbox(img.src, img.alt);
    });

    // Keyboard accessible
    item.setAttribute('tabindex', '0');
    item.setAttribute('role', 'button');
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const img = item.querySelector('img');
        if (img) openLightbox(img.src, img.alt);
      }
    });
  });

  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    closeLightbox();
  });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.style.opacity === '1') closeLightbox();
  });
})();

/* ============================================================
   HERO BADGE — PULSE ANIMATION (CSS fallback via JS class)
   ============================================================ */
(function initHeroBadge() {
  const badge = qs('.hero-badge');
  if (!badge) return;

  // Subtle attention pulse after 3 seconds
  setTimeout(() => {
    badge.style.transition = 'box-shadow 0.4s ease, transform 0.4s ease';
    badge.style.boxShadow = '0 0 0 8px rgba(217,184,168,0.15)';
    badge.style.transform = 'scale(1.04)';
    setTimeout(() => {
      badge.style.boxShadow = '';
      badge.style.transform = '';
    }, 600);
  }, 3000);
})();

/* ============================================================
   SCROLL PROGRESS INDICATOR (thin top bar)
   ============================================================ */
(function initScrollProgress() {
  const bar = document.createElement('div');
  bar.setAttribute('aria-hidden', 'true');
  bar.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    height: 2px;
    width: 0%;
    background: linear-gradient(to right, #D9B8A8, #C9A96E);
    z-index: 9998;
    transition: width 0.1s linear;
    pointer-events: none;
  `;
  document.body.appendChild(bar);

  let ticking = false;

  function updateBar() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    bar.style.width = pct.toFixed(1) + '%';
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(updateBar);
      ticking = true;
    }
  }, { passive: true });
})();

/* ============================================================
   INIT LOG
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  console.log('%cPosh Nail Bar NJ', 'color:#D9B8A8;font-family:serif;font-size:1.4rem;font-style:italic;');
  console.log('%c475 Broad St, Bloomfield, NJ  |  +1 862-930-3692', 'color:#4F4F4F;font-size:0.8rem;');
});
