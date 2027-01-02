#!/usr/bin/env python3
"""Barre de menu unique pour tout le site (ordinateur, tablette, téléphone).

`python3 scripts/barre-menu.py` pose ou met à jour la barre et son style dans chaque
page qui porte un menu. Relançable sans effet. `--check` sort en erreur si une page est
en retard. Conservés page par page : texte du bandeau, bouton d'action, lien Contact ou Conseils.
"""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
DIRS = ('.', 'services', 'blog')
# Page publicitaire au menu volontairement réduit.
EXCLUES = {'renovation-complete-paris.html'}
WA = 'https://wa.me/33755188937?text=Bonjour%2C%20j%E2%80%99ai%20un%20projet%20de%20travaux.%20Je%20vous%20envoie%20quelques%20photos.'
BANDEAU = 'Paris &amp; Île-de-France · Devis gratuit · Assuré en décennale'


def svg(inner):
    return f'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">{inner}</svg>'


TEL = svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>')
BULLE = svg('<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>')
FLECHE = svg('<path d="M5 12h14M13 6l6 6-6 6"/>')
RESEAUX = (
    ('https://www.facebook.com/profile.php?id=61587951641785', 'Mistral Pro Reno sur Facebook',
     '<path class="p" d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9z"/>'),
    ('https://www.instagram.com/mistral_pro_reno/', 'Mistral Pro Reno sur Instagram',
     '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle class="p" cx="17.2" cy="6.8" r="1.1"/>'),
    ('https://www.linkedin.com/in/ricardo-ettia-264358296/', 'Ricardo Ettia, gérant de Mistral Pro Reno, sur LinkedIn',
     '<path class="p" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.1c0-1.22-.02-2.78-1.7-2.78-1.7 0-1.96 1.33-1.96 2.7V21h-4z"/>'),
)
TRAVAUX = (('/services/salle-de-bain.html', 'Salle de bain'), ('/services/renovation-appartement.html', 'Rénovation d’appartement'),
           ('/services/cuisine.html', 'Cuisine'), ('/services/extension.html', 'Extension'),
           ('/renovation-appartement-haussmannien-paris.html', 'Haussmannien'))
JS = ('<script id="mb-js">(function(){var d=document.getElementById("mb-menu");if(!d||!d.showModal)return;'
      'document.querySelector("[data-mb-ouvrir]").addEventListener("click",function(){d.showModal()});'
      'd.addEventListener("click",function(e){if(e.target===d||e.target.closest("a,[data-mb-fermer]"))d.close()});'
      'matchMedia("(min-width:1100px)").addEventListener("change",function(m){if(m.matches&&d.open)d.close()})})();</script>')
LOGO = '<a class="mb-logo" href="/"><strong>Mistral Pro Reno</strong><small>Entreprise générale du bâtiment</small></a>'


def barre(path, large, bandeau, devis, contact):
    """devis : (attributs href et data, libellé)."""
    liens = [('/travaux.html', 'Travaux'), ('/services.html', 'Métiers'),
             ('/services/restauration-volets-bois.html', 'Volets en bois'), ('/a-propos.html', 'À propos'),
             ('#contact', 'Contact') if contact else ('/blog.html', 'Conseils'),
             ('https://boutique.mistralpro-reno.fr/', 'Boutique')]

    def lien(href, nom, fin=''):
        ici = ''
        if href == '/' + path:
            ici = ' aria-current="page"'
        elif (nom == 'Conseils' and path.startswith('blog/')) or (nom == 'Volets en bois' and path.startswith('restauration-volets-')):
            ici = ' aria-current="true"'
        return f'<a href="{href}"{ici}>{nom}{fin}</a>'

    attrs, libelle = devis
    wa = f'href="{WA}" target="_blank" rel="noopener"'
    reseaux = ''.join(f'<a href="{h}" target="_blank" rel="noopener" aria-label="{n} (nouvel onglet)">{svg(i)}</a>' for h, n, i in RESEAUX)
    return f'''<header class="mb{' mb--large' if large else ''}"><a class="mb-saut" href="#page-content">Aller au contenu</a>
  <div class="mb-haut"><div class="mb-cadre"><p>{bandeau}</p><div class="mb-contacts">
    <a class="mb-tel" href="tel:0609109069" data-location="topbar">{TEL}06 09 10 90 69</a>
    <a {wa} data-location="topbar" aria-label="WhatsApp (nouvel onglet)">{BULLE}WhatsApp</a>
    <span class="mb-reseaux" data-social="header">{reseaux}</span>
  </div></div></div>
  <div class="mb-barre"><div class="mb-cadre">
    {LOGO}
    <nav class="mb-liens" aria-label="Navigation principale">{''.join(lien(*l) for l in liens)}</nav>
    <a class="mb-devis" {attrs}>{libelle}{FLECHE}</a>
    <div class="mb-mobile"><a class="mb-carre mb-tel-carre" href="tel:0609109069" data-location="topbar" aria-label="Appeler le 06 09 10 90 69">{TEL}</a><button class="mb-carre" type="button" aria-label="Ouvrir le menu" aria-haspopup="dialog" aria-controls="mb-menu" data-mb-ouvrir>{svg('<path d="M3 6h18M3 12h18M3 18h18"/>')}</button></div>
  </div></div>
</header>
<dialog class="mb-menu" id="mb-menu" aria-label="Menu"><div class="mb-menu__page">
  <div class="mb-menu__tete">{LOGO}<button class="mb-carre" type="button" aria-label="Fermer le menu" data-mb-fermer>{svg('<path d="M5 5l14 14M19 5L5 19"/>')}</button></div>
  <nav class="mb-menu__liens" aria-label="Menu mobile"><ul>{''.join('<li>' + lien(*l, FLECHE) + '</li>' for l in liens)}</ul></nav>
  <p class="mb-menu__titre">Travaux les plus demandés</p>
  <ul class="mb-menu__travaux">{''.join(f'<li><a href="{h}">{n}</a></li>' for h, n in TRAVAUX)}</ul>
  <div class="mb-menu__actions"><a href="tel:0609109069" data-location="topbar">{TEL}06 09 10 90 69</a><a class="mb-wa" {wa} data-location="topbar" aria-label="WhatsApp (nouvel onglet)">{BULLE}WhatsApp</a><a class="mb-or" {attrs}>{libelle}{FLECHE}</a></div>
</div></dialog>
{JS}'''


