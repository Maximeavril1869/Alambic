/* Alambic — moteur pur, testable sous Node. L'état G est un objet JSON complet (hasard compris) : le sauvegarder suffit pour reprendre exactement au même point. */
(function (g) {
  'use strict';
  var C = g.Contenu || require('./contenu.js');
  /* ---------- Hasard rejouable ---------- */
  function al(G) { var t = (G.s = (G.s + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function de(G, n) { return Math.floor(al(G) * n); }
  function mele(G, l) { for (var i = l.length - 1; i > 0; i--) { var j = de(G, i + 1), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  function mod(G, k) { return G.bonus.reduce(function (s, b) { return s + ((C.b[b.id].mod || {})[k] || 0); }, (C.P[G.paquet].mod || {})[k] || 0); }
  function a(G, id) { return G.bonus.some(function (b) { return b.id === id; }); }
  function cartes(G) { return Object.keys(G.cartes).map(function (k) { return G.cartes[k]; }); }
  function ajoute(G, v, f, e) { var id = ++G.no; G.cartes[id] = { id: id, v: v, f: f, e: e || '' }; return id; }
  function detruit(G, id) { delete G.cartes[id]; ['main', 'pioche', 'def', 'jouees'].forEach(function (z) { if (G.R && G.R[z]) G.R[z] = G.R[z].filter(function (x) { return x !== id; }); }); }
  function monte(G, h, n) { G.niv[h] += n; for (var i = 0; i < n; i++) crochet(G, 'niveau'); }
  function crochet(G, k, x) { G.bonus.forEach(function (b) { var f = C.b[b.id][k]; if (f) f(b, x); }); }
  var M = { de: de, monte: monte, detruit: detruit, cartes: cartes };
  function mot(G, t) { G.info.push(t); }

  /* ---------- Combinaisons ---------- */
  function combi(G, l) {
    var mar = a(G, 'mariage'), par = {}, i; function rv(c) { return mar && c.v === 12 ? 13 : c.v; }
    l.forEach(function (c) { (par[rv(c)] = par[rv(c)] || []).push(c); });
    var gr = Object.keys(par).map(function (k) { return par[k]; }).sort(function (x, y) { return y.length - x.length || y[0].v - x[0].v; });
    var coul = l.length === 5 && [0, 1, 2, 3].some(function (f) { return l.every(function (c) { return c.f === f || c.e === 'prisme'; }); }), suite = false;
    if (l.length === 5) { var v = l.map(function (c) { return c.v; }).sort(function (x, y) { return x - y; }); suite = v.every(function (x, k) { return !k || x === v[k - 1] + 1; }) || v.join() === '2,3,4,5,14'; }
    var n = gr.map(function (x) { return x.length; });
    if (n[0] >= 5) return { t: 9, sc: l }; if (coul && suite) return { t: 8, sc: l }; if (n[0] === 4) return { t: 7, sc: gr[0] }; if (n[0] === 3 && n[1] === 2) return { t: 6, sc: l };
    if (coul) return { t: 5, sc: l }; if (suite) return { t: 4, sc: l }; if (n[0] === 3) return { t: 3, sc: gr[0] }; if (n[0] === 2 && n[1] === 2) return { t: 2, sc: gr[0].concat(gr[1]) }; if (n[0] === 2) return { t: 1, sc: gr[0] };
    return { t: 0, sc: [gr[0][0]] };
  }
  function base(G, t) { var h = C.H[t], n = G.niv[t] - 1; return [h[1] + h[3] * n, h[2] + h[4] * n]; }
  function valeur(c) { return c.v === 14 ? 15 : c.v; }
  function refuse(G, ids) {      // raison pour laquelle ces cartes ne peuvent pas être jouées
    var R = G.R; if (!ids.length || ids.length > 5) return 'Choisis de 1 à 5 cartes';
    if (R.ep === 'cinq' && ids.length < 5 && R.main.length >= 5) return 'Épreuve : il faut jouer 5 cartes';
    return '';
  }

  /* ---------- Calcul d'une main. L'ordre des bonus compte : ils agissent de gauche à droite. ---------- */
  function calcule(G, ids) {
    var R = G.R, l = ids.map(function (i) { return G.cartes[i]; }), co = combi(G, l), bs = base(G, co.t), src = null, log = [], actifs = G.bonus.filter(function (b, i) { return !(R.ep === 'muet' && i === 0); });
    var E = { G: G, R: R, n: l.length, jeu: l, type: co.t, p: bs[0], m: bs[1], jauge: 0, rang: 0, log: log,
      familles: function () { var pr = 0, s = {}; l.forEach(function (c) { if (c.e === 'prisme') pr++; else s[c.f] = 1; }); return Math.min(4, Object.keys(s).length + pr); },
      pts: function (n) { if (n) { E.p += n; log.push([src, 'p', n, E.p, E.m]); } }, force: function (n) { if (n) { E.m += n; log.push([src, 'm', n, E.p, E.m]); } },
      fois: function (n) { if (n !== 1) { E.m *= n; log.push([src, 'x', n, E.p, E.m]); } }, or: function (n) { G.or += n; log.push([src, 'o', n, E.p, E.m]); },
      hasard: function (n) { return de(G, n); }, chance: function (n) { var ok = al(G) < (1 + mod(G, 'veine')) / n; if (ok) crochet(G, 'chance'); return ok; } };
    if (R.ep === 'poids') E.m = Math.max(1, E.m / 2);
    log.push([null, 'b', co.t, E.p, E.m]);
    var sc = l.filter(function (c) { return co.sc.indexOf(c) >= 0 && !(R.ep === 'famille' && c.f === R.epf && c.e !== 'prisme') && !(R.ep === 'figures' && C.fig(c)); });
    E.sc = sc;
    if (G.u === 2) { var pr = R.faites.length ? R.faites[R.faites.length - 1] : -1; if (co.t > pr) R.jauge += pr < 0 && !R.jauge ? 0 : 1; else R.jauge = mod(G, 'pedale') ? Math.max(0, R.jauge - 1) : 0; if (mod(G, 'gamme') && (co.t === 4 || co.t === 8)) R.jauge += 2; }
    E.jauge = R.jauge; src = ['j'];
    if (G.u === 0) E.force(3 * R.jauge); if (G.u === 2) E.force(5 * R.jauge);
    function appelle(k, c) { actifs.forEach(function (b) { var f = C.b[b.id][k]; if (f) { src = ['b', G.bonus.indexOf(b)]; f(E, b, c); } }); }
    sc.forEach(function (c) {
      var n = 1 + (c.e === 'echo' ? 1 : 0); actifs.forEach(function (b) { var f = C.b[b.id].rep; if (f) n += f(E, b, c); });
      E.rang++;
      while (n-- > 0) { src = ['c', c.id]; E.pts(valeur(c) + (c.e === 'poli' ? 30 : 0)); if (c.e === 'vive') E.force(5); if (c.e === 'doree') E.or(2); appelle('carte', c); }
    });
    l.forEach(function (c) { if (co.sc.indexOf(c) < 0) appelle('hors', c); });
    R.main.forEach(function (i) { if (ids.indexOf(i) >= 0) return; var c = G.cartes[i]; if (c.e === 'veille') { src = ['c', i]; E.force(5); } appelle('garde', c); });
    appelle('main');
    var tot = E.p * E.m; if (R.ep === 'froid' && !R.faites.length) tot /= 2; if ((R.ep === 'exigeant' && co.t < 2) || (R.ep === 'unique' && R.faites.indexOf(co.t) >= 0)) tot = 0;
    E.total = Math.min(1e300, Math.round(tot)); return E;
  }

  /* ---------- Partie ---------- */
  function nouvelle(o) {      // o : u, paquet, degre, dispo (bonus débloqués), s (graine)
    var p = C.P[o.paquet || 0], G = { v: 1, u: o.u, paquet: o.paquet || 0, degre: o.degre || 0, s: (o.s != null ? o.s : Math.floor(Math.random() * 2e9)) | 0, dispo: o.dispo, or: 5 + (p.or || 0), man: 0, cartes: {}, no: 0, niv: C.H.map(function () { return 1; }), joue: C.H.map(function () { return 0; }), bonus: [], objets: [], best: 0, phase: 'contrat', R: null, B: null, info: [], gagne: 0, gratuit: 0, ep: null };
    G.graine = G.s; p.c().forEach(function (x) { ajoute(G, x[0], x[1]); }); contrats(G); return G;
  }
  function chapitre(G) { return Math.floor(G.man / 4) + 1; }
  function nPlaces() { return 5; }
  function nObjets(G) { return 2 + mod(G, 'objets'); }
  var OBJ = [250, 720, 2000, 5400, 13500, 32000];
  function objectif(G, man) {
    var c = Math.floor(man / 4), i = man % 4, o = OBJ[Math.min(c, 5)], k; for (k = 6; k <= c; k++) o *= 2.3 + .35 * (k - 5);
    o *= [1, 1.25, 1.5, 2.1][i] * (C.P[G.paquet].dur || 1) * (G.degre >= 1 ? 1.2 : 1) * (G.degre >= 5 ? 1.3 : 1);
    var e = Math.pow(10, Math.max(1, Math.floor(Math.log(o) / Math.LN10) - 1)); return Math.min(1e299, Math.round(o / e) * e);
  }
  function contrats(G) {
    var i = G.man % 4, o = objectif(G, G.man);
    if (i === 0) { var l = C.EP.filter(function (e) { return !(e[0] === 'famille' && C.P[G.paquet].id === 'deux') && !(e[0] === 'presse' && G.man < 4) && (!G.ep || G.ep.id !== e[0]); }), e = l[de(G, l.length)]; G.ep = { id: e[0], f: de(G, 4) }; }
    G.offre = i === 3 ? [{ type: 2, but: o, or: 10 }] : [{ type: 0, but: o, or: 4 + (G.degre >= 2 ? -2 : 0) }, { type: 1, but: Math.round(o * 1.6), or: 7, objet: C.O[de(G, C.O.length)].id }];
    G.phase = 'contrat'; G.R = null;
  }
  function pioche(G) { var R = G.R; while (R.main.length < R.taille && R.pioche.length) R.main.push(R.pioche.pop()); }
  function commence(G, o) {
    var ep = o.type === 2 ? G.ep.id : '', R;
    R = G.R = { type: o.type, but: o.but, prime: o.or, lot: o.objet || null, ep: ep, epf: G.ep.f, score: 0, mains: Math.max(1, 4 + mod(G, 'mains') - (ep === 'presse' ? 1 : 0)), defs: ep === 'sansdef' ? 0 : Math.max(0, 3 + mod(G, 'def') - (G.degre >= 4 ? 1 : 0)), taille: Math.max(4, 8 + mod(G, 'taille') - (ep === 'etroit' ? 2 : 0)), main: [], pioche: mele(G, Object.keys(G.cartes).map(Number)), def: [], jouees: [], faites: [], nb: 0, jauge: G.u === 1 ? 0 : mod(G, 'jauge'), reste: 0 };
    G.bonus.forEach(function (b) { if (b.id === 'm_silence') b.x = 0; }); G.phase = 'manche'; pioche(G);
  }
  function gagneManche(G) {
    var R = G.R, l = [['Prime du contrat', R.prime]], n; if (R.mains) l.push(['Mains restantes', R.mains]); n = Math.min(4, Math.floor(Math.max(0, G.or) / 6)); if (n) l.push(['Épargne (1 par tranche de 6 or, 4 au plus)', n]);
    l.forEach(function (x) { G.or += x[1]; }); var av = G.or; G.bonus.forEach(function (b) { var f = C.b[b.id].fin; if (f) f(G, b, M); }); if (G.or !== av) l.push([C.U[G.u].bonus, G.or - av]);
    if (R.lot && G.objets.length < nObjets(G)) { G.objets.push(R.lot); l.push([C.U[G.u].objet + ' : ' + C.o[R.lot].n, 0]); }
    G.gain = { l: l, roue: [] };
    if (G.u === 1) for (n = 0; n <= mod(G, 'tours'); n++) {
      var x = de(G, 100), k = 1 + mod(G, 'lots'); G.gain.roue.push(x < 28 ? ((G.or += 2 * k), '+' + 2 * k + ' or') : x < 48 ? ((G.or += 4 * k), '+' + 4 * k + ' or') : x < 65 ? (G.objets.length < nObjets(G) ? (G.objets.push(C.O[de(G, C.O.length)].id), C.o[G.objets[G.objets.length - 1]].n + ' gagné') : ((G.or += 3 * k), '+' + 3 * k + ' or')) : x < 80 ? (G.gratuit++, 'Une relance gratuite') : x < 85 ? ((G.or += 12 * k), 'Gros lot : +' + 12 * k + ' or') : 'Rien du tout'); }
    G.man++; if (G.man === 24) { G.gagne = 1; G.gain.victoire = 1; } G.phase = 'gain';
  }
  /* ---------- Boutique ---------- */
  function prixBonus(G, id) { return [0, 4, 6, 9][C.b[id].r] + (G.degre >= 3 ? 1 : 0); }
  function tireBonus(G, pris) {
    var l = G.dispo.filter(function (id) { var b = C.b[id]; return b && (b.u == null || b.u === G.u) && !a(G, id) && pris.indexOf(id) < 0; }), t = 0, x; if (!l.length) return null;
    var pd = l.map(function (id) { return [0, 10, 6, 2.2][C.b[id].r]; }); t = pd.reduce(function (s, y) { return s + y; }, 0); x = al(G) * t; for (var i = 0; i < l.length; i++) if ((x -= pd[i]) < 0) return l[i]; return l[l.length - 1];
  }
  function etal(G) {
    var s = G.degre >= 3 ? 1 : 0, r = [], pris = [], i, id; for (i = 0; i < 3; i++) if ((id = tireBonus(G, pris))) { pris.push(id); r.push({ k: 'bonus', id: id, prix: prixBonus(G, id) }); }
    var h = []; while (h.length < 2) { i = al(G) < .35 ? prefere(G) : de(G, G.man > 11 ? 10 : 9); if (h.indexOf(i) < 0) h.push(i); else if (al(G) < .3) h.push((i + 1) % 9); }
    h.forEach(function (x) { r.push({ k: 'niveau', id: x, prix: 4 + s + Math.floor((G.niv[x] - 1) / 2) }); });
    var ob = mele(G, C.O.map(function (x) { return x.id; })); r.push({ k: 'objet', id: ob[0], prix: 3 + s }, { k: 'objet', id: ob[1], prix: 3 + s }); G.B.l = r;
  }
  function prefere(G) { return G.joue.indexOf(Math.max.apply(null, G.joue)); }
  function prixRelance(G) { return G.gratuit > 0 ? 0 : 3 + G.B.rel + (G.degre >= 3 ? 1 : 0); }
  function vente(G, b) { return Math.max(1, Math.floor(prixBonus(G, b.id) / 2)); }
  function nouveauBonus(G, id) { G.bonus.push({ id: id, x: C.b[id].x || 0 }); }

  function utilise(G, k, ids) {
    var id = G.objets[k], o = C.o[id], R = G.phase === 'manche' ? G.R : null, l; if (!o) return false; ids = ids || [];
    if (o.cib) { if (!R || ids.length < o.cib[0] || ids.length > o.cib[1] || ids.some(function (i) { return R.main.indexOf(i) < 0; })) return false; l = ids.map(function (i) { return G.cartes[i]; }); }
    if (o.man && !R) return false;
    if (o.tr) l.forEach(function (c) { c.e = id; });
    else if (id === 'dissout') { if (cartes(G).length - ids.length < 12) return false; ids.forEach(function (i) { detruit(G, i); }); pioche(G); }
    else if (id === 'copie') R.main.push(ajoute(G, l[0].v, l[0].f, l[0].e));
    else if (id === 'aligne') l.forEach(function (c) { c.f = l[0].f; });
    else if (id === 'monte') l.forEach(function (c) { c.v = c.v === 14 ? 2 : c.v + 1; });
    else if (id === 'magot') G.or += Math.min(12, Math.max(0, G.or)); else if (id === 'lecon') monte(G, prefere(G), 1); else if (id === 'souffle') R.defs += 2;
    else if (id === 'invite') { var n = G.bonus.length < nPlaces() ? tireBonus(G, []) : null; if (!n) return false; nouveauBonus(G, n); }
    G.objets.splice(k, 1); crochet(G, 'objet'); G.ev.objets = 1; return true;
  }

  /* Un coup. Renvoie false (sans rien changer) s'il est interdit, sinon true, ou le détail du calcul pour une main jouée. G.ev = ce qui compte pour les déblocages. */
  function act(G, x) {
    var R = G.R, i, E, l; if (!x || G.phase === 'over') return false; G.ev = {}; G.info = [];
    if (x.t === 'objet') return utilise(G, x.k, x.ids);
    if (x.t === 'jette') { if (!G.objets[x.k]) return false; G.objets.splice(x.k, 1); G.or++; return true; }
    if (x.t === 'vendre') { if (!G.bonus[x.k]) return false; G.or += vente(G, G.bonus[x.k]); G.bonus.splice(x.k, 1); while (G.objets.length > nObjets(G)) G.objets.pop(); return true; }
    if (x.t === 'bouge') { i = x.k + x.d; if (!G.bonus[x.k] || !G.bonus[i]) return false; l = G.bonus[i]; G.bonus[i] = G.bonus[x.k]; G.bonus[x.k] = l; return true; }
    if (G.phase === 'contrat' && x.t === 'contrat') { if (!G.offre[x.i]) return false; commence(G, G.offre[x.i]); return true; }
    if (G.phase === 'manche' && (x.t === 'jouer' || x.t === 'defausser')) {
      l = x.ids || []; if (!l.length || l.length > 5 || l.some(function (c, k) { return R.main.indexOf(c) < 0 || l.indexOf(c) !== k; })) return false;
      if (x.t === 'defausser') {
        if (R.defs < 1) return false; R.defs--; E = l.map(function (c) { return G.cartes[c]; }); R.main = R.main.filter(function (c) { return l.indexOf(c) < 0; }); R.def = R.def.concat(l);
        if (G.u === 0) { R.reste += l.length; while (R.reste >= 4) { R.reste -= 4; R.jauge = Math.min(5, R.jauge + 1); } }
        G.bonus.forEach(function (b) { var f = C.b[b.id].def; if (f) f(G, b, E, M); }); pioche(G); if (!R.main.length) { G.phase = 'over'; } return true;
      }
      if (refuse(G, l)) return false;
      R.mains--; E = calcule(G, l); if (R.ep === 'peage') G.or = Math.max(0, G.or - 2);
      R.score = Math.min(1e300, R.score + E.total); G.best = Math.max(G.best, E.total); G.joue[E.type]++; G.ev.h = E.type; G.ev.jauge = R.jauge;
      if (G.u === 0) R.jauge = mod(G, 'demi') ? Math.floor(R.jauge / 2) : 0;
      R.main = R.main.filter(function (c) { return l.indexOf(c) < 0; }); R.jouees = R.jouees.concat(l); R.faites.push(E.type); R.nb = l.length;
      E.jouees = l.map(function (c) { var y = G.cartes[c]; return { id: y.id, v: y.v, f: y.f, e: y.e }; });
      G.bonus.forEach(function (b) { var f = C.b[b.id].joue; if (f) f(G, b, E, M); });
      if (R.score >= R.but) { G.ev.man = 1; gagneManche(G); } else { pioche(G); if (!R.mains || !R.main.length) G.phase = 'over'; }
      return { type: E.type, log: E.log, total: E.total, jouees: E.jouees };
    }
    if (G.phase === 'gain' && x.t === 'suite') { G.phase = 'boutique'; G.B = { rel: 0, l: [] }; etal(G); return true; }
    if (G.phase === 'boutique') {
      if (x.t === 'suite') { G.B = null; contrats(G); return true; }
      if (x.t === 'relancer') { i = prixRelance(G); if (G.or < i) return false; if (G.gratuit > 0) G.gratuit--; else G.B.rel++; G.or -= i; crochet(G, 'relance'); crochet(G, 'achat', i); etal(G); return true; }
      if (x.t === 'acheter') {
        l = G.B.l[x.k]; if (!l || l.vendu || G.or < l.prix || (l.k === 'bonus' && G.bonus.length >= nPlaces()) || (l.k === 'objet' && G.objets.length >= nObjets(G))) return false;
        G.or -= l.prix; l.vendu = 1; crochet(G, 'achat', l.prix); if (l.k === 'bonus') nouveauBonus(G, l.id); else if (l.k === 'niveau') monte(G, l.id, 1); else G.objets.push(l.id); return true;
      }
    }
    return false;
  }

  /* ---------- Profil : compteurs et déblocages, conservés d'une partie à l'autre ---------- */
  function profil() { return { st: {}, degre: [0, 0, 0], best: 0, parties: 0 }; }
  function ouvert(P, d) { return !d || (P.st[d[0]] || 0) >= d[1]; }
  function note(P, G) {      // met les compteurs à jour, renvoie ce qui vient de s'ouvrir
    var av = C.B.concat(C.P).filter(function (x) { return !ouvert(P, x.d); }), s = P.st, e = G.ev || {}; function mx(k, v) { s[k] = Math.max(s[k] || 0, v); } function p(k, n) { s[k] = (s[k] || 0) + n; }
    if (e.h != null) p('h' + e.h, 1); if (e.man) { p('man', 1); if (G.u === 1) p('roue', G.gain.roue.length); } if (e.objets) p('objets', 1); if (G.u === 2 && e.jauge) mx('tempo', e.jauge); mx('or', G.or); mx('chap', chapitre(G)); P.best = Math.max(P.best, G.best);
    if (G.gagne && P.degre[G.u] === G.degre && G.degre < C.DG.length - 1) P.degre[G.u]++; G.ev = {};
    return av.filter(function (x) { return ouvert(P, x.d); });
  }
  function dispo(P) { return C.B.filter(function (b) { return ouvert(P, b.d); }).map(function (b) { return b.id; }); }

  g.Moteur = { nouvelle: nouvelle, act: act, calcule: calcule, combi: combi, base: base, refuse: refuse, chapitre: chapitre, objectif: objectif, prixRelance: prixRelance, vente: vente, nPlaces: nPlaces, nObjets: nObjets, profil: profil, note: note, dispo: dispo, ouvert: ouvert, cartes: cartes, mod: mod, prefere: prefere };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.Moteur;
})(typeof window !== 'undefined' ? window : globalThis);
