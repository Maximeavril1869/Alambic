/* Alambic — écrans, animation du score, sons, sauvegarde. Une partie est gardée par univers. */
(function () {
  'use strict';
  var C = window.Contenu, M = window.Moteur, $ = function (i) { return document.getElementById(i); }, V = window.APP_VERSION;
  var KG = 'alambic_partie_', KP = 'alambic_profil_v1', KR = 'alambic_reglages_v1';
  var P = lit(KP) || M.profil(), O = Object.assign({ u: 0, son: 1, vite: 0, tri: 'v', paquet: 0, degre: [0, 0, 0] }, lit(KR) || {}), G = null, S = [], occupe = false, passe = false, audio = null;
  function lit(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function ecrit(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }
  function sauve() { ecrit(KG + G.u, G.phase === 'over' ? null : G); }
  function charge(u) { var g = lit(KG + u); return g && g.v === 1 && g.phase !== 'over' ? g : null; }
  function nb(n) { if (n >= 1e12) { var e = Math.floor(Math.log(n) / Math.LN10 + 1e-9); return (n / Math.pow(10, e)).toFixed(2).replace('.', ',') + 'e' + e; } return (n < 1000 && n % 1 ? Math.round(n * 10) / 10 : Math.round(n)).toLocaleString('fr-FR'); }
  function U() { return C.U[G ? G.u : O.u]; }
  function nomB(b, u) { return Array.isArray(b.n) ? b.n[u] : b.n; } function dessin(b, u) { return Array.isArray(b.e) ? b.e[u] : b.e; }
  function texteB(b, x) { return b.t.replace('{x}', nb(x == null ? b.x || 0 : Math.round(x * 100) / 100)); }

  /* ---------- Sons : petites notes synthétiques ---------- */
  function son(f, d, v, type) { if (!O.son) return; try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.type = type || ['triangle', 'square', 'sine'][O.u]; o.frequency.value = f; g.gain.setValueAtTime((v || .08) * (o.type === 'square' ? .4 : 1), t); g.gain.exponentialRampToValueAtTime(.0001, t + (d || .15)); o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + (d || .15)); } catch (e) { /* pas de son */ } }
  function accord(l) { l.forEach(function (f, i) { setTimeout(function () { son(f, .3, .07); }, i * 90); }); }

  /* ---------- Cartes ---------- */
  var SY = [['M12 3L22 21H2Z', 'M12 21L2 3H22Z', 'M12 3L22 21H2ZM6 14H18', 'M12 21L2 3H22ZM6 10H18'], ['M12 2l3 7 7 .5-5.5 4.5 2 7.5-6.5-4-6.5 4 2-7.5L2 9.5 9 9Z', 'M16 3A9.5 9.5 0 1 0 21 17A8 8 0 0 1 16 3Z', 'M12 2a7 7.5 0 0 1 0 15a7 7.5 0 0 1 0-15M12 17v5', 'M12 2L21 12L12 22L3 12Z'], ['M4 21L18 7M15 4l5 5M8 14l3 3M4 21a4 4 0 0 1 4-7', 'M9 2h6v20H9ZM12 7v.1M12 12v.1M12 17v.1', 'M2 9h7l12-6v18l-12-6H2Z', 'M3 8a9 4 0 0 1 18 0a9 4 0 0 1-18 0v8a9 4 0 0 0 18 0V8']];
  var RG = { 11: 'V', 12: 'D', 13: 'R', 14: 'A' }, NR = { 11: 'Valet', 12: 'Dame', 13: 'Roi', 14: 'As' };
  function carte(c, cl, at) { return '<button class="k f' + c.f + (c.e ? ' e-' + c.e : '') + ' ' + (cl || '') + '"' + (at || ' tabindex="-1"') + ' data-id="' + c.id + '" aria-label="' + (NR[c.v] || c.v) + ' ' + U().fam[c.f] + (c.e ? ', ' + C.TR[c.e][0] : '') + '"><b>' + (RG[c.v] || c.v) + '</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + SY[G ? G.u : O.u][c.f] + '"/></svg>' + (c.e ? '<i>' + C.TR[c.e][0] + '</i>' : '') + '</button>'; }
  function trie(l) { return l.slice().sort(function (a, b) { a = G.cartes[a]; b = G.cartes[b]; return O.tri === 'v' ? b.v - a.v || a.f - b.f : a.f - b.f || b.v - a.v; }); }
  function rangee() {
    var h = '', i; for (i = 0; i < Math.max(M.nPlaces(), G.bonus.length); i++) { var b = G.bonus[i], d = b && C.b[b.id]; h += b ? '<button class="med r' + d.r + (G.phase === 'manche' && G.R.ep === 'muet' && !i ? ' muet' : '') + '" data-b="' + i + '" aria-label="' + nomB(d, G.u) + '">' + dessin(d, G.u) + '</button>' : '<span class="med vide"></span>'; }
    var o = ''; for (i = 0; i < M.nObjets(G); i++) o += G.objets[i] ? '<button class="obj" data-o="' + i + '" aria-label="' + C.o[G.objets[i]].n + '">' + C.o[G.objets[i]].e + '</button>' : '<span class="obj vide"></span>';
    return '<div class="rang">' + h + '<span class="sep"></span>' + o + '</div>';
  }
  function haut(t, s) { return '<div class="haut"><div class="t"><b>' + t + '</b><small>' + s + '</small></div><span class="or" aria-label="' + G.or + ' or">🪙 ' + G.or + '</span><button class="rond" data-x="menu" aria-label="Menu">⋯</button></div>'; }
  function lieu() { return 'Chapitre ' + M.chapitre(G) + ' · ' + U().contrat.toLowerCase() + ' ' + (G.man % 4 + 1) + '/4'; }
  function epreuve() { var e = C.EP.filter(function (x) { return x[0] === G.ep.id; })[0]; return e[1] + (e[0] === 'famille' ? ' : ' + U().fam[G.ep.f] : ''); }

  /* ---------- Écrans ---------- */
  function dessine() {
    document.body.className = 'u' + (G ? G.u : O.u); var h;
    if (!G) h = accueil(); else h = { contrat: eContrat, manche: eManche, gain: eGain, boutique: eBoutique, over: eFin }[G.phase]();
    var d = $('vue').querySelector('.defile'), y = d ? d.scrollTop : 0, m = $('vue').getAttribute('data-e'), e = G ? G.phase : 'accueil'; $('vue').innerHTML = h; $('vue').setAttribute('data-e', e); if (m === e && (d = $('vue').querySelector('.defile'))) d.scrollTop = y;
  }
  function accueil() {
    var u = C.U[O.u], g = charge(O.u), dm = P.degre[O.u], dg = Math.min(O.degre[O.u] || 0, dm);
    return '<div class="defile"><div class="titre"><h1>' + u.nom + '</h1><p class="doux">' + u.acc + '</p></div><div class="univ">' + C.U.map(function (x, i) { return '<button data-u="' + i + '" class="' + (i === O.u ? 'on' : '') + '" aria-pressed="' + (i === O.u) + '"><span>' + ['⚗️', '🎡', '🎼'][i] + '</span>' + x.nom + '</button>'; }).join('') + '</div>' +
      '<div class="pan"><h3>' + u.regle + '</h3><p>' + u.aide + '</p></div>' + (g ? '<button class="btn plein" data-x="reprendre">Reprendre<small>Chapitre ' + M.chapitre(g) + ' · ' + nb(g.man) + ' réussis · 🪙 ' + g.or + '</small></button>' : '') +
      '<div class="pan"><h3>Paquet de départ</h3><div class="choix">' + C.P.map(function (p, i) { var ok = M.ouvert(P, p.d); return '<button data-p="' + i + '"' + (ok ? '' : ' disabled') + ' class="' + (i === O.paquet ? 'on' : '') + '">' + (ok ? '' : '🔒 ') + p.n + '<small>' + (ok ? p.t : C.condition(p.d)) + '</small></button>'; }).join('') + '</div></div>' +
      '<div class="pan"><h3>Difficulté</h3><div class="choix">' + C.DG.map(function (t, i) { return '<button data-d="' + i + '"' + (i <= dm ? '' : ' disabled') + ' class="' + (i === dg ? 'on' : '') + '">' + (i <= dm ? '' : '🔒 ') + 'Degré ' + (i + 1) + '<small>' + t + '</small></button>'; }).join('') + '</div><p class="doux" style="margin-top:8px">Les degrés s\'additionnent. Finis le chapitre 6 pour ouvrir le suivant dans cet univers.</p></div>' +
      '<button class="btn' + (g ? '' : ' plein') + '" data-x="nouvelle">Nouvelle partie</button><button class="btn" data-x="collection">Collection</button><button class="btn" data-x="regles">Règles</button><button class="btn" data-x="reglages">Réglages</button><p class="doux titre">Meilleure main : ' + nb(P.best) + ' · Version ' + V + '</p></div>';
  }
  function eContrat() {
    return haut(lieu(), 'Choisis') + rangee() + '<div class="defile">' + G.offre.map(function (o, i) { return '<button class="btn off' + (i || o.type === 2 ? '' : ' plein') + '" data-c="' + i + '"><b>' + U().contrat + ' ' + ['sage', U().ose, ': l\'épreuve'][o.type] + '</b><span class="g">' + nb(o.but) + '</span><small>Récompense : ' + o.or + ' or' + (o.objet ? ' et ' + C.o[o.objet].e + ' ' + C.o[o.objet].n : '') + '</small>' + (o.type === 2 ? '<small class="epr">' + epreuve() + '</small>' : '') + '</button>'; }).join('') +
      (G.man % 4 < 3 ? '<div class="pan"><h3>Épreuve de fin de chapitre</h3><p>' + epreuve() + '</p><p class="doux">Objectif : ' + nb(M.objectif(G, G.man - G.man % 4 + 3)) + '</p></div>' : '') + '</div>';
  }
  function apercu() {
    if (!S.length) return '<div class="nomc"><small>Choisis jusqu\'à 5 cartes</small></div>';
    var co = M.combi(G, S.map(function (i) { return G.cartes[i]; })), b = M.base(G, co.t); return '<div class="nomc">' + C.H[co.t][0] + ' <small>niv. ' + G.niv[co.t] + '</small></div><div class="calc"><span class="p">' + nb(b[0]) + '</span>×<span class="m">' + nb(b[1]) + '</span></div>';
  }
  function eManche(milieu) {
    var R = G.R, refus = S.length ? M.refuse(G, S) : '', j = G.u === 0 ? 'Distillat ' + R.jauge + '/5' : G.u === 2 ? 'Tempo ' + R.jauge : '';
    return haut(lieu(), U().contrat + ' ' + ['sage', U().ose, ': épreuve'][R.type]) + '<div class="but"><div class="l"><b id="sco">' + nb(R.score) + '</b><span class="doux">objectif ' + nb(R.but) + '</span></div><div class="barre"><div id="bar" style="width:' + Math.min(100, 100 * R.score / R.but) + '%"></div></div>' + (R.ep ? '<p class="epr">' + epreuve() + '</p>' : '') + '</div>' + rangee() +
      '<div class="table" id="table">' + (milieu || apercu()) + (refus ? '<p class="epr">' + refus + '</p>' : '') + '</div><div class="tri"><button data-x="tri">Tri : ' + (O.tri === 'v' ? 'valeur' : 'famille') + '</button>' + (j ? '<button data-x="jauge" class="jauge">' + j + '</button>' : '') + '<button data-x="paquet">Pioche ' + R.pioche.length + '</button></div>' +
      '<div class="mainj">' + trie(R.main).map(function (i) { var c = G.cartes[i], nul = (R.ep === 'famille' && c.f === R.epf && c.e !== 'prisme') || (R.ep === 'figures' && C.fig(c)); return carte(c, (S.indexOf(i) >= 0 ? 'sel ' : '') + (nul ? 'off' : ''), ' data-k="' + i + '" aria-pressed="' + (S.indexOf(i) >= 0) + '"'); }).join('') + '</div>' +
      '<div class="act"><button class="btn" data-x="defausser"' + (S.length && R.defs ? '' : ' disabled') + '>Défausser<small>' + R.defs + ' restante' + (R.defs > 1 ? 's' : '') + '</small></button><button class="btn plein" data-x="jouer"' + (S.length && !refus ? '' : ' disabled') + '>Jouer<small>' + R.mains + ' main' + (R.mains > 1 ? 's' : '') + '</small></button></div>';
  }
  function eGain() {
    var g = G.gain; return haut('Contrat rempli', 'Score ' + nb(G.R.score) + ' pour ' + nb(G.R.but)) + rangee() + '<div class="defile">' + (g.victoire ? '<div class="pan titre"><h2>🏆 Chapitre 6 terminé !</h2><p>Partie gagnée' + (G.degre < C.DG.length - 1 ? ', degré suivant ouvert' : '') + '. Maintenant, jusqu\'où iras-tu ?</p></div>' : '') + '<div class="pan gain">' + g.l.map(function (x) { return '<div><span>' + x[0] + '</span><b>' + (x[1] ? (x[1] > 0 ? '+' : '') + x[1] + ' or' : '') + '</b></div>'; }).join('') + '</div>' + (g.roue.length ? '<div class="pan titre"><h3>🎡 Grande roue</h3>' + g.roue.map(function (x) { return '<p><b>' + x + '</b></p>'; }).join('') + '</div>' : '') + '<button class="btn plein" data-x="suite">Aller à la boutique</button></div>';
  }
  function eBoutique() {
    return haut('Boutique', 'Avant le chapitre ' + M.chapitre(G) + ', ' + U().contrat.toLowerCase() + ' ' + (G.man % 4 + 1) + '/4') + rangee() + '<div class="defile"><div class="pan">' + G.B.l.map(function (l, i) {
      var ic, n, t, plein = ''; if (l.k === 'bonus') { var b = C.b[l.id]; ic = '<span class="med r' + b.r + '">' + dessin(b, G.u) + '</span>'; n = nomB(b, G.u); t = texteB(b); if (G.bonus.length >= M.nPlaces()) plein = 'Complet'; }
      else if (l.k === 'niveau') { var h = C.H[l.id]; ic = '<span class="niv">📈</span>'; n = h[0] + ', niveau ' + (G.niv[l.id] + (l.vendu ? 0 : 1)); t = '+' + h[3] + ' points et +' + h[4] + ' Force. Jouée ' + G.joue[l.id] + ' fois'; } else { var o = C.o[l.id]; ic = '<span class="obj" style="display:flex;align-items:center;justify-content:center">' + o.e + '</span>'; n = o.n; t = o.t; if (G.objets.length >= M.nObjets(G)) plein = 'Complet'; }
      return '<div class="art' + (l.vendu ? ' vendu' : '') + '">' + ic + '<div><b>' + n + '</b><br>' + t + '</div><button class="btn" data-a="' + i + '"' + (l.vendu || plein || G.or < l.prix ? ' disabled' : '') + '>' + (l.vendu ? 'Pris' : plein || '🪙 ' + l.prix) + '</button></div>'; }).join('') + '</div><button class="btn" data-x="relancer"' + (G.or < M.prixRelance(G) ? ' disabled' : '') + '>Relancer · ' + (M.prixRelance(G) ? '🪙 ' + M.prixRelance(G) : 'gratuit') + '</button><button class="btn plein" data-x="suite">Continuer</button><p class="doux titre">Touche un bonus ou un objet en haut pour le vendre, le déplacer ou l\'utiliser.</p></div>';
  }
  function eFin() {
    var R = G.R, p = G.joue.indexOf(Math.max.apply(null, G.joue)); return haut('Partie terminée', G.gagne ? 'Après une victoire !' : lieu()) + rangee() + '<div class="defile"><div class="pan titre"><h2>' + nb(R.score) + ' sur ' + nb(R.but) + '</h2><p class="doux">Il manquait ' + nb(R.but - R.score) + '</p></div><div class="pan gain"><div><span>Contrats réussis</span><b>' + G.man + '</b></div><div><span>Meilleure main</span><b>' + nb(G.best) + '</b></div><div><span>Combinaison favorite</span><b>' + C.H[p][0] + '</b></div><div><span>Degré</span><b>' + (G.degre + 1) + '</b></div></div><button class="btn plein" data-x="nouvelle">Rejouer</button><button class="btn" data-x="accueil">Accueil</button></div>';
  }

  /* ---------- Fenêtres ---------- */
  function fen(h) { $('dlgCorps').innerHTML = h + '<button class="btn" data-x="fermer">Fermer</button>'; if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; }
  function ferme() { if ($('dlg').open) $('dlg').close(); }
  function fBonus(i) {
    var b = G.bonus[i], d = C.b[b.id]; fen('<div class="coll"><span class="med r' + d.r + '">' + dessin(d, G.u) + '</span><h2>' + nomB(d, G.u) + '</h2></div><p>' + texteB(d, b.x) + '</p><p class="doux">' + ['', 'Commun', 'Peu commun', 'Rare'][d.r] + '. Les bonus agissent de gauche à droite : place les × après les +.</p><div class="duo"><button class="btn" data-m="' + i + ',-1"' + (i ? '' : ' disabled') + '>← Gauche</button><button class="btn" data-m="' + i + ',1"' + (i < G.bonus.length - 1 ? '' : ' disabled') + '>Droite →</button></div><button class="btn" data-v="' + i + '">Vendre · 🪙 ' + M.vente(G, b) + '</button>');
  }
  function fObjet(i) {
    var o = C.o[G.objets[i]], n = S.length, ok = o.cib ? G.phase === 'manche' && n >= o.cib[0] && n <= o.cib[1] : (!o.man || G.phase === 'manche') && !(o.id === 'invite' && G.bonus.length >= M.nPlaces());
    var pq = ok ? '' : o.cib || o.man ? (G.phase !== 'manche' ? 'À utiliser pendant une manche.' : 'Choisis d\'abord ' + (o.cib[0] === o.cib[1] ? o.cib[0] : o.cib[0] + ' à ' + o.cib[1]) + ' carte' + (o.cib[1] > 1 ? 's' : '') + ' dans ta main.') : 'Aucune place de bonus libre.';
    var tr = C.TR[o.id]; fen('<h2>' + o.e + ' ' + o.n + '</h2><p>' + o.t + '</p>' + (tr ? '<p class="doux">' + tr[0] + ' : ' + tr[1] + '.</p>' : '') + (pq ? '<p class="epr">' + pq + '</p>' : '') + '<button class="btn plein" data-ut="' + i + '"' + (ok ? '' : ' disabled') + '>Utiliser</button><button class="btn" data-j="' + i + '">Vendre · 🪙 1</button>');
  }
  function fCombis() { return '<table><tr><th>Combinaison</th><th>Niv.</th><th>' + U().pts + '</th><th>Force</th><th>Jouée</th></tr>' + C.H.map(function (h, t) { var b = G ? M.base(G, t) : [h[1], h[2]]; return '<tr><td>' + h[0] + '</td><td>' + (G ? G.niv[t] : 1) + '</td><td>' + nb(b[0]) + '</td><td>' + nb(b[1]) + '</td><td>' + (G ? G.joue[t] : 0) + '</td></tr>'; }).reverse().join('') + '</table>'; }
  function fMenu() { fen('<h2>Menu</h2>' + fCombis() + '<button class="btn" data-x="paquet">Mon paquet</button><button class="btn" data-x="regles">Règles</button><button class="btn" data-x="reglages">Réglages</button><button class="btn" data-x="accueil">Accueil (la partie est gardée)</button>'); }
  function fPaquet() { var l = M.cartes(G), pi = G.phase === 'manche' ? G.R.pioche : null; fen('<h2>Mon paquet</h2><p class="doux">' + l.length + ' cartes' + (pi ? '. En clair : encore dans la pioche (' + pi.length + ')' : '') + '</p>' + [0, 1, 2, 3].map(function (f) { var m = l.filter(function (c) { return c.f === f; }).sort(function (a, b) { return b.v - a.v; }); return m.length ? '<h3>' + U().fam[f] + ' · ' + m.length + '</h3><div class="pq">' + m.map(function (c) { return carte(c, pi && pi.indexOf(c.id) < 0 ? 'off' : ''); }).join('') + '</div>' : ''; }).join('')); }
  function fCollection() { var u = O.u, l = C.B.filter(function (b) { return b.u == null || b.u === u; }); fen('<h2>' + C.U[u].bonus + '</h2><p class="doux">' + l.filter(function (b) { return M.ouvert(P, b.d); }).length + ' sur ' + l.length + ' ouverts dans ' + C.U[u].nom + '. Les nouveaux entrent en jeu à la partie suivante.</p>' + l.map(function (b) { var ok = M.ouvert(P, b.d); return '<div class="coll' + (ok ? '' : ' ferme') + '"><span class="med r' + b.r + '">' + dessin(b, u) + '</span><div><b>' + nomB(b, u) + '</b><br>' + texteB(b) + (ok ? '' : '<br><span class="epr">🔒 ' + C.condition(b.d) + ' (' + (P.st[b.d[0]] || 0) + '/' + b.d[1] + ')</span>') + '</div></div>'; }).join('') + '<h2>Objets</h2>' + C.O.map(function (o) { return '<div class="coll"><span class="niv">' + o.e + '</span><div><b>' + o.n + '</b><br>' + o.t + (C.TR[o.id] ? ' (' + C.TR[o.id][1] + ')' : '') + '</div></div>'; }).join('')); }
  function fReglages() { fen('<h2>Réglages</h2><button class="btn" data-r="son">Sons : ' + (O.son ? 'oui' : 'non') + '</button><button class="btn" data-r="vite">Animation du score : ' + (O.vite ? 'rapide' : 'normale') + '</button>'); }
  function fRegles() {
    fen('<h2>Règles</h2><p>Atteins l\'objectif de chaque manche avec des combinaisons de poker. Les objectifs grimpent sans fin : la partie dure tant que tu tiens.</p><h3>Le score</h3><p>Chaque combinaison donne des points et de la Force. Les cartes qui la composent ajoutent leur valeur (V 11, D 12, R 13, As 15). Score = points × Force. Les autres cartes jouées ne comptent pas.</p><h3>Un chapitre</h3><ul><li>Trois manches où tu choisis : contrat <b>sage</b>, ou contrat <b>osé</b>, objectif +60 % mais plus d\'or et un objet.</li><li>Puis une <b>épreuve</b>, avec une contrainte annoncée dès le début du chapitre.</li><li>Finir le chapitre 6 gagne la partie, et tu peux continuer sans limite.</li></ul><h3>L\'or</h3><p>Prime du contrat, 1 par main restante, et 1 par tranche de 6 or gardés (4 au plus). En boutique : bonus (5 places), niveaux de combinaison, objets.</p><h3>Les trois univers</h3><ul>' + C.U.map(function (u) { return '<li><b>' + u.nom + '</b>, ' + u.regle.toLowerCase() + ' : ' + u.aide + '</li>'; }).join('') + '</ul><p>Chaque univers a 24 bonus partagés et 12 bien à lui, et garde sa propre partie en cours.</p>');
  }
  var ta = null; function annonce(t) { $('annonce').textContent = t; $('annonce').hidden = false; clearTimeout(ta); ta = setTimeout(function () { $('annonce').hidden = true; }, 3200); }

  /* ---------- Jouer ---------- */
  function coup(x) {
    var r = M.act(G, x); if (!r) return false; var n = M.note(P, G); ecrit(KP, P); sauve();
    if (n.length) annonce('🔓 ' + n.map(function (b) { return b.c ? 'Paquet ' + b.n : nomB(b, b.u == null ? G.u : b.u); }).slice(0, 3).join(', ') + (n.length > 3 ? '…' : '')); return r;
  }
  function joue() {
    var ids = trie(S), avant = G.R.score, but = G.R.but, r; ids = ids.slice(); S = [];
    r = coup({ t: 'jouer', ids: ids }); if (!r) { dessine(); return; }
    /* le résultat est déjà sauvegardé : l'animation ne fait que le raconter */
    occupe = true; passe = false; var v = $('vue'), t = $('table'), i = 0, dl = Math.max(70, 330 - r.log.length * 11) * (O.vite ? .4 : 1);
    v.querySelectorAll('.act button,.tri button').forEach(function (b) { b.disabled = true; }); v.querySelectorAll('.mainj .k').forEach(function (k) { if (ids.indexOf(+k.dataset.id) >= 0) k.style.visibility = 'hidden'; });
    t.innerHTML = '<div class="nomc">' + C.H[r.type][0] + '</div><div class="cartes">' + r.jouees.map(function (c) { return carte(c); }).join('') + '</div><div class="calc"><span class="p" id="cp"></span>×<span class="m" id="cm"></span></div>';
    function pas() {
      if (!occupe) return; if (passe) i = r.log.length;
      if (i >= r.log.length) { var der = r.log[r.log.length - 1]; $('cp').textContent = nb(der[3]); $('cm').textContent = nb(der[4]); fini(); return; }
      var l = r.log[i], s = l[0]; $('cp').textContent = nb(l[3]); $('cm').textContent = nb(l[4]);
      if (s) { var e = s[0] === 'c' ? v.querySelector('.table [data-id="' + s[1] + '"],.mainj [data-id="' + s[1] + '"]') : s[0] === 'b' ? v.querySelector('[data-b="' + s[1] + '"]') : v.querySelector('.jauge'); v.querySelectorAll('.bulle').forEach(function (b) { b.remove(); }); if (e) { e.classList.remove('bat'); void e.offsetWidth; e.classList.add('bat'); var b = document.createElement('span'); b.className = 'bulle ' + l[1]; b.textContent = (l[1] === 'x' ? '×' + String(Math.round(l[2] * 100) / 100).replace('.', ',') : (l[2] > 0 ? '+' : '') + nb(l[2]) + (l[1] === 'o' ? ' or' : '')); if (s[0] === 'j') e.style.position = 'relative'; e.appendChild(b); } }
      son((l[1] === 'x' ? 330 : 260) * Math.pow(2, Math.min(i, 26) / 12), .16); i++; setTimeout(pas, dl);
    }
    function fini() {
      v.querySelectorAll('.bulle').forEach(function (b) { b.remove(); }); var c = t.querySelector('.calc'); c.outerHTML = '<div class="total">' + nb(r.total) + '</div>'; var sc = Math.min(1e300, avant + r.total); $('sco').textContent = nb(sc); $('bar').style.width = Math.min(100, 100 * sc / but) + '%';
      if (sc >= but) accord([523, 659, 784, 1047]); else if (G.phase === 'over') accord([330, 262, 196]); else son(523, .3);
      setTimeout(function () { occupe = false; dessine(); }, passe ? 350 : O.vite ? 600 : 1050);
    }
    pas();
  }
  function lance() { var d = Math.min(O.degre[O.u] || 0, P.degre[O.u]), p = M.ouvert(P, C.P[O.paquet].d) ? O.paquet : 0; G = M.nouvelle({ u: O.u, paquet: p, degre: d, dispo: M.dispo(P) }); P.parties++; ecrit(KP, P); S = []; sauve(); dessine(); }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('button') : null; if (occupe) { passe = true; return; } if (!b || b.disabled) return; var d = b.dataset, x = d.x, i;
    if (x === 'fermer') return ferme(); if (x === 'menu') return fMenu(); if (x === 'paquet') return fPaquet(); if (x === 'regles') return fRegles(); if (x === 'reglages') return fReglages(); if (x === 'collection') return fCollection();
    if (x === 'jauge') return fen('<h2>' + U().regle + '</h2><p>' + U().aide + '</p>');
    if (d.r) { O[d.r] = O[d.r] ? 0 : 1; ecrit(KR, O); son(520, .15); return fReglages(); }
    if (d.u) { O.u = +d.u; ecrit(KR, O); return dessine(); } if (d.p) { O.paquet = +d.p; ecrit(KR, O); return dessine(); } if (d.d) { O.degre[O.u] = +d.d; ecrit(KR, O); return dessine(); }
    if (x === 'reprendre') { G = charge(O.u); S = []; return dessine(); }
    if (x === 'nouvelle') { if (!G && charge(O.u)) return fen('<h2>Abandonner la partie en cours ?</h2><p>Celle de ' + C.U[O.u].nom + ' sera effacée. Les autres univers ne bougent pas.</p><button class="btn plein" data-x="oui">Nouvelle partie</button>'); return lance(); }
    if (x === 'oui') { ferme(); return lance(); } if (x === 'accueil') { ferme(); G = null; S = []; return dessine(); }
    if (!G) return;
    if (d.k) { i = S.indexOf(+d.k); if (i >= 0) S.splice(i, 1); else if (S.length < 5) S.push(+d.k); else return; son(i >= 0 ? 300 : 420, .06, .05); return dessine(); }
    if (d.b) return fBonus(+d.b); if (d.o) return fObjet(+d.o);
    if (d.m) { i = d.m.split(','); if (coup({ t: 'bouge', k: +i[0], d: +i[1] })) { dessine(); fBonus(+i[0] + +i[1]); } return; }
    if (d.v) { if (coup({ t: 'vendre', k: +d.v })) son(700, .2); ferme(); return dessine(); } if (d.j) { coup({ t: 'jette', k: +d.j }); ferme(); return dessine(); }
    if (d.ut) { if (coup({ t: 'objet', k: +d.ut, ids: S.slice() })) { S = []; accord([440, 660]); ferme(); dessine(); } else annonce('Impossible pour l\'instant'); return; }
    if (d.c) { if (coup({ t: 'contrat', i: +d.c })) { S = []; son(392, .25); } return dessine(); } if (d.a) { if (coup({ t: 'acheter', k: +d.a })) son(620, .2); return dessine(); }
    if (x === 'tri') { O.tri = O.tri === 'v' ? 'f' : 'v'; ecrit(KR, O); return dessine(); } if (x === 'jouer') return joue(); if (x === 'defausser') { if (coup({ t: 'defausser', ids: S })) { S = []; son(220, .15); } return dessine(); }
    if (x === 'suite' || x === 'relancer') { coup({ t: x }); return dessine(); }
  });
  window.Alambic = { etat: function () { return G; }, anime: function () { return occupe; } };
  dessine();
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) { try { navigator.serviceWorker.register('sw.js'); } catch (e) { /* hors ligne non disponible */ } }
})();