MB = re.compile(r'<header class="mb[ "].*?</header>\n<dialog class="mb-menu".*?</dialog>\n<script id="mb-js">.*?</script>', re.S)
MPR = re.compile(r'(?:<a class="mpr-skip"[^>]*>[^<]*</a>\s*)?<header class="mpr-header">.*?</header>\s*<dialog class="mpr-menu-dialog".*?</dialog>', re.S)
MPR_JS = re.compile(r'<script>\(function\(\)\{var d=document\.getElementById\("mpr-menu"\).*?</script>\n?', re.S)
SITE = re.compile(r'<div class="night">\s*<div class="wrap">\s*<div class="topbar">.*?<header class="site-header">.*?</header>\s*</div>\s*</div>', re.S)
PREMIUM = re.compile(r'<header class="premium-header">.*?</header>', re.S)
BOUTON = re.compile(r'<a (?=[^>]*class="(?:mb-devis|btn btn-primary|mpr-btn mpr-btn--primary mpr-btn--sm|premium-header-cta premium-button)")([^>]*)>(.*?)</a>', re.S)


def poser(path, html):
    for motif in (MB, MPR, SITE, PREMIUM):
        m = motif.search(html)
        if m:
            break
    else:
        return html
    ancien = m.group()
    attrs, libelle = BOUTON.search(ancien).groups()
    attrs = ' '.join(re.findall(r'(?:href|data-[\w-]+)="[^"]*"', attrs))
    libelle = re.sub(r'<(svg|span)\b.*?</\1>|<[^>]+>', '', libelle, flags=re.S).strip()
    if motif is PREMIUM:
        attrs, libelle = 'href="/estimation-projet.html"', 'Demander un devis'
    large = motif in (SITE, PREMIUM) or (motif is MB and 'class="mb mb--large"' in ancien)
    texte = re.search(r'class="topbar"><span>(.*?)</span>|class="mb-haut"><div class="mb-cadre"><p>(.*?)</p>', ancien)
    bandeau = (texte.group(1) or texte.group(2)) if texte else BANDEAU
    contact = re.search(r'id="contact"', html) is not None
    html = html[:m.start()] + barre(path, large, bandeau, (attrs, libelle), contact) + html[m.end():]
    html = MPR_JS.sub('', html)
    css = re.sub(r'/\*.*?\*/|\n', '', (ROOT / 'css/barre-menu.css').read_text(encoding='utf-8'), flags=re.S)
    style = f'<style id="mb-css">{css}</style>'
    html = html.replace('/js/premium-site.js?v=1.0', '/js/premium-site.js?v=1.1')
    if 'id="mb-css"' in html:
        return re.sub(r'<style id="mb-css">.*?</style>', lambda _: style, html, flags=re.S)
    return html.replace('</head>', style + '\n</head>', 1)


def run(check=False):
    retard = []
    for d in DIRS:
        for f in sorted((ROOT / d).glob('*.html')):
            path = f.relative_to(ROOT).as_posix()
            if path in EXCLUES:
                continue
            html = f.read_text(encoding='utf-8')
            neuf = poser(path, html)
            if neuf != html:
                retard.append(path)
                if not check:
                    f.write_text(neuf, encoding='utf-8')
    print(('En retard : ' if check else 'Mises à jour : ') + (', '.join(retard) if check else str(len(retard))))
    return 1 if check and retard else 0


if __name__ == '__main__':
    sys.exit(run('--check' in sys.argv))
