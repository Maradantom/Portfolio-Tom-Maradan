/* Navigation commune des sous-pages : burger mobile + header au scroll */
(function () {
  'use strict';
  const header = document.querySelector('.site-header');
  const burger = document.querySelector('.burger');
  const nav = document.querySelector('.header-nav');
  if (!header) return;

  if (burger && nav) {
    const close = () => {
      burger.classList.remove('open');
      nav.classList.remove('mobile-open');
      header.classList.remove('menu-open');
      document.body.style.overflow = '';
    };
    burger.addEventListener('click', () => {
      const open = !burger.classList.contains('open');
      burger.classList.toggle('open', open);
      nav.classList.toggle('mobile-open', open);
      header.classList.toggle('menu-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    });
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
  }

  // Header clair sur image (pages projet) : passe en blanc une fois le hero dépassé
  if (header.classList.contains('header-light')) {
    const hero = document.getElementById('pinHero');
    const onScroll = () => {
      const limit = hero ? hero.offsetHeight - header.offsetHeight : 40;
      header.classList.toggle('scrolled', window.scrollY > limit);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  // Traduction FR / EN : le français est dans le HTML, l'anglais dans les attributs data-en*
  const langButtons = document.querySelectorAll('.lang-toggle button[data-lang]');
  if (langButtons.length) {
    // Bandeau cookies (l'accueil a le sien dans son HTML)
    if (!localStorage.getItem('stm_cookies_v1')) {
      document.body.insertAdjacentHTML('beforeend', `
        <aside id="cookie-banner" class="cookie-banner" role="dialog" aria-label="Cookies">
          <h4 data-en="A space designed down to the details.">Un espace pensé jusqu'aux détails.</h4>
          <p data-en="StudioTM uses audience-measurement cookies to understand the number of visitors, the time spent on each page and the projects you care about. No data is ever sold.">StudioTM utilise des cookies de mesure d'audience pour comprendre le nombre de visiteurs, le temps passé sur chaque page et les projets qui vous intéressent. Aucune donnée n'est revendue.</p>
          <div class="buttons">
            <button class="decline" type="button" data-en="Decline">Refuser</button>
            <button class="accept" type="button" data-en="Accept">Accepter</button>
          </div>
        </aside>`);
      const banner = document.getElementById('cookie-banner');
      setTimeout(() => banner.classList.add('show'), 1500);
      banner.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        localStorage.setItem('stm_cookies_v1', b.classList.contains('accept') ? 'accepted' : 'declined');
        banner.classList.remove('show');
      }));
    }
    const swap = (attr, prop, lang) => {
      document.querySelectorAll('[' + attr + ']').forEach(el => {
        const key = 'stm:' + attr;
        if (el[key] === undefined) el[key] = el.dataset.fr || el[prop];
        el[prop] = lang === 'en' ? el.getAttribute(attr) : el[key];
      });
    };
    const apply = (lang) => {
      swap('data-en', 'textContent', lang);
      swap('data-en-html', 'innerHTML', lang);
      swap('data-en-placeholder', 'placeholder', lang);
      swap('data-en-alt', 'alt', lang);
      document.documentElement.lang = lang;
      langButtons.forEach(b => b.classList.toggle('active', b.dataset.lang === lang));
    };
    langButtons.forEach(b => b.addEventListener('click', () => {
      localStorage.setItem('stm_lang', b.dataset.lang);
      apply(b.dataset.lang);
    }));
    if (localStorage.getItem('stm_lang') === 'en') apply('en');
  }
})();
