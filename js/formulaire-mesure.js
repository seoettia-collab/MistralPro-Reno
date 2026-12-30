'use strict';
/* Règles de mesure du formulaire V2 (GA4, chargé en différé par la page).
   - ouvrir la page, faire défiler ou arriver avec une carte présélectionnée ne compte pas ;
   - un abandon demande une action volontaire (choisir ou saisir) et aucune demande reçue ;
   - une conversion demande un reçu du serveur, une seule fois par reçu ;
   - seuls des choix de liste sont transmis, jamais un nom, un numéro ou un texte saisi. */
window.MprMesure = (function () {
  const PERMIS = ['type_demande', 'nb_travaux', 'etape', 'precisions', 'cause', 'lead_type', 'duplicate', 'test_request'];
  const test = /[?&]test=(1|true)(&|$)/.test(location.search);
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') window.gtag = function () { window.dataLayer.push(arguments); };
  let commence = false, recu = false, abandonne = false, etape = '';
  const recus = new Set();
  function envoyer(nom, infos = {}) {
    const propre = {};
    for (const cle of PERMIS) if (infos[cle] !== undefined) propre[cle] = infos[cle];
    propre.parcours = 'formulaire_v2'; if (test) { propre.test_request = 1; if (nom === 'generate_lead') nom = 'generate_lead_test'; }
    if (nom === 'formulaire_abandonne') propre.transport_type = 'beacon';
    try { window.gtag('event', nom, propre); } catch (_) {}
  }
  return {
    test,
    interaction(evenement, nouvelleEtape) {
      if (!evenement || !evenement.isTrusted) return;
      etape = nouvelleEtape;
      if (!commence) { commence = true; envoyer('formulaire_commence', { etape }); }
    },
    clicEnvoyer() { envoyer('envoi_tente'); },
    erreur(cause) { envoyer('envoi_non_confirme', { cause }); },
    demandeRecue(recuId, infos) {
      if (recus.has(recuId)) return false;
      recus.add(recuId); recu = true; envoyer('generate_lead', infos); return true;
    },
    sortie() {
      if (!commence || recu || abandonne) return false;
      abandonne = true; envoyer('formulaire_abandonne', { etape }); return true;
    },
    recommencer() { commence = recu = abandonne = false; etape = ''; },
    etat() { return { commence, recu, abandonne }; }
  };
})();
