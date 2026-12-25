/* Joueur automatique simple, pour les tests et l'équilibrage : node tests/robot.js 40 */
'use strict';
var C = require('../contenu.js'), M = require('../moteur.js');
function sous(l) { var r = []; for (var m = 1; m < 1 << l.length; m++) { var s = []; for (var i = 0; i < l.length; i++) if (m >> i & 1) s.push(l[i]); if (s.length < 6) r.push(s); } return r; }
function mieux(G) { var b = null, bs = -1, or = G.or, s = G.s, j = G.R.jauge, xs = G.bonus.map(function (x) { return x.x; }); G.R.mains--;
  sous(G.R.main.slice(0, 9)).forEach(function (l) { if (M.refuse(G, l)) return; var t = M.calcule(G, l).total; G.or = or; G.s = s; G.R.jauge = j; G.bonus.forEach(function (x, i) { x.x = xs[i]; }); if (t > bs) { bs = t; b = l; } }); G.R.mains++; return [b, bs]; }
function jette(G) { var l = G.R.main.map(function (i) { return G.cartes[i]; }), f = [0, 0, 0, 0], v = {}; l.forEach(function (c) { f[c.f]++; v[c.v] = (v[c.v] || 0) + 1; }); var m = Math.max.apply(null, f), fam = f.indexOf(m), aCouleur = m >= 4 && G.niv[5] >= G.niv[1];
  return l.filter(function (c) { return aCouleur ? c.f !== fam : v[c.v] < 2; }).sort(function (a, b) { return a.v - b.v; }).slice(0, 5).map(function (c) { return c.id; }); }
function coup(G, ose) {
  if (G.phase === 'contrat') return { t: 'contrat', i: ose && G.offre[1] ? 1 : 0 };
  if (G.phase === 'gain') return { t: 'suite' };
  if (G.phase === 'manche') {
    for (var k = 0; k < G.objets.length; k++) { var o = C.o[G.objets[k]], q = o.cib ? G.R.main.slice(0, o.cib[1]) : []; if (o.id === 'invite' && G.bonus.length > 4) continue; if (o.id === 'dissout') q = jette(G).slice(0, 3); if (!o.cib || q.length >= o.cib[0]) return { t: 'objet', k: k, ids: q }; }
    var b = mieux(G); if (G.R.score + b[1] * G.R.mains < G.R.but * 1.1 && G.R.defs) { var d = jette(G); if (d.length) return { t: 'defausser', ids: d }; } return { t: 'jouer', ids: b[0] }; }
  var l = G.B.l, i; for (i = 0; i < l.length; i++) if (!l[i].vendu && G.or >= l[i].prix) { if (l[i].k === 'bonus' && G.bonus.length < 5) return { t: 'acheter', k: i }; }
  for (i = 0; i < l.length; i++) if (!l[i].vendu && G.or >= l[i].prix && (l[i].k === 'niveau' ? [M.prefere(G), 1, 2].indexOf(l[i].id) >= 0 : l[i].k === 'objet' && G.objets.length < M.nObjets(G))) return { t: 'acheter', k: i };
  for (i = 0; i < l.length; i++) if (l[i].k === 'bonus' && !l[i].vendu && C.b[l[i].id].r === 3 && G.or >= l[i].prix) for (var z = 0; z < G.bonus.length; z++) if (C.b[G.bonus[z].id].r === 1) return { t: 'vendre', k: z };
  if (G.bonus.length < 5 && G.or > 9) return { t: 'relancer' };
  return { t: 'suite' };
}
module.exports = { coup: coup, partie: function (o, ose, max, voir) { var G = M.nouvelle(o), n = 0; while (G.phase !== 'over' && n++ < (max || 5000)) { var a = coup(G, ose); if (!M.act(G, a)) throw new Error('coup refusé ' + JSON.stringify(a) + ' ' + G.phase); G = JSON.parse(JSON.stringify(G)); if (voir) voir(G); } G.n = n; return G; } };
if (require.main === module) { var N = +process.argv[2] || 30, tous = C.B.map(function (b) { return b.id; }), debut = M.dispo(M.profil());
  [['début', debut, false], ['tout', tous, false], ['osé', tous, true]].forEach(function (z) { [0, 1, 2].forEach(function (u) { var ch = [], n = 0, mx = 0; for (var i = 0; i < N; i++) { var G = module.exports.partie({ u: u, dispo: z[1], s: i * 7919 + u }, z[2], 3000); ch.push(G.man); n += G.n; mx = Math.max(mx, G.best); } ch.sort(function (a, b) { return a - b; });
    console.log(z[0], C.U[u].nom, 'contrats réussis : médiane', ch[N >> 1], '| 10 %', ch[N / 10 | 0], '| 90 %', ch[N * .9 | 0], '| max', ch[N - 1], '| chap. 6 fini', ch.filter(function (x) { return x >= 24; }).length + '/' + N, '| coups', (n / N).toFixed(0), '| meilleure main', mx.toExponential(1)); }); }); }
