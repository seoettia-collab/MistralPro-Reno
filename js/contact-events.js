// Contacts Mistral : une seule écoute, sans envoyer les coordonnées ni le texte des liens.
(function () {
  if (window.mprContactTracking) return;
  window.mprContactTracking = true;
  document.addEventListener('click', function (e) {
    const link = e.target?.closest?.('a[href]');
    if (!link || typeof window.gtag !== 'function') return;
    let url;
    try { url = new URL(link.href, location.href); } catch { return; }
    let event;
    if (url.protocol === 'tel:' && /^(?:0|\+33)609109069$/.test(url.pathname.replace(/[\s().-]/g, ''))) event = 'click_to_call';
    else if (url.protocol === 'mailto:' && url.pathname.toLowerCase() === 'contact@mistralpro-reno.fr') event = 'click_email';
    else if (url.protocol === 'https:' && ['wa.me','api.whatsapp.com','web.whatsapp.com'].includes(url.hostname)) event = 'click_whatsapp';
    if (!event) return;
    const pos = link.getAttribute('data-location');
    window.gtag('event', event, {
      send_to: 'G-S4F06V2C5C',
      click_location: ['topbar','footer','sticky','cta_card','header'].includes(pos) ? pos :
        link.closest('footer') ? 'footer' : link.closest('header') ? 'header' : 'content',
      site_area: 'site_principal'
    });
  }, true);
})();
