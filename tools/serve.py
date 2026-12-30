"""Показ игры на своём компьютере: без старых копий в браузере и с длинной очередью запросов"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


class Server(ThreadingHTTPServer):
    request_queue_size = 256


Server(('127.0.0.1', 8791), partial(Handler, directory=Path(__file__).parent.parent)).serve_forever()
