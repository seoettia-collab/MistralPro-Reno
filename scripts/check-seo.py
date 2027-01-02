#!/usr/bin/env python3
"""Build the sitemap and check public pages using Python's standard library.

Run `python scripts/check-seo.py --write` before deployment. No HTTP requests,
credentials, package installation, forms or production writes are used.
"""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit, unquote
import argparse
import collections
import json
import re
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://www.mistralpro-reno.fr/'
NS = 'http://www.sitemaps.org/schemas/sitemap/0.9'
XHTML = 'http://www.w3.org/1999/xhtml'


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.meta = {}
        self.canonicals = []
        self.links = []
        self.assets = []
        self.alternates = []
        self.ids = set()
        self.h1s = []
        self.title = ''
        self.schemas = []
        self.json_errors = []
        self.images_without_alt = 0
        self.read = None
        self.buf = ''
        self.feed((ROOT / path).read_text(encoding='utf-8'))

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get('id'):
            self.ids.add(a['id'])
        if tag in ('title', 'h1') or (tag == 'script' and a.get('type') == 'application/ld+json'):
            self.read = tag
            self.buf = ''
        if tag == 'meta':
            self.meta[a.get('name', a.get('property', ''))] = a.get('content', '')
        if tag == 'link':
            if a.get('rel') == 'canonical':
                self.canonicals.append(a.get('href', ''))
            elif a.get('hreflang'):
                self.alternates.append((a['hreflang'], a.get('href', '')))
            elif a.get('href') and a.get('rel') in ('stylesheet', 'preload', 'icon', 'apple-touch-icon', 'manifest'):
                self.assets.append(a['href'])
        if tag == 'a' and a.get('href'):
            self.links.append(a['href'])
        if tag in ('img', 'script') and a.get('src'):
            self.assets.append(a['src'])
        if tag == 'img' and 'alt' not in a:
            self.images_without_alt += 1

    def handle_data(self, text):
        if self.read:
            self.buf += text

    def handle_endtag(self, tag):
        if tag != self.read:
            return
        text = self.buf.strip()
        if tag == 'title':
            self.title = text
        elif tag == 'h1':
            self.h1s.append(text)
        elif tag == 'script':
            try:
                self.schemas.append(json.loads(text))
            except (ValueError, TypeError) as exc:
                self.json_errors.append(str(exc))
        self.read = None


def local_path(url):
    return unquote(urlsplit(url).path).lstrip('/') or 'index.html'


def document_path(url):
    path = local_path(url)
    return path + 'index.html' if path.endswith('/') else path


def page_url(path):
    if path == 'index.html':
        return BASE
    if path.endswith('/index.html'):
        return BASE + path[:-len('index.html')]
    return BASE + path


def public_paths():
    candidates = list(ROOT.glob('*.html'))
    for directory in ('blog', 'services', 'zh', 'devis-travaux'):
        candidates.extend((ROOT / directory).rglob('*.html'))
    return sorted(str(p.relative_to(ROOT)) for p in candidates
                  if not p.name.startswith('google'))


def redirect_map():
    return dict(re.findall(r'^Redirect\s+301\s+(\S+)\s+(\S+)', (ROOT / '.htaccess').read_text(), re.M))


def indexable(page, redirects):
    return 'noindex' not in page.meta.get('robots', '').lower() and '/' + page.path not in redirects


