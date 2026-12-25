"""Parcours dans un vrai navigateur : parties jouées au clic, sauvegarde, fenêtres. python3 tests/e2e/parcours.py [captures]"""
import http.server, json, pathlib, random, sys, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; cap = sys.argv[1] if len(sys.argv) > 1 else None; random.seed(4)
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=str(ROOT), **k)
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Q); threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = 'http://127.0.0.1:%d/index.html' % srv.server_address[1]
ROBOT = (ROOT / 'tests/robot.js').read_text().replace("var C = require('../contenu.js'), M = require('../moteur.js');", 'var C = Contenu, M = Moteur, module = {};').split('if (require.main')[0]
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for u, (w, h) in enumerate([(390, 760), (834, 1194), (1194, 834)]):
        ctx = b.new_context(viewport={'width': w, 'height': h}, service_workers='block'); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        vus = set()
        def photo(n):
            if cap and n not in vus: vus.add(n); pg.screenshot(path='%s_%d_%s.png' % (cap, u, n))
        def ouvre(): pg.goto(URL); pg.evaluate('window.Robot = (() => { %s; return module.exports })()' % ROBOT)
        ouvre(); pg.click('[data-u="%d"]' % u); photo('accueil')
        for x in ('collection', 'regles', 'reglages'): pg.click('#vue [data-x=%s]' % x); photo(x); pg.click('#dlg [data-x=fermer]')
        pg.click('[data-x=nouvelle]'); n = tours = deb = 0
        while n < 700:
            n += 1; ph = pg.evaluate('Alambic.etat().phase'); deb = max(deb, pg.evaluate('Math.max(document.documentElement.scrollWidth - innerWidth, document.getElementById("vue").scrollHeight - document.getElementById("vue").clientHeight)'))
            if ph == 'over': photo('fin'); break
            if n == 30:      # fermeture brutale puis reprise
                av = pg.evaluate('JSON.stringify(Alambic.etat())'); ouvre(); pg.click('[data-x=reprendre]'); assert json.loads(pg.evaluate('JSON.stringify(Alambic.etat())')) == json.loads(av), 'reprise différente'
            a = json.loads(pg.evaluate('JSON.stringify(Robot.coup(JSON.parse(JSON.stringify(Alambic.etat())), false))')); t = a['t']
            for i in a.get('ids') or []: pg.click('.mainj [data-k="%d"]' % i)
            if t == 'contrat': photo('contrat'); pg.click('[data-c="%d"]' % a['i'])
            elif t == 'objet': pg.click('[data-o="%d"]' % a['k']); photo('objet'); pg.click('[data-ut]')
            elif t == 'defausser': pg.click('[data-x=defausser]')
            elif t == 'jouer':
                if tours in (0, 14): photo('manche%d' % tours)
                pg.click('[data-x=jouer]')
                if tours == 14: pg.wait_for_timeout(900); photo('calcul')
                if tours >= 2: pg.mouse.click(5, 5)
                pg.wait_for_function('!Alambic.anime()')
                tours += 1
            elif t == 'acheter': photo('boutique'); pg.click('[data-a="%d"]' % a['k'])
            elif t == 'vendre': pg.click('[data-b="%d"]' % a['k']); photo('bonus'); pg.click('[data-v]')
            else:
                if ph == 'gain': photo('gain')
                pg.click('#vue [data-x=%s]' % ('relancer' if t == 'relancer' else 'suite'))
            if n == 60 and pg.evaluate('Alambic.etat().bonus.length > 1'):
                k = pg.evaluate('Alambic.etat().bonus[0].id'); pg.click('[data-b="0"]'); photo('bonus'); pg.click('[data-m="0,1"]'); pg.click('#dlg [data-x=fermer]'); assert pg.evaluate('Alambic.etat().bonus[1].id') == k
                pg.click('[data-x=menu]'); photo('menu'); pg.click('#dlg [data-x=paquet]'); photo('paquet'); pg.click('#dlg [data-x=fermer]')
        G = pg.evaluate('({m: Alambic.etat().man, p: Alambic.etat().phase, s: localStorage.getItem("alambic_partie_%d")})' % u); assert G['p'] == 'over' and G['s'] is None
        print(['Alambic', 'Foraine', 'Crescendo'][u], w, 'x', h, ': finie,', G['m'], 'contrats,', n, 'actions, débordement', deb)
    print('erreurs', errs); b.close(); sys.exit(1 if errs else 0)
