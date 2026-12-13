import argparse
import io
import os
import re
import shutil
import time
import zipfile
from email.parser import BytesParser
from email.policy import default as default_policy
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import unquote
from PIL import Image

OUT_ROOT = os.path.expanduser("~/chop_out")
HOST, PORT = "127.0.0.1", 8080
MAX_UPLOAD_BYTES = 50 * 1024 * 1024
MAX_SAVED_OUTPUTS = 20

def background_colour(img):
    return img.getpixel((0, 0))

def build_canvas(src, cols, rows, tile_w, tile_h):
    canvas_w, canvas_h = cols * tile_w, rows * tile_h
    scale = canvas_w / src.width
    scaled = src.resize((canvas_w, round(src.height * scale)), Image.LANCZOS)
    canvas = Image.new("RGB", (canvas_w, canvas_h), background_colour(src))
    if scaled.height > canvas_h:
        top = (scaled.height - canvas_h) // 2
        scaled = scaled.crop((0, top, canvas_w, top + canvas_h))
        canvas.paste(scaled, (0, 0))
    else:
        canvas.paste(scaled, (0, (canvas_h - scaled.height) // 2))
    return canvas

def chop(src_bytes, mode="grid", cols=3, rows=3, tile=1080):
    src = Image.open(io.BytesIO(src_bytes)).convert("RGB")
    if mode == "carousel":
        tile_w, tile_h = tile, tile
    elif mode == "grid":
        tile_w, tile_h = tile, tile * 4 // 3
    else:
        raise ValueError("mode must be 'carousel' or 'grid'")
    canvas = build_canvas(src, cols, rows, tile_w, tile_h)
    pieces = []
    for r in range(rows):
        for c in range(cols):
            pieces.append(canvas.crop((c * tile_w, r * tile_h, (c + 1) * tile_w, (r + 1) * tile_h)))
    if mode == "carousel":
        post_order = list(range(1, len(pieces) + 1))
    else:
        post_order = list(range(len(pieces), 0, -1))
    return pieces, post_order

def save_pieces(pieces, stem, mode):
    folder = f"{re.sub(r'[^A-Za-z0-9_-]', '_', stem)}_{int(time.time())}_{mode}"
    path = os.path.join(OUT_ROOT, folder)
    os.makedirs(path, exist_ok=True)
    for i, piece in enumerate(pieces, start=1):
        piece.save(os.path.join(path, f"piece_{i:02d}.png"), "PNG")

    zip_path = os.path.join(OUT_ROOT, f"{folder}.zip")
    with zipfile.ZipFile(zip_path, "w") as zf:
        for i in range(1, len(pieces) + 1):
            name = f"piece_{i:02d}.png"
            zf.write(os.path.join(path, name), name)
    return folder


def cleanup_old_outputs(keep=MAX_SAVED_OUTPUTS):
    """Keep only the `keep` most recent folders and ZIPs in OUT_ROOT."""
    root = os.path.realpath(OUT_ROOT)
    if not os.path.isdir(root):
        return
    folders = []
    zips = []
    for entry in os.scandir(root):
        full = os.path.realpath(entry.path)
        if not full.startswith(root + os.sep):
            continue
        if entry.is_dir(follow_symlinks=False):
            folders.append(full)
        elif entry.is_file(follow_symlinks=False) and entry.name.endswith(".zip"):
            zips.append(full)

    folders.sort(key=lambda p: os.path.getmtime(p), reverse=True)
    for old_dir in folders[keep:]:
        shutil.rmtree(old_dir, ignore_errors=True)

    zips.sort(key=lambda p: os.path.getmtime(p), reverse=True)
    for old_zip in zips[keep:]:
        try:
            os.remove(old_zip)
        except OSError:
            pass

def parse_multipart(headers, body):
    raw = (b"Content-Type: " + headers["Content-Type"].encode()
           + b"\r\nMIME-Version: 1.0\r\n\r\n" + body)
    msg = BytesParser(policy=default_policy).parsebytes(raw)
    fields = {}
    for part in msg.iter_parts():
        name = part.get_param("name", header="content-disposition")
        fields[name] = {"filename": part.get_filename(), "data": part.get_payload(decode=True)}
    return fields

HTML_PAGE = """<!DOCTYPE html>
<html><head><title>Chop</title><meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
body{background:#121212;color:#e0e0e0;font-family:sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0}
.box{background:#1e1e1e;padding:30px;border-radius:12px;width:90%;max-width:400px}
h2{margin-top:0;color:#fff}label{display:block;margin:16px 0 8px;font-weight:bold;color:#aaa}
input,select,button{width:100%;padding:10px;border-radius:6px;box-sizing:border-box;font-size:16px}
input,select{background:#2c2c2c;border:1px solid #444;color:#fff}
button{margin-top:20px;padding:12px;background:#4CAF50;color:#fff;border:none;font-weight:bold}
</style></head><body><div class="box">
<h2>Chop UI</h2>
<form action="/upload" method="POST" enctype="multipart/form-data">
<label>Select image</label><input type="file" name="image" accept="image/*" required>
<label>Mode</label><select name="mode">
<option value="grid">Profile grid (3:4), post 09 first</option>
<option value="carousel">Carousel (1:1), post 01 first</option></select>
<button type="submit">Chop image</button></form>
</div></body></html>"""

def result_page(folder, post_order, mode, size):
    cards = []
    for k in range(1, 10):
        name = f"piece_{k:02d}.png"
        cards.append(
            f'<div class="card"><span class="num">{k:02d}</span>'
            f'<img src="/files/{folder}/{name}" alt="piece {k:02d}">'
            f'<a href="/files/{folder}/{name}" download="{name}">Save</a></div>'
        )
    order = " &rarr; ".join(f"{k:02d}" for k in post_order)
    note = ("Post the newest first: 09 first, 01 last." if mode == "grid"
            else "Post in order: 01 first, 09 last.")
    return f"""<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Chop result</title><style>
body{{background:#121212;color:#e0e0e0;font-family:sans-serif;margin:0;padding:16px;text-align:center}}
.order{{color:#0f0;font-size:1.1em;margin:8px 0}} .note{{color:#aaa;font-size:.95em}}
.btn-zip{{display:inline-block;padding:12px 24px;background:#007bff;color:#fff;text-decoration:none;border-radius:6px;font-weight:bold;margin:16px 0}}
.grid{{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-width:700px;margin:16px auto}}
.card{{position:relative}} .card img{{width:100%;display:block;border-radius:4px}}
.num{{position:absolute;left:4px;top:4px;background:rgba(0,0,0,.7);color:#fff;padding:2px 6px;border-radius:4px;font-weight:bold}}
.card a{{display:block;color:#4CAF50;font-size:.85em;margin-top:4px;text-decoration:none}}
a.back{{display:inline-block;margin-top:12px;color:#aaa}}
</style></head><body>
<h2>Done: {size}</h2>
<p class="order">{order}</p><p class="note">{note}</p>
<a href="/files/{folder}.zip" download="{folder}.zip" class="btn-zip">Download all as ZIP</a>
<div class="grid">{''.join(cards)}</div>
<a class="back" href="/">Back</a></body></html>"""

class ChopHandler(BaseHTTPRequestHandler):
    def _send(self, code, body, ctype="text/html; charset=utf-8", extra_headers=None):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        for k, v in (extra_headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/":
            return self._send(200, HTML_PAGE.encode())
        if self.path.startswith("/files/"):
            rel = unquote(self.path[len("/files/"):])
            full = os.path.realpath(os.path.join(OUT_ROOT, rel))
            root = os.path.realpath(OUT_ROOT)
            if not full.startswith(root + os.sep) or not os.path.isfile(full):
                return self._send(404, b"Not found", "text/plain")
            with open(full, "rb") as f:
                data = f.read()
            if full.endswith(".zip"):
                headers = {"Content-Disposition": f'attachment; filename="{os.path.basename(full)}"'}
                return self._send(200, data, "application/zip", headers)
            return self._send(200, data, "image/png")
        self._send(404, b"Not found", "text/plain")

    def do_POST(self):
        if self.path != "/upload":
            return self._send(404, b"Not found", "text/plain")
        if "multipart/form-data" not in self.headers.get("Content-Type", ""):
            return self._send(400, b"Expected multipart form data", "text/plain")
        raw_length = self.headers.get("Content-Length")
        if raw_length is None:
            return self._send(411, b"Content-Length required", "text/plain")
        try:
            length = int(raw_length)
        except (TypeError, ValueError):
            return self._send(411, b"Content-Length must be a number", "text/plain")
        if length < 0:
            return self._send(411, b"Invalid Content-Length", "text/plain")
        if length > MAX_UPLOAD_BYTES:
            return self._send(413, b"Upload too large (max 50 MB)", "text/plain")
        fields = parse_multipart(self.headers, self.rfile.read(length))
        image = fields.get("image")
        mode = (fields.get("mode") or {}).get("data", b"grid").decode()
        if not image or not image["filename"]:
            return self._send(400, b"No image uploaded", "text/plain")
        try:
            with Image.open(io.BytesIO(image["data"])) as probe:
                probe.verify()
        except Exception:
            return self._send(400, b"Not a readable image", "text/plain")
        try:
            pieces, post_order = chop(image["data"], mode=mode)
            stem = os.path.splitext(os.path.basename(image["filename"]))[0] or "image"
            folder = save_pieces(pieces, stem, mode)
            cleanup_old_outputs()
        except Exception as e:
            return self._send(400, f"Could not process image: {e}".encode(), "text/plain")
        size = f"{pieces[0].width}x{pieces[0].height} per piece"
        self._send(200, result_page(folder, post_order, mode, size).encode())

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Chop Web Server")
    parser.add_argument("--port", type=int, default=PORT, help=f"Port to listen on (default: {PORT})")
    args = parser.parse_args()
    os.makedirs(OUT_ROOT, exist_ok=True)
    print(f"\nServer running on http://localhost:{args.port}")
    print("Press Ctrl+C to stop.\n")
    try:
        HTTPServer((HOST, args.port), ChopHandler).serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
