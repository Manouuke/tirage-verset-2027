/* Lecture des numéros WhatsApp. « zero » : le 0 initial est-il conservé après l'indicatif ? */
window.NUMEROS = (() => {
  'use strict';
  const PAYS = [
    ['Côte d’Ivoire', '225', [10], true, 'Africa/Abidjan'],
    ['France', '33', [9], false, 'Europe/Paris'],
    ['Allemagne', '49', [10, 11], false, 'Europe/Berlin'],
    ['Belgique', '32', [9], false, 'Europe/Brussels'],
    ['Bénin', '229', [10], true, 'Africa/Porto-Novo'],
    ['Burkina Faso', '226', [8], true, 'Africa/Ouagadougou'],
    ['Cameroun', '237', [9], true, 'Africa/Douala'],
    ['Canada, États-Unis', '1', [10], false, 'America/'],
    ['Congo', '242', [9], true, 'Africa/Brazzaville'],
    ['Congo (RDC)', '243', [9], false, 'Africa/Kinshasa'],
    ['Espagne', '34', [9], true, 'Europe/Madrid'],
    ['Gabon', '241', [8], false, 'Africa/Libreville'],
    ['Ghana', '233', [9], false, 'Africa/Accra'],
    ['Guinée', '224', [9], true, 'Africa/Conakry'],
    ['Italie', '39', [9, 10], true, 'Europe/Rome'],
    ['Luxembourg', '352', [9], true, 'Europe/Luxembourg'],
    ['Mali', '223', [8], true, 'Africa/Bamako'],
    ['Maroc', '212', [9], false, 'Africa/Casablanca'],
    ['Niger', '227', [8], true, 'Africa/Niamey'],
    ['Nigeria', '234', [10], false, 'Africa/Lagos'],
    ['Royaume-Uni', '44', [10], false, 'Europe/London'],
    ['Sénégal', '221', [9], true, 'Africa/Dakar'],
    ['Suisse', '41', [9], false, 'Europe/Zurich'],
    ['Togo', '228', [8], true, 'Africa/Lome'],
  ].map(([nom, indicatif, longueurs, zero, fuseau]) => ({ nom, indicatif, longueurs, zero, fuseau }));

  /* Renvoie « +2250700000000 », ou null si le numéro n'est pas plausible */
  function lire(brut, indicatif) {
    const saisie = brut.trim();
    if (!/^[+\d\s().\-\/]+$/.test(saisie)) return null;
    let chiffres = saisie.replace(/\D/g, '');
    if (saisie.startsWith('+') || chiffres.startsWith('00')) {
      chiffres = chiffres.replace(/^00/, '');
      const pays = PAYS.filter((p) => chiffres.startsWith(p.indicatif)).sort((a, b) => b.indicatif.length - a.indicatif.length)[0];
      if (pays) return national(chiffres.slice(pays.indicatif.length), pays);
      return /^[1-9]\d{7,14}$/.test(chiffres) ? `+${chiffres}` : null;
    }
    const pays = PAYS.find((p) => p.indicatif === indicatif);
    if (!pays) return null;
    const complet = national(chiffres, pays);
    /* Indicatif saisi une seconde fois, sans le + */
    if (!complet && chiffres.startsWith(indicatif)) return national(chiffres.slice(indicatif.length), pays);
    return complet;
  }
  function national(chiffres, pays) {
    const n = pays.zero ? chiffres : chiffres.replace(/^0/, '');
    return pays.longueurs.includes(n.length) && !/^(\d)\1+$/.test(n) ? `+${pays.indicatif}${n}` : null;
  }
  function deviner(defaut) {
    let ici = '';
    try { ici = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* défaut */ }
    return (PAYS.find((p) => ici.startsWith(p.fuseau)) || { indicatif: defaut }).indicatif;
  }
  return { PAYS, lire, deviner };
})();
