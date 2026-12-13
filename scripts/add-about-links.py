#!/usr/bin/env python3
"""Insert the About link into existing navigation/footer templates (idempotent)."""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
LINK = '<a href="/a-propos.html">À propos</a>'
ITEM = '<li>' + LINK + '</li>'
ZH = '<a href="/a-propos.html" hreflang="fr" lang="fr">À propos</a>'

def insert_once(text, anchor, replacement):
    if text.count(anchor) != 1:
        raise ValueError(f'expected exactly one anchor: {anchor}')
    return text.replace(anchor, replacement, 1)

def update(html, path):
    if path == 'zh/index.html':
        header = re.search(r'<header\b[^>]*>[\s\S]*?</header>', html)
        if not header:
            raise ValueError('Chinese header missing')
        h = header.group()
        if '/a-propos.html' not in h:
            h = insert_once(h, '<a href="/" hreflang="fr">FR</a>', '<a href="/" hreflang="fr">FR</a> ' + ZH)
        html = html[:header.start()] + h + html[header.end():]
    else:
        nav = re.search(r'<nav\b[^>]*aria-label="Navigation principale"[^>]*>[\s\S]*?</nav>', html)
        if nav:
            n = nav.group()
            if '/a-propos.html' not in n:
                if 'class="premium-nav-links"' in n:
                    n = insert_once(n, '</ul>', ITEM + '</ul>')
                elif 'class="site-nav"' in n:
                    anchor = '<a href="#contact">Contact</a>'
                    n = insert_once(n, anchor, LINK + '\n          ' + anchor)
                else:
                    n = insert_once(n, '</nav>', ' ' + LINK + '</nav>')
            html = html[:nav.start()] + n + html[nav.end():]
        elif not re.search(r'<meta\s+name="robots"\s+content="[^"]*noindex', html, re.I):
            raise ValueError('indexable page without recognized navigation')
    footer = re.search(r'<footer\b[^>]*>[\s\S]*?</footer>', html)
    if footer:
        f = footer.group()
        if '/a-propos.html' not in f:
            if path == 'zh/index.html':
                anchor = '<a href="/">Site français</a>'
                f = insert_once(f, anchor, anchor + ' | ' + ZH)
            elif '<h2>Plan du site</h2><ul>' in f:
                anchor = '<h2>Plan du site</h2><ul>'
                f = insert_once(f, anchor, anchor + ITEM)
            elif '<h2>Explorer</h2>' in f:
                # The blog index can mark its own link current or omit it.
                anchor = re.search(r'<a\b[^>]*href="/blog\.html"[^>]*>[^<]*</a>', f)
                if anchor:
                    f = f[:anchor.end()] + LINK + f[anchor.end():]
                else:
                    anchor = re.search(r'<h2>Explorer</h2>', f)
                    f = f[:anchor.end()] + LINK + f[anchor.end():]
            elif 'class="estimate-footer"' in f:
                f = insert_once(f, '</footer>', LINK + '</footer>')
            else:
                raise ValueError('unrecognized footer template')
        html = html[:footer.start()] + f + html[footer.end():]
    elif not re.search(r'<meta\s+name="robots"\s+content="[^"]*noindex', html, re.I):
        raise ValueError('indexable page without footer')
    return html

def run(paths):
    changes = []
    for path in paths:
        # Private/non-indexable quote documents must not acquire marketing navigation.
        if path.startswith('devis-travaux/'):
            continue
        file = ROOT / path
        old = file.read_text(encoding='utf-8')
        try:
            new = update(old, path)
        except ValueError as exc:
            raise ValueError(f'{path}: {exc}') from exc
        if update(new, path) != new:
            raise ValueError(f'{path}: generation not idempotent')
        if new != old:
            changes.append((file, new))
    for file, new in changes:
        file.write_text(new, encoding='utf-8')
    print(f'About navigation: {len(changes)} updated files, {len(paths)} checked')

if __name__ == '__main__':
    from importlib import util
    spec = util.spec_from_file_location('seo_check', ROOT / 'scripts/check-seo.py')
    module = util.module_from_spec(spec)
    spec.loader.exec_module(module)
    redirects = module.redirect_map()
    run([path for path in module.public_paths() if '/' + path not in redirects])
