/* Alambic — contenu : univers, combinaisons, bonus, objets, épreuves, paquets, degrés. Les règles qui les appliquent sont dans moteur.js.
   Un bonus : u = univers (absent = commun), r = rareté 1 à 3, n = nom (un par univers s'il est commun), e = dessin, t = texte, d = condition de déblocage [compteur, seuil].
   Crochets : main, carte, hors, garde, rep, joue, def, fin, niveau, objet, relance, achat ; mod = réglages de manche. E = main en cours de calcul (E.pts, E.force, E.fois, E.or). b.x = mémoire du bonus. */
(function (g) {
  'use strict';
  var U = [
    { id: 'alambic', nom: 'Alambic', acc: 'Distille, dose, fais tout sauter.', fam: ['Feu', 'Eau', 'Air', 'Terre'], pts: 'Essence', objet: 'Fiole', bonus: 'Compagnons', contrat: 'Commande', ose: 'osée', regle: 'Distillat', aide: 'Chaque lot de 4 cartes défaussées donne 1 distillat (5 au plus). Ta prochaine main les boit tous : +3 Force chacun.' },
    { id: 'foraine', nom: 'Foraine', acc: 'Approche, approche ! La maison ne perd presque jamais.', fam: ['Étoile', 'Lune', 'Ballon', 'Losange'], pts: 'Jetons', objet: 'Lot', bonus: 'Forains', contrat: 'Stand', ose: 'osé', regle: 'Grande roue', aide: 'Après chaque manche gagnée, la roue tourne : de l\'or, un objet, une relance gratuite… ou rien.' },
    { id: 'crescendo', nom: 'Crescendo', acc: 'Commence tout doux. Finis très fort.', fam: ['Cordes', 'Bois', 'Cuivres', 'Peaux'], pts: 'Volume', objet: 'Partition', bonus: 'Musiciens', contrat: 'Morceau', ose: 'osé', regle: 'Tempo', aide: 'Jouer une combinaison plus forte que la précédente fait monter le tempo de 1 : +5 Force par tempo. Sinon, il retombe à zéro.' }];
  /* nom, points, Force, gain de points et de Force par niveau */
  var H = [['Carte seule', 10, 1, 12, 1], ['Paire', 16, 2, 14, 1], ['Double paire', 26, 2, 20, 1], ['Brelan', 36, 3, 22, 2], ['Suite', 42, 4, 30, 2], ['Couleur', 46, 4, 26, 2], ['Full', 54, 5, 28, 2], ['Carré', 75, 7, 34, 3], ['Quinte couleur', 115, 9, 45, 4], ['Quintuple', 135, 12, 50, 4]];
  var TR = { poli: ['Polie', '+30 points quand elle compte'], vive: ['Vive', '+5 Force quand elle compte'], prisme: ['Prisme', 'appartient aux quatre familles'], echo: ['Écho', 'compte une fois de plus'], doree: ['Dorée', '+2 or quand elle compte'], veille: ['Veilleuse', '+5 Force si elle reste en main'] };

  function fig(c) { return c.v > 10 && c.v < 14; }
  function add(n) { return function (b) { b.x += n; }; }
  var B = [
    /* ---------- Communs aux trois univers ---------- */
    { id: 'arcenciel', r: 1, n: ['Paon des vapeurs', 'Marchand de ballons', 'Chef de chœur'], e: ['🦚', '🎈', '🎙️'], t: '+4 Force par famille différente jouée', main: function (E) { E.force(4 * E.familles()); } },
    { id: 'trio', r: 1, n: ['Trépied', 'Triplés acrobates', 'Trio à cordes'], e: ['⚗️', '🤸', '🎻'], t: '+60 points si tu joues exactement 3 cartes', main: function (E) { if (E.n === 3) E.pts(60); } },
    { id: 'dernier', r: 1, n: ['Dernière goutte', 'Dernier tour', 'Point d\'orgue'], e: ['💧', '🎠', '⏸️'], t: '+16 Force à la dernière main de la manche', main: function (E) { if (E.R.mains === 0) E.force(16); } },
    { id: 'peuple', r: 2, n: ['Bouillon du peuple', 'Foule', 'Fanfare du village'], e: ['🍲', '👥', '🎺'], t: '×2 si tu joues au moins 4 cartes, sans aucune figure', main: function (E) { if (E.n > 3 && !E.jeu.some(fig)) E.fois(2); } },
    { id: 'sept', r: 1, n: ['Sept métaux', 'Machine à sous', 'Septième'], e: ['7️⃣', '🎰', '🎼'], t: 'Chaque 7 qui compte : +21 points et +4 Force', carte: function (E, b, c) { if (c.v === 7) { E.pts(21); E.force(4); } } },
    { id: 'balance', r: 1, n: ['Balance de précision', 'Funambule', 'Métronome'], e: ['⚖️', '🎪', '⏲️'], t: 'Somme des valeurs jouées paire : +8 Force. Impaire : +70 points', main: function (E) { if (E.jeu.reduce(function (s, c) { return s + c.v; }, 0) % 2) E.pts(70); else E.force(8); } },
    { id: 'bourse', r: 2, n: ['Pierre philosophale', 'Caissière', 'Mécène'], e: ['🪨', '💰', '🎩'], t: '+1 Force par pièce d\'or en poche (25 au plus)', main: function (E) { E.force(Math.min(25, Math.max(0, E.G.or))); } },
    { id: 'risque', r: 2, n: ['Apprenti casse-cou', 'Homme-canon', 'Soliste orgueilleux'], e: ['🧪', '💥', '🎤'], x: 4, t: '+{x} Force. Gagne +3 à chaque contrat osé ou épreuve réussis', main: function (E, b) { E.force(b.x); }, fin: function (G, b) { if (G.R.type > 0) b.x += 3; } },
    { id: 'refrain', r: 2, n: ['Perroquet', 'Orgue de barbarie', 'Refrain'], e: ['🦜', '📯', '🔁'], t: '×1,6 si tu rejoues la même combinaison que ta main précédente dans la manche', main: function (E) { if (E.R.faites.length && E.R.faites[E.R.faites.length - 1] === E.type) E.fois(1.6); } },
    { id: 'inedit', r: 2, n: ['Caméléon', 'Transformiste', 'Improvisateur'], e: ['🦎', '🎭', '🎷'], t: '×1,5 si la combinaison n\'a pas encore été jouée dans la manche', main: function (E) { if (E.R.faites.indexOf(E.type) < 0) E.fois(1.5); } },
    { id: 'reserve', r: 1, n: ['Cave profonde', 'Roulotte pleine', 'Bibliothèque musicale'], e: ['🛢️', '🚚', '📚'], t: '+2 points par carte encore dans la pioche', main: function (E) { E.pts(2 * E.R.pioche.length); } },
    { id: 'rebut', r: 1, n: ['Chaudron des restes', 'Chiffonnier', 'Brouillons'], e: ['🥘', '🧺', '📄'], t: '+9 points par carte défaussée dans la manche', main: function (E) { E.pts(9 * E.R.def.length); } },
    { id: 'petit', r: 2, d: ['man', 10], n: ['Homoncule', 'Puce savante', 'Petit triangle'], e: ['👶', '🪲', '🔺'], t: 'La plus petite carte qui compte est comptée 2 fois de plus', rep: function (E, b, c) { return E.sc.every(function (x) { return x.v > c.v || (x.v === c.v && x.id >= c.id); }) ? 2 : 0; } },
    { id: 'figurants', r: 1, n: ['Impuretés', 'Badauds', 'Chœur de fond'], e: ['🫧', '🍿', '🗣️'], t: 'Chaque carte jouée hors combinaison : +5 Force', hors: function (E) { E.force(5); } },
    { id: 'presse', r: 2, d: ['chap', 2], n: ['Second foyer', 'Séance de nuit', 'Double programme'], e: ['🔥', '🌙', '🎬'], t: '+1 main par manche, −1 carte en main', mod: { mains: 1, taille: -1 } },
    { id: 'mains', r: 2, d: ['chap', 3], n: ['Poulpe assistant', 'Jongleur', 'Pianiste à quatre mains'], e: ['🐙', '🤹', '🎹'], t: '+2 cartes en main, −1 défausse', mod: { taille: 2, def: -1 } },
    { id: 'jumeaux', r: 1, d: ['h1', 25], n: ['Filtre double', 'Sœurs siamoises', 'Unisson'], e: ['🧫', '👯', '👥'], t: 'Défausser exactement 2 cartes de même valeur : +3 or', def: function (G, b, l) { if (l.length === 2 && l[0].v === l[1].v) G.or += 3; } },
    { id: 'rente', r: 1, n: ['Ver à soie doré', 'Tiroir-caisse', 'Droits d\'auteur'], e: ['🐛', '🗃️', '🧾'], t: '+3 or à la fin de chaque manche', fin: function (G) { G.or += 3; } },
    { id: 'elan', r: 2, d: ['man', 20], n: ['Pureté première', 'Entrée gratuite', 'Lever de rideau'], e: ['💎', '🎟️', '🎬'], t: '×2,2 à la première main si tu n\'as rien défaussé', main: function (E) { if (!E.R.faites.length && !E.R.def.length) E.fois(2.2); } },
    { id: 'mariage', r: 2, d: ['h6', 8], n: ['Noces chymiques', 'Noces foraines', 'Marche nuptiale'], e: ['💍', '💒', '🔔'], t: 'Rois et Dames ont la même valeur pour les combinaisons, et +4 Force chacun', carte: function (E, b, c) { if (c.v === 12 || c.v === 13) E.force(4); } },
    { id: 'as', r: 1, d: ['h7', 1], n: ['Quintessence', 'Clou du spectacle', 'La du diapason'], e: ['✨', '🌟', '🎵'], t: 'Chaque As qui compte : compté une fois de plus et +4 Force', rep: function (E, b, c) { return c.v === 14 ? 1 : 0; }, carte: function (E, b, c) { if (c.v === 14) E.force(4); } },
    { id: 'savoir', r: 3, d: ['chap', 4], n: ['Vieux grimoire', 'Directeur du cirque', 'Vieux maestro'], e: ['📖', '🎩', '🧓'], x: 1, t: '×{x}. Gagne +0,15 chaque fois qu\'une combinaison monte de niveau', main: function (E, b) { E.fois(b.x); }, niveau: add(.15) },
    { id: 'famille', r: 2, d: ['man', 35], n: ['Bouture', 'Troupe familiale', 'Quatuor'], e: ['🌱', '👨‍👩‍👧', '🎶'], t: '+7 Force par autre bonus de même rareté que ses voisins immédiats', main: function (E, b) { var l = E.G.bonus, i = l.indexOf(b), n = 0; [i - 1, i + 1].forEach(function (k) { if (l[k] && g.Contenu.b[l[k].id].r === 2) n++; }); E.force(7 * n); } },
    { id: 'orfevre', r: 3, d: ['objets', 20], n: ['Souffleur de verre', 'Maquilleuse', 'Luthier'], e: ['🏺', '💄', '🪕'], t: '×1,25 par carte traitée qui compte', carte: function (E, b, c) { if (c.e) E.fois(1.25); } },
    /* ---------- Alambic : distillat, défausse, objets ---------- */
    { id: 'a_serpentin', u: 0, r: 2, n: 'Serpent de cuivre', e: '🐍', t: '×1,15 par distillat bu', main: function (E) { if (E.jauge) E.fois(Math.pow(1.15, E.jauge)); } },
    { id: 'a_rosee', u: 0, r: 1, n: 'Rosée du matin', e: '🌿', t: 'Commence chaque manche avec 2 distillats', mod: { jauge: 2 } },
    { id: 'a_double', u: 0, r: 2, d: ['man', 15], n: 'Double fond', e: '🏮', t: 'Une main ne boit que la moitié des distillats, mais profite de tous', mod: { demi: 1 } },
    { id: 'a_teinture', u: 0, r: 2, d: ['h5', 12], n: 'Teinturière', e: '🧵', t: 'Défausser 5 cartes de la même famille : Couleur gagne un niveau', def: function (G, b, l, M) { if (l.length === 5 && [0, 1, 2, 3].some(function (f) { return l.every(function (c) { return c.f === f || c.e === 'prisme'; }); })) M.monte(G, 5, 1); } },
    { id: 'a_sel', u: 0, r: 1, n: 'Crapaud salé', e: '🐸', t: '+28 points par distillat bu', main: function (E) { E.pts(28 * E.jauge); } },
    { id: 'a_verre', u: 0, r: 1, n: 'Verrerie', e: '🥃', t: 'Chaque carte traitée qui compte : +25 points et +2 Force', carte: function (E, b, c) { if (c.e) { E.pts(25); E.force(2); } } },
    { id: 'a_gourmet', u: 0, r: 2, n: 'Rat gourmet', e: '🐀', x: 3, t: '+{x} Force. Gagne +3 à chaque objet utilisé', main: function (E, b) { E.force(b.x); }, objet: add(3) },
    { id: 'a_creuset', u: 0, r: 2, d: ['h0', 15], n: 'Creuset vorace', e: '🫕', t: 'Jouer une seule carte la détruit pour de bon et donne 3 or', joue: function (G, b, E, M) { if (E.n === 1) { M.detruit(G, E.jeu[0].id); G.or += 3; } } },
    { id: 'a_quatre', u: 0, r: 2, n: 'Salamandre', e: '🦎', t: '×2,2 si les quatre familles sont jouées', main: function (E) { if (E.familles() === 4) E.fois(2.2); } },
    { id: 'a_mousse', u: 0, r: 1, d: ['chap', 2], n: 'Mousse curieuse', e: '🍄', t: 'À la fin de la manche, une carte au hasard de ton paquet devient Polie', fin: function (G, b, M) { var l = M.cartes(G).filter(function (c) { return !c.e; }); if (l.length) l[M.de(G, l.length)].e = 'poli'; } },
    { id: 'a_etagere', u: 0, r: 1, d: ['objets', 8], n: 'Araignée étagère', e: '🕷️', t: '+1 place d\'objet et +2 Force par objet en réserve', mod: { objets: 1 }, main: function (E) { E.force(2 * E.G.objets.length); } },
    { id: 'a_pression', u: 0, r: 3, d: ['chap', 5], n: 'Dragon de pression', e: '🐉', t: '×3 si ta main boit au moins 3 distillats', main: function (E) { if (E.jauge >= 3) E.fois(3); } },
    /* ---------- Foraine : hasard, or, roue ---------- */
    { id: 'f_trefle', u: 1, r: 2, n: 'Voyante', e: '🔮', t: '1 chance sur 3 : ×3', main: function (E) { if (E.chance(3)) E.fois(3); } },
    { id: 'f_veine', u: 1, r: 2, n: 'Lapin veinard', e: '🐇', x: 2, t: '+{x} Force. Gagne +2 à chaque coup de chance réussi', main: function (E, b) { E.force(b.x); }, chance: add(2) },
    { id: 'f_pipe', u: 1, r: 3, d: ['roue', 15], n: 'Tricheur', e: '🃏', t: 'Double toutes les chances de réussite', mod: { veine: 1 } },
    { id: 'f_lots', u: 1, r: 1, n: 'Peluche géante', e: '🧸', t: 'La grande roue donne deux fois plus d\'or', mod: { lots: 1 } },
    { id: 'f_tour', u: 1, r: 1, n: 'Cheval de bois', e: '🎠', t: 'La grande roue tourne une fois de plus', mod: { tours: 1 } },
    { id: 'f_pick', u: 1, r: 1, n: 'Pickpocket', e: '🧤', t: 'Chaque figure qui compte a 1 chance sur 2 de donner 1 or', carte: function (E, b, c) { if (fig(c) && E.chance(2)) E.or(1); } },
    { id: 'f_hasard', u: 1, r: 1, n: 'Barbe à papa', e: '🍭', t: 'De 0 à +24 Force, au hasard', main: function (E) { E.force(E.hasard(25)); } },
    { id: 'f_tir', u: 1, r: 1, d: ['h3', 12], n: 'Stand de tir', e: '🎯', t: 'Brelan ou mieux (hors suite et couleur) : +3 or', main: function (E) { if ([3, 6, 7, 8, 9].indexOf(E.type) >= 0) E.or(3); } },
    { id: 'f_client', u: 1, r: 2, d: ['or', 30], n: 'Client fidèle', e: '🕴️', x: 0, t: '+{x} Force. Gagne +1 tous les 5 or dépensés en boutique', main: function (E, b) { E.force(Math.floor(b.x)); }, achat: function (b, n) { b.x += n / 5; } },
    { id: 'f_bonim', u: 1, r: 2, d: ['chap', 3], n: 'Bonimenteur', e: '📢', x: 0, t: '+{x} points. Gagne +25 à chaque relance de la boutique', main: function (E, b) { E.pts(b.x); }, relance: add(25) },
    { id: 'f_mise', u: 1, r: 2, d: ['man', 15], n: 'Cracheur de feu', e: '🔥', t: '×1,9, mais chaque main coûte 1 or (sans effet si tu n\'en as plus)', main: function (E) { if (E.G.or > 0) { E.or(-1); E.fois(1.9); } } },
    { id: 'f_fauche', u: 1, r: 3, d: ['chap', 5], n: 'Clown fauché', e: '🤡', t: '×3 si tu as 3 or ou moins', main: function (E) { if (E.G.or <= 3) E.fois(3); } },
    /* ---------- Crescendo : tempo, ordre, silence ---------- */
    { id: 'm_chef', u: 2, r: 2, n: 'Cheffe d\'orchestre', e: '🪄', t: 'Le tempo donne deux fois plus de Force', main: function (E) { E.force(5 * E.jauge); } },
    { id: 'm_pedale', u: 2, r: 2, d: ['tempo', 3], n: 'Pédale douce', e: '🦶', t: 'Le tempo ne retombe plus à zéro : il baisse de 1', mod: { pedale: 1 } },
    { id: 'm_gamme', u: 2, r: 1, d: ['h4', 10], n: 'Gammes', e: '🪜', t: 'Jouer une suite : +2 tempo, quoi qu\'il arrive', mod: { gamme: 1 } },
    { id: 'm_accel', u: 2, r: 3, d: ['chap', 5], n: 'Accelerando', e: '🚄', t: '×1, plus 0,35 par tempo', main: function (E) { E.fois(1 + .35 * E.jauge); } },
    { id: 'm_silence', u: 2, r: 2, n: 'Demi-soupir', e: '🤫', x: 0, t: 'Après une main de 1 ou 2 cartes, la suivante a ×2,2', main: function (E, b) { if (b.x) E.fois(2.2); }, joue: function (G, b, E) { b.x = E.n < 3 ? 1 : 0; } },
    { id: 'm_public', u: 2, r: 1, n: 'Loge royale', e: '👑', t: 'Chaque figure restée en main : +4 Force', garde: function (E, b, c) { if (fig(c)) E.force(4); } },
    { id: 'm_arpege', u: 2, r: 1, n: 'Harpiste', e: '🪕', t: 'La 1re carte qui compte donne +8 points, la 2e +16, la 3e +24…', carte: function (E) { E.pts(8 * E.rang); } },
    { id: 'm_finale', u: 2, r: 3, d: ['chap', 4], n: 'Timbalier', e: '🥁', t: '×2,6 à la dernière main de la manche', main: function (E) { if (E.R.mains === 0) E.fois(2.6); } },
    { id: 'm_mesure', u: 2, r: 1, n: 'Batteur régulier', e: '🪘', t: '+12 Force si tu joues autant de cartes qu\'à la main précédente', main: function (E) { if (E.R.nb === E.n) E.force(12); } },
    { id: 'm_duo', u: 2, r: 2, d: ['h1', 40], n: 'Duettistes', e: '👭', t: 'Dans une Paire ou une Double paire, chaque carte compte une fois de plus', rep: function (E) { return E.type === 1 || E.type === 2 ? 1 : 0; } },
    { id: 'm_quinte', u: 2, r: 2, d: ['man', 15], n: 'Accordeur', e: '🔧', t: '×2 si deux cartes jouées ont exactement 5 d\'écart', main: function (E) { if (E.jeu.some(function (a) { return E.jeu.some(function (c) { return a.v - c.v === 5; }); })) E.fois(2); } },
    { id: 'm_ouverture', u: 2, r: 1, n: 'Ouverture', e: '🎟️', t: 'Commence chaque manche avec 2 de tempo', mod: { jauge: 2 } }
  ];
  /* cib = nombre de cartes à choisir (mini, maxi) ; absent = utilisable partout */
  var O = [
    { id: 'poli', n: 'Vernis', e: '🫙', t: '1 ou 2 cartes deviennent Polies', cib: [1, 2], tr: 1 }, { id: 'vive', n: 'Étincelle', e: '⚡', t: '1 ou 2 cartes deviennent Vives', cib: [1, 2], tr: 1 },
    { id: 'prisme', n: 'Cristal', e: '🔷', t: '1 carte devient Prisme', cib: [1, 1], tr: 1 }, { id: 'echo', n: 'Coquillage', e: '🐚', t: '1 carte reçoit un Écho', cib: [1, 1], tr: 1 },
    { id: 'doree', n: 'Feuille d\'or', e: '🍂', t: '1 ou 2 cartes deviennent Dorées', cib: [1, 2], tr: 1 }, { id: 'veille', n: 'Bougie', e: '🕯️', t: '1 ou 2 cartes deviennent Veilleuses', cib: [1, 2], tr: 1 },
    { id: 'dissout', n: 'Acide', e: '🧴', t: 'Détruit 1 à 3 cartes pour de bon', cib: [1, 3] }, { id: 'copie', n: 'Miroir', e: '🪞', t: 'Ajoute à ton paquet une copie de la carte choisie, dans ta main', cib: [1, 1] },
    { id: 'aligne', n: 'Teinture', e: '🎨', t: 'Les autres cartes choisies prennent la famille de la première', cib: [2, 4] }, { id: 'monte', n: 'Levure', e: '🫓', t: '1 à 3 cartes gagnent 1 en valeur', cib: [1, 3] },
    { id: 'magot', n: 'Tirelire', e: '🐷', t: 'Double ton or (12 de gain au plus)' }, { id: 'lecon', n: 'Leçon', e: '🎓', t: 'Ta combinaison la plus jouée gagne un niveau' },
    { id: 'souffle', n: 'Second souffle', e: '🌬️', t: '+2 défausses pour cette manche', man: 1 }, { id: 'invite', n: 'Invitation', e: '💌', t: 'Un bonus au hasard, s\'il reste une place' }];
  var EP = [
    ['famille', 'Une famille ne compte pas'], ['figures', 'Les figures ne comptent pas'], ['presse', 'Une main de moins'], ['sansdef', 'Aucune défausse'], ['etroit', 'Deux cartes de moins en main'], ['unique', 'Une combinaison déjà jouée dans la manche ne marque rien'],
    ['cinq', 'Il faut jouer 5 cartes'], ['froid', 'La première main compte pour moitié'], ['poids', 'La Force de départ des combinaisons est divisée par deux'], ['peage', 'Chaque main coûte 2 or'], ['muet', 'Ton bonus le plus à gauche se tait'], ['exigeant', 'Carte seule et Paire ne marquent rien']];
  function jeu(f) { var l = []; for (var s = 0; s < 4; s++) for (var v = 2; v < 15; v++) for (var k = f(v, s); k > 0; k--) l.push([v, s]); return l; }
  var P = [
    { id: 'classique', n: 'Classique', t: '52 cartes, 4 mains, 3 défausses', c: function () { return jeu(function () { return 1; }); } },
    { id: 'leger', n: 'Léger', t: 'Sans les 2 ni les 3 : 44 cartes', d: ['chap', 2], c: function () { return jeu(function (v) { return v > 3 ? 1 : 0; }); } },
    { id: 'riche', n: 'Héritage', t: '+12 or au départ, une défausse de moins', d: ['or', 25], or: 12, mod: { def: -1 }, c: function () { return jeu(function () { return 1; }); } },
    { id: 'deux', n: 'Bicolore', t: 'Deux familles seulement, en double. Objectifs +20 %', d: ['h5', 20], dur: 1.2, c: function () { return jeu(function (v, s) { return s < 2 ? 2 : 0; }); } },
    { id: 'cour', n: 'Cour royale', t: 'Figures en double, sans les 2 à 5', d: ['chap', 4], c: function () { return jeu(function (v) { return v < 6 ? 0 : v > 10 && v < 14 ? 2 : 1; }); } },
    { id: 'pointes', n: 'Marathon', t: 'Une main de plus, une carte de moins en main', d: ['man', 40], mod: { mains: 1, taille: -1 }, c: function () { return jeu(function () { return 1; }); } }];
  var DG = ['Normal', 'Objectifs +20 %', 'Le contrat sage rapporte 2 or de moins', 'Tout coûte 1 or de plus', 'Une défausse de moins', 'Objectifs encore +30 %'];
  var ST = { man: 'Réussir # contrats', chap: 'Atteindre le chapitre #', objets: 'Utiliser # objets', or: 'Avoir # or en poche', roue: 'Faire tourner la grande roue # fois', tempo: 'Atteindre un tempo de #' };
  var b = {}, o = {}; B.forEach(function (x) { b[x.id] = x; }); O.forEach(function (x) { o[x.id] = x; });
  g.Contenu = { U: U, H: H, TR: TR, B: B, b: b, O: O, o: o, EP: EP, P: P, DG: DG, fig: fig, condition: function (d) { return d[0][0] === 'h' && d[0] !== 'h' ? 'Jouer ' + d[1] + ' fois : ' + H[+d[0].slice(1)][0] : ST[d[0]].replace('#', d[1]); } };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.Contenu;
})(typeof window !== 'undefined' ? window : globalThis);