# Only confirmed significant content changes. Leave undated pages alone.
LAST_MODIFIED = {
    'services/restauration-volets-bois.html': '2027-01-02',
    'restauration-volets-saint-maur-des-fosses.html': '2027-01-02',
    'restauration-volets-champigny-sur-marne.html': '2027-01-02',
    'restauration-volets-le-perreux-sur-marne.html': '2027-01-02',
    'restauration-volets-neuilly-plaisance.html': '2027-01-02',
    'estimation-projet.html': '2026-12-30',
    'renovation-paris-5.html': '2026-12-26',
    'travaux.html': '2026-12-26',
    'services/renovation-appartement.html': '2026-12-26',
    'renovation-paris-16.html': '2026-12-26',
    'renovation-paris-15.html': '2026-12-26',
    'renovation-appartement-haussmannien-paris.html': '2026-12-26',
    'plombier-paris-9.html': '2026-12-26',
    'plombier-paris-20.html': '2026-12-26',
    'plombier-paris-13.html': '2026-12-26',
    'plombier-paris-12.html': '2026-12-26',
    'cost_calculator.html': '2026-12-26',
    'blog/renovation-plomberie-paris-17-2026.html': '2026-12-26',
    'blog/renovation-maison-ile-de-france-2026.html': '2026-12-26',
    'blog/renovation-electricite-paris-2026.html': '2026-12-26',
    'blog/renovation-energetique-paris-2026-aides.html': '2026-12-26',
    'blog/renovation-cuisine-paris-2026.html': '2026-12-26',
    'blog/prix-renovation-salle-de-bain-paris-2026.html': '2026-12-26',
    'blog/prix-renovation-appartement-paris-2026.html': '2026-12-26',
    'blog/prix-ouverture-mur-porteur.html': '2026-12-26',
    'blog/degat-des-eaux-5-etapes.html': '2026-12-26',
    'blog/constat-amiable-degat-des-eaux.html': '2026-12-26',
    'depannage-plomberie-paris-17.html': '2026-12-17',
    'services/entretien-immeuble-syndic-paris.html': '2026-12-17',
    'services/permis-de-construire-declaration-prealable-de-travaux.html': '2026-12-17',
    'services/cuisine.html': '2026-12-26',
    'degat-des-eaux-paris-14.html': '2026-12-26',
    'degat-des-eaux-paris-17.html': '2026-12-26',
    'degat-des-eaux-paris-8.html': '2026-12-26',
    'degat-des-eaux.html': '2026-12-26',
    'services/salle-de-bain.html': '2026-12-26',
    'services/copropriete.html': '2026-12-13',
    'services/maconnerie.html': '2026-12-13',
    'services/carrelage.html': '2026-12-26',
    'a-propos.html': '2026-12-13',
    'renovation-yvelines.html': '2026-12-26',
    'renovation-essonne.html': '2026-12-26',
    'renovation-val-d-oise.html': '2026-12-26',
    'services/extension.html': '2026-12-26',
    'services/isolation.html': '2026-12-26',
    'services/menuiserie.html': '2026-12-26',
    'services/toiture.html': '2026-12-13',
    'renovation-val-de-marne.html': '2026-12-26',
    'renovation-seine-et-marne.html': '2026-12-26',
    'zones-intervention.html': '2026-12-26',
    'renovation-hauts-de-seine.html': '2026-12-12',
    'renovation-seine-saint-denis.html': '2026-12-12',
    'renovation-neuilly-sur-marne.html': '2026-12-26',
    'renovation-boulogne-billancourt.html': '2026-12-26',
    'renovation-neuilly-sur-seine.html': '2026-12-12',
    'renovation-levallois-perret.html': '2026-12-26',
    'renovation-paris-8.html': '2026-12-12',
    'renovation-paris-17.html': '2026-12-26',
    'index.html': '2027-01-02',
    'services.html': '2026-12-26',
    'services/peinture.html': '2026-12-13',
    'services/platrerie.html': '2026-12-26',
    'services/plomberie.html': '2026-12-26',
    'services/electricite.html': '2026-12-26',
}


def sitemap_text(pages):
    ET.register_namespace('', NS)
    ET.register_namespace('xhtml', XHTML)
    root = ET.Element('{' + NS + '}urlset')
    for p in pages:
        node = ET.SubElement(root, '{' + NS + '}url')
        ET.SubElement(node, '{' + NS + '}loc').text = p.canonicals[0]
        if p.path in LAST_MODIFIED:
            ET.SubElement(node, '{' + NS + '}lastmod').text = LAST_MODIFIED[p.path]
        for language, href in p.alternates:
            ET.SubElement(node, '{' + XHTML + '}link', {'rel': 'alternate', 'hreflang': language, 'href': href})
    ET.indent(root, space='  ')
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(root, encoding='unicode') + '\n'


