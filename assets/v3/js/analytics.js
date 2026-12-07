/* =========================================================
   StudioTM - Analytics avec consentement RGPD
   Ne se déclenche QUE si l'utilisateur a accepté les cookies
   =========================================================
   Gère aussi le bandeau cookies : affiché à la première visite,
   et rouvert par le lien "Gérer les cookies" du pied de page.
   L'accueil a son bandeau dans son HTML, les autres pages le créent ici.
*/
(function () {
  'use strict';

  const GA_ID = 'G-GFHBS8S2BH';

  const CONSENT_KEY = 'stm_cookies_v1';
  const read = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const consent = () => read(CONSENT_KEY) === 'accepted';

  const loadGA = () => {
    window['ga-disable-' + GA_ID] = false;
    if (window.__ga_loaded) return;
    window.__ga_loaded = true;

    // Google Consent Mode v2 par défaut = tout refusé
    window.dataLayer = window.dataLayer || [];
    function gtag(){ dataLayer.push(arguments); }
    window.gtag = gtag;

    gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'granted', // acceptée par l'utilisateur
      wait_for_update: 500
    });

    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);

    gtag('js', new Date());
    gtag('config', GA_ID, {
      anonymize_ip: true,
      cookie_flags: 'SameSite=Strict;Secure'
    });

    // API simple pour tracker des événements custom
    window.stmTrack = (name, params) => gtag('event', name, params || {});
  };

  // Retrait du consentement : la mesure s'arrête et les cookies Google sont supprimés
  const stopGA = () => {
    window['ga-disable-' + GA_ID] = true;
    const host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach((c) => {
      const name = c.split('=')[0].trim();
      if (name !== '_ga' && name.indexOf('_ga_') !== 0) return;
      ['', '; domain=' + host, '; domain=.' + host].forEach((d) => {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  };

  // Si déjà consenti au chargement
  if (consent()) loadGA();

  // Écoute les changements de consentement (bouton "Accepter" cliqué)
  document.addEventListener('stm:consent-accepted', loadGA);

  // Bandeau : créé s'il n'existe pas déjà dans la page (les pages avec pied de page seulement)
  const ensureBanner = () => {
    let banner = document.getElementById('cookie-banner');
    if (banner || !document.querySelector('.site-footer')) return banner;
    // Anglais seulement sur les pages qui ont le choix FR / EN (les pages légales sont en français)
    const en = read('stm_lang') === 'en' && !!document.querySelector('.lang-toggle button[data-lang]');
    document.body.insertAdjacentHTML('beforeend', `
      <aside id="cookie-banner" class="cookie-banner" role="dialog" aria-label="Cookies">
        <h4 data-fr="Cookies et confidentialité" data-en="Cookies and privacy">${en ? 'Cookies and privacy' : 'Cookies et confidentialité'}</h4>
        <p data-fr="StudioTM utilise des cookies de mesure d'audience pour comprendre le nombre de visiteurs, le temps passé sur chaque page et les projets qui vous intéressent. Aucune donnée n'est revendue." data-en="StudioTM uses audience-measurement cookies to understand the number of visitors, the time spent on each page and the projects you care about. No data is ever sold.">${en ? 'StudioTM uses audience-measurement cookies to understand the number of visitors, the time spent on each page and the projects you care about. No data is ever sold.' : "StudioTM utilise des cookies de mesure d'audience pour comprendre le nombre de visiteurs, le temps passé sur chaque page et les projets qui vous intéressent. Aucune donnée n'est revendue."}</p>
        <p style="margin-top:-0.5rem;"><a href="/politique-confidentialite/" style="color:inherit;text-decoration:underline;" data-fr="En savoir plus" data-en="Learn more">${en ? 'Learn more' : 'En savoir plus'}</a></p>
        <div class="buttons">
          <button class="decline" type="button" data-fr="Refuser" data-en="Decline">${en ? 'Decline' : 'Refuser'}</button>
          <button class="accept" type="button" data-fr="Accepter" data-en="Accept">${en ? 'Accept' : 'Accepter'}</button>
        </div>
      </aside>`);
    return document.getElementById('cookie-banner');
  };

  const showBanner = () => {
    const banner = ensureBanner();
    if (banner) setTimeout(() => banner.classList.add('show'), 30);
  };

  // Première visite : sur l'accueil, home.js affiche son bandeau
  if (!read(CONSENT_KEY) && !document.getElementById('cookie-banner')) setTimeout(showBanner, 1500);

  document.addEventListener('click', (e) => {
    if (e.target.closest('.cookie-settings')) {
      e.preventDefault();
      showBanner();
      return;
    }
    const btn = e.target.closest('#cookie-banner button');
    if (!btn) return;
    const accepted = btn.classList.contains('accept');
    try { localStorage.setItem(CONSENT_KEY, accepted ? 'accepted' : 'declined'); } catch (err) {}
    document.getElementById('cookie-banner').classList.remove('show');
    if (accepted) loadGA(); else stopGA();
  });

})();
