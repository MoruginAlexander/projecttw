#!/usr/bin/env python3
"""Локальный сервер для Total War Wiki.

Отдаёт статические файлы и поддерживает History API: любой путь без
расширения (например, /roles/command или /rules/server) получает index.html,
а маршрут дальше разбирает Vue Router.

Запуск:
    python serve.py
    python serve.py 8080
"""

from __future__ import annotations

import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

ROOT = os.path.dirname(os.path.abspath(__file__))


class SpaRequestHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def do_GET(self):  # noqa: N802 (имя метода задаёт http.server)
        parsed = urlsplit(self.path)
        requested = self.translate_path(unquote(parsed.path))

        if not os.path.exists(requested):
            # Пути без расширения считаем маршрутами SPA и отдаём index.html.
            if "." not in os.path.basename(parsed.path.rstrip("/")):
                self.path = "/index.html"

        return super().do_GET()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def log_message(self, fmt, *args):
        sys.stderr.write("[total-war-wiki] %s - %s\n" % (self.address_string(), fmt % args))


def main() -> None:
    port = 8000
    if len(sys.argv) > 1:
        try:
            port = int(sys.argv[1])
        except ValueError:
            print("Порт должен быть числом, например: python serve.py 8080")
            raise SystemExit(2)

    server = ThreadingHTTPServer(("127.0.0.1", port), SpaRequestHandler)
    print("Total War Wiki запущена: http://localhost:%d" % port)
    print("Остановить сервер: Ctrl+C")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nСервер остановлен.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
