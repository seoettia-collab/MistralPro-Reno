# Accueil visuel — 20 décembre 2026

## Décision

Décision du Gérant : site visuel, peu de texte, détails à la demande, priorité
au smartphone. Prototype avant/après validé par Ricardo le 20/12/2026, puis
généralisé dans le design system « Pierre & Laiton ». Ce lot porte **la page
d'accueil seule** (`index.html`). Les autres pages gardent la présentation
actuelle jusqu'à leur propre lot.

Mise en production uniquement après validation du Gérant (fusion dans `main`).

## Ce qui change

- Nouvelle présentation : héros photo (chantier réel), bandeau de confiance,
  cartes de travaux avec photo ou pictogramme, accès direct par métier,
  WhatsApp en 3 étapes (bouton et QR code), méthode en 4 pictogrammes,
  galerie de chantiers, budgets indicatifs, zones en pastilles, bloc devis.
- Détails dépliables (`<details>`) : garanties écrites, autres services.
- WhatsApp : bouton dans l'en-tête, le héros, la section dédiée, le bloc devis,
  le pied de page, la barre d'appel mobile et le bouton flottant ordinateur.
- Menu mobile en `<dialog>` (fermeture par la croix, Échap ou un lien).
- Angles droits partout (2 px), aucun bouton arrondi.
- CSS inline `<style id="accueil-visuel">` : jetons et seules règles utiles du
  design system (préfixe `mpr-`). Pas de `refonte-css` sur cette page.
- Polices auto-hébergées dans `fonts/visuel/` (voir `LISEZMOI.txt`).

## Ce qui ne change pas

- `<title>`, meta description, canonical, hreflang, Open Graph, Twitter,
  vérifications Google/Bing, JSON-LD `GeneralContractor`.
- H1 au texte identique : « Entreprise de rénovation à Paris et en Île-de-France ».
- Tous les liens internes de l'ancienne accueil sont conservés (un seul
  retiré : l'ancre `/services/extension.html#projet-extension`, la carte pointe
  vers la page Extension elle-même).
- Bloc `data-social="block"` « Suivez nos chantiers », icônes `data-social`
  en-tête et pied de page, GA4 chargé tard (script d'origine inchangé).
- Le formulaire de devis reste `/estimation-projet.html` ; les tuiles de type
  de travaux reprennent les paramètres `?projet=` existants. Aucun faux
  formulaire sur l'accueil.

## Images

- Photos de chantiers réels déjà publiées (`images/opt/refonte-*`).
- Une seule image IA : carte « Extension de maison », badge « Visuel IA
  indicatif » (`images/opt/accueil-extension-visuel-ia-640.webp`).
- Prix indicatifs repris de `services/renovation-appartement.html`.

## Contrôles

- `python3 scripts/check-seo.py` : PASS (75 pages, 66 URL indexables).
- `python3 scripts/check-seo.py --write` ne modifie pas la nouvelle accueil.
- `node --test tests/*.test.js` : 85/85 (après synchronisation avec `main`).
  `tests/indexnow_test.py` : OK.
- `scripts/social-links.js` idempotent sur la page.
- Navigateur 1280 px et 390 px : aucun débordement horizontal, aucune erreur
  JavaScript, menu mobile ouvert puis fermé par Échap.
- Mesures (avant → après) : paragraphe visible le plus long 35 → 20 mots ;
  hauteur mobile 13 366 → 8 861 px. Nombre total de mots visibles stable
  (632 → 622 sur ordinateur) car tous les liens de maillage sont gardés.

## Corrections demandées par le Pilote technique (ACCUEIL-VISUEL-02 et 03)

1. Branche synchronisée avec `main` (fusion, 18 commits repris).
2. GA4 et suivi des conversions conservés : script GA4 d'origine et
   `/js/contact-events.js?v=1` (appel, e-mail, WhatsApp), présent une fois.
3. WhatsApp : tous les liens vers `https://wa.me/33755188937` (07 55 18 89 37),
   QR code régénéré et vérifié au décodage. Les appels restent sur
   06 09 10 90 69 (`tel:0609109069`).
4. Performances mobiles (Lighthouse 12.8, mobile, gzip comme en production,
   médiane de 3) : LCP 2,40 s (ancienne 2,78 s), CLS 0,001, TBT 0 ms,
   score 98 (ancienne 96). Héros servi en 800 px sur mobile
   (`refonte-salle-eau-combles-800.webp`). Interaction la plus lente
   (Pixel 7, processeur ralenti ×4) : 104 ms à l'ouverture du menu.
5. Contenus SEO de l'ancienne accueil gardés dans le HTML, dans des sections
   dépliables : projets pris en charge (7 H3), métiers, services
   complémentaires, garanties écrites, zones. Comparaison avec `main` :
   aucun H2, H3 ni lien interne perdu.
6. Tous les contrôles relancés (voir « Contrôles »).

Note : `scripts/inline-css.py --check` signale un CSS inline ancien sur
15 autres pages ; c'est déjà le cas sur `main`, hors de ce lot.

## Retour arrière

`git revert <commit>` puis push sur `main` : l'ancienne accueil revient au
déploiement suivant. Les fichiers ajoutés (`fonts/visuel/`, image IA) sont
sans effet sur les autres pages.
