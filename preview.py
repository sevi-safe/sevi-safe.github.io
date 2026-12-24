#!/usr/bin/env python3
"""Preview the site at http://localhost:8000. Run: python3 preview.py

Same as `python3 -m http.server`, plus byte ranges, which browsers need to seek inside videos.
GitHub Pages already supports this, so the script is only for previewing on your own computer.
"""
import http.server
import os
import re
import sys


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def do_GET(self):
        path = self.translate_path(self.path)
        want = re.match(r'bytes=(\d+)-(\d*)$', self.headers.get('Range', ''))
        if not want or not os.path.isfile(path):
            return super().do_GET()
        size = os.path.getsize(path)
        start = int(want[1])
        end = min(int(want[2] or size - 1), size - 1)
        if start > end:
            return self.send_error(416)
        self.send_response(206)
        self.send_header('Content-Type', self.guess_type(path))
        self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
        self.send_header('Content-Length', str(end - start + 1))
        self.end_headers()
        with open(path, 'rb') as f:
            f.seek(start)
            left = end - start + 1
            while left > 0:
                chunk = f.read(min(65536, left))
                if not chunk:
                    break
                self.wfile.write(chunk)
                left -= len(chunk)

    def copyfile(self, source, out):
        try:
            super().copyfile(source, out)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError):   # the browser stopped a video download; harmless
            pass

    def log_message(self, *args):
        pass


if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print(f'Preview: http://localhost:{port}  (Ctrl+C to stop)')
    try:
        http.server.ThreadingHTTPServer(('127.0.0.1', port), Handler).serve_forever()
    except KeyboardInterrupt:
        pass
