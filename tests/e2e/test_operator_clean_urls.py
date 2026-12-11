"""Real service-worker navigation through the production clean-URL redirects."""
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import re
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit

from tests.support.browser_harness import SiteBrowser

ROOT = Path(__file__).resolve().parents[2]


@contextmanager
def clean_url_operator():
    class Handler(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(ROOT/'operator'), **kwargs)

        def do_GET(self):
            path = urlsplit(self.path).path
            if path.endswith('.html'):
                self.send_response(308)
                self.send_header('Location', '/' if path == '/index.html' else path[:-5])
                self.end_headers()
                return
            if path.startswith('/api/'):
                self.send_response(200 if path == '/api/config' else 401)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({'apiBase': self.origin, 'authBase': None}
                    if path == '/api/config' else {'error': 'Sign in required.'}).encode())
                return
            if path.startswith('/assets/fabrication/') and path.rsplit('/', 1)[-1] in ('calibration.js', 'geometry.js', 'contract.js', 'xcs.js', 'svg-intake.js', 'laser-box.js', 'laser-kerf-coupon.js', 'laser-rotary.js', 'laser-qr-tag.js'):
                # Production copies these shared modules into the operator build (operator/build.mjs).
                # Same transform as the build: drop the storefront's ?v=<hash> import suffix so the precached URL matches.
                source = (ROOT/'public/assets/js/fabrication'/path.rsplit('/', 1)[-1]).read_text(encoding='utf-8')
                body = re.sub(r'(from\s+"[^"?]+)\?v=[0-9a-f]+"', r'\1"', source).encode('utf-8')
                self.send_response(200)
                self.send_header('Content-Type', 'text/javascript')
                self.send_header('Content-Length', str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return
            if path in ('/partners', '/review-reader', '/calibration', '/machines', '/inspect', '/laser'):
                self.path = path + '.html'
            super().do_GET()

        def log_message(self, *args):
            pass

    server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
    Handler.origin = f'http://127.0.0.1:{server.server_port}'
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield Handler.origin
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)


def test_operator_cached_html_redirects_remain_navigable_online_and_offline():
    with clean_url_operator() as origin, SiteBrowser() as site:
        page = site.page
        page.goto(origin + '/')
        page.evaluate('navigator.serviceWorker.ready')
        page.wait_for_function('navigator.serviceWorker.controller !== null')
        # The public host redirects these paths. Cache.addAll follows redirects;
        # a redirected cached Response cannot satisfy a manual navigation fetch.
        page.goto(origin + '/partners.html')
        assert page.locator('#owner-content').count() == 1
        site.context.set_offline(True)
        for route, expected in [('/partners.html', '#owner-content'),
                                ('/review-reader.html', 'h1'),
                                ('/calibration.html', '#cal-form'),
                                ('/machines.html', '#machine-list'),
                                ('/inspect.html', '#project-file'),
                                ('/laser.html', '#box-form'),
                                ('/index.html', '#workspace')]:
            page.goto(origin + route)
            assert page.locator(expected).count() >= 1
        # The page and its shared modules came from the precache: it still generates a job with no network.
        page.goto(origin + '/calibration.html')
        page.click('#generate')
        page.wait_for_selector('#cal-result:not([hidden])')
        assert page.locator('#cal-table tbody tr').count() == 6