def check(write=False, inventory=None):
    redirects = redirect_map()
    if write:
        import runpy
        runpy.run_path(str(ROOT / 'scripts/add-about-links.py'))['run']([path for path in public_paths() if '/' + path not in redirects])
        # Include contact tracking once on every public page with the direct GA4 tag.
        tag = '<script defer src="/js/contact-events.js?v=1"></script>'
        for path in public_paths():
            file = ROOT / path
            html = file.read_text(encoding='utf-8')
            if '/' + path in redirects or "gtag('config','G-S4F06V2C5C')" not in html:
                continue
            if 'src="/js/contact-events.js' not in html:
                html = html.replace('js/main.js?v=2.0"', 'js/main.js?v=contacts1"').replace('js/main.js"', 'js/main.js?v=contacts1"')
                html = html.replace('</body>', tag + '\n</body>', 1)
                file.write_text(html, encoding='utf-8')
            if html.count('src="/js/contact-events.js') != 1:
                raise ValueError(f'Contact tracking missing or duplicated: {path}')
    pages = {path: Page(path) for path in public_paths()}
    active = [p for p in pages.values() if indexable(p, redirects)]
    errors = []
    paths = set(json.loads(Path(inventory).read_text())) if inventory else {
        str(p.relative_to(ROOT)) for p in ROOT.rglob('*') if p.is_file()
    }
    incoming = collections.Counter()
    titles = collections.defaultdict(list)
    for p in pages.values():
        errors.extend(f'{p.path}: invalid JSON-LD: {e}' for e in p.json_errors)
        if p not in active:
            continue
        if len(p.h1s) != 1:
            errors.append(f'{p.path}: expected one H1, found {len(p.h1s)}')
        if not p.title or not p.meta.get('description'):
            errors.append(f'{p.path}: missing title or description')
        titles[p.title].append(p.path)
        if p.canonicals != [page_url(p.path)]:
            errors.append(f'{p.path}: canonical does not match its public URL')
        if p.images_without_alt:
            errors.append(f'{p.path}: image without alt attribute')
        for href in p.links:
            u = urlsplit(urljoin(page_url(p.path), href))
            if u.netloc != 'www.mistralpro-reno.fr':
                continue
            dest = document_path(u.geturl())
            if dest not in paths:
                errors.append(f'{p.path}: missing internal destination {href}')
            elif u.path in redirects or u.path == '/index.html':
                errors.append(f'{p.path}: non-canonical internal destination {href}')
            elif dest in pages:
                incoming[dest] += 1
        for src in p.assets:
            u = urlsplit(urljoin(page_url(p.path), src))
            if u.netloc == 'www.mistralpro-reno.fr' and local_path(u.geturl()) not in paths:
                errors.append(f'{p.path}: missing asset {src}')
        for lang, href in p.alternates:
            other = pages.get(document_path(href))
            if other is None or not indexable(other, redirects) or other.canonicals != [href]:
                errors.append(f'{p.path}: invalid hreflang destination {lang}: {href}')
            elif not any(own == page_url(p.path) for _, own in other.alternates):
                errors.append(f'{p.path}: hreflang missing reciprocal link from {href}')
    for title, names in titles.items():
        if len(names) > 1:
            errors.append('Duplicate title: ' + ', '.join(names))
    for p in active:
        if p.path != 'index.html' and not incoming[p.path]:
            errors.append(f'{p.path}: indexable page has no internal inbound link')
    if 'blog/TEMPLATE.html' in paths or (ROOT / 'blog/TEMPLATE.html').exists():
        errors.append('Do not publish the editorial template in blog/')
    if errors:
        for error in sorted(set(errors)):
            print('ERROR:', error)
        return 1
    expected = sitemap_text(active)
    if write:
        (ROOT / 'sitemap.xml').write_text(expected, encoding='utf-8')
    elif (ROOT / 'sitemap.xml').read_text(encoding='utf-8') != expected:
        print('ERROR: sitemap is stale; run python scripts/check-seo.py --write')
        return 1
    print(f'PASS: {len(pages)} public HTML pages checked; {len(active)} canonical indexable URLs; '
          f'{sum(p.path.startswith("blog/") for p in active)} blog articles; valid JSON-LD, '
          'internal links, assets, metadata, hreflang and sitemap.')
    return 0


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', help='Regenerate sitemap.xml after successful checks')
    parser.add_argument('--inventory', help='Optional repository path inventory for a partial audit checkout')
    args = parser.parse_args()
    sys.exit(check(args.write, args.inventory))
