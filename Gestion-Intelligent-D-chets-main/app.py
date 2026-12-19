import argparse
import json
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATABASE = ROOT / "readings.db"
LIMITS = {"BIN_ID": (1, 65535), "DIST": (0, 65535), "FILL": (0, 100),
          "GAS": (0, 1023), "ODOR": (0, 1)}
MAX_BODY = 2048

def parse(frame):
    fields = {}
    for field in frame.strip().rstrip(";").split(";"):
        key, value = (part.strip() for part in field.split("=", 1))
        if key in fields:
            raise ValueError("Duplicate field: " + key)
        fields[key] = value
    reading = {}
    for key, (low, high) in LIMITS.items():
        value = int(fields[key])
        if not low <= value <= high:
            raise ValueError("Out of range: " + key)
        reading[key] = value
    gps = fields.get("GPS")
    if gps not in (None, "0", "1"):
        raise ValueError("GPS must be 0 or 1")
    if gps == "1":
        lat, lon = float(fields["LAT"]), float(fields["LON"])
        if not (-90 <= lat <= 90 and -180 <= lon <= 180):
            raise ValueError("Invalid coordinates")
        reading.update(LAT=lat, LON=lon)
    return reading

def parse_bin(body):
    try:
        number = int(body["number"])
        lat, lon = float(body["lat"]), float(body["lon"])
    except (KeyError, TypeError, ValueError, OverflowError):
        raise ValueError("number, lat and lon must be valid numbers") from None
    address = body.get("address")
    if not isinstance(address, str) or not address.strip():
        raise ValueError("address required")
    low, high = LIMITS["BIN_ID"]
    if not low <= number <= high:
        raise ValueError(f"number must be between {low} and {high}")
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        raise ValueError("Invalid coordinates")
    return number, address.strip(), lat, lon

class Handler(BaseHTTPRequestHandler):
    def respond(self, status, data, content_type="application/json"):
        body = json.dumps(data).encode() if content_type == "application/json" else data
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/":
            self.respond(200, (ROOT / "index.html").read_bytes(), "text/html; charset=utf-8")
        elif self.path.startswith("/vendor/"):
            self.respond_file(self.path, {
                ".js": "application/javascript; charset=utf-8",
                ".css": "text/css; charset=utf-8",
                ".png": "image/png",
            })
        elif self.path == "/api/readings":
            with closing(sqlite3.connect(DATABASE)) as db:
                rows = db.execute("SELECT payload FROM readings ORDER BY id DESC LIMIT 100").fetchall()
            self.respond(200, [json.loads(row[0]) for row in rows])
        elif self.path == "/api/bins":
            with closing(sqlite3.connect(DATABASE)) as db:
                rows = db.execute("SELECT id, number, address, lat, lon FROM bins ORDER BY id").fetchall()
            self.respond(200, [
                {"id": r[0], "number": r[1], "address": r[2], "lat": r[3], "lon": r[4]}
                for r in rows
            ])
        else:
            self.respond(404, {"error": "Unknown endpoint"})

    def respond_file(self, url_path, content_types):
        name = url_path[len("/vendor/"):]
        target = (ROOT / "vendor" / name).resolve()
        if not str(target).startswith(str((ROOT / "vendor").resolve())) or not target.is_file():
            self.respond(404, {"error": "Unknown endpoint"})
            return
        self.respond(200, target.read_bytes(), content_types.get(target.suffix, "application/octet-stream"))

    def read_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        if not 0 < length <= MAX_BODY:
            raise ValueError(f"Expected a JSON body of up to {MAX_BODY} bytes")
        try:
            body = json.loads(self.rfile.read(length))
        except ValueError:
            raise ValueError("Invalid JSON body") from None
        if not isinstance(body, dict):
            raise ValueError("Expected a JSON object")
        return body

    def bin_id(self):
        value = self.path[len("/api/bins/"):]
        if not (value.isascii() and value.isdigit() and len(value) <= 18):
            raise ValueError("Bin id must be a positive integer")
        return int(value)

    def do_POST(self):
        if self.path == "/api/telemetry":
            try:
                body = self.read_json()
                if body.get("source") not in ("demo", "serial"):
                    raise ValueError("Expected source demo or serial")
                if not isinstance(body.get("frame"), str):
                    raise ValueError("Expected a serial frame string")
                reading = parse(body["frame"])
            except (KeyError, ValueError) as error:
                self.respond(400, {"error": str(error)})
                return
            reading.update(source=body["source"], received_at=datetime.now(timezone.utc).isoformat())
            with closing(sqlite3.connect(DATABASE)) as db, db:
                db.execute("INSERT INTO readings (payload) VALUES (?)", (json.dumps(reading),))
            self.respond(201, reading)
        elif self.path == "/api/bins":
            try:
                number, address, lat, lon = parse_bin(self.read_json())
            except ValueError as error:
                self.respond(400, {"error": str(error)})
                return
            try:
                with closing(sqlite3.connect(DATABASE)) as db, db:
                    bin_id = db.execute(
                        "INSERT INTO bins (number, address, lat, lon) VALUES (?, ?, ?, ?)",
                        (number, address, lat, lon)
                    ).lastrowid
            except sqlite3.IntegrityError:
                self.respond(409, {"error": f"Bin number {number} already exists"})
                return
            self.respond(201, {"id": bin_id, "number": number, "address": address, "lat": lat, "lon": lon})
        else:
            self.respond(404, {"error": "Unknown endpoint"})

    def do_PUT(self):
        if self.path.startswith("/api/bins/"):
            try:
                bin_id = self.bin_id()
                number, address, lat, lon = parse_bin(self.read_json())
            except ValueError as error:
                self.respond(400, {"error": str(error)})
                return
            try:
                with closing(sqlite3.connect(DATABASE)) as db, db:
                    updated = db.execute(
                        "UPDATE bins SET number=?, address=?, lat=?, lon=? WHERE id=?",
                        (number, address, lat, lon, bin_id)
                    ).rowcount
            except sqlite3.IntegrityError:
                self.respond(409, {"error": f"Bin number {number} already exists"})
                return
            if not updated:
                self.respond(404, {"error": "Bin not found"})
                return
            self.respond(200, {"id": bin_id, "number": number, "address": address, "lat": lat, "lon": lon})
        else:
            self.respond(404, {"error": "Unknown endpoint"})

    def do_DELETE(self):
        if self.path.startswith("/api/bins/"):
            try:
                bin_id = self.bin_id()
            except ValueError as error:
                self.respond(400, {"error": str(error)})
                return
            with closing(sqlite3.connect(DATABASE)) as db, db:
                deleted = db.execute("DELETE FROM bins WHERE id=?", (bin_id,)).rowcount
            if not deleted:
                self.respond(404, {"error": "Bin not found"})
                return
            self.respond(200, {"ok": True})
        else:
            self.respond(404, {"error": "Unknown endpoint"})

if __name__ == "__main__":
    arguments = argparse.ArgumentParser()
    arguments.add_argument("--port", default=8000, type=int)
    options = arguments.parse_args()
    with closing(sqlite3.connect(DATABASE)) as db, db:
        db.execute("CREATE TABLE IF NOT EXISTS readings (id INTEGER PRIMARY KEY, payload TEXT NOT NULL)")
        db.execute("""CREATE TABLE IF NOT EXISTS bins (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            number INTEGER UNIQUE NOT NULL,
            address TEXT NOT NULL,
            lat REAL NOT NULL,
            lon REAL NOT NULL
        )""")
    with ThreadingHTTPServer(("127.0.0.1", options.port), Handler) as server:
        print(f"Dashboard: http://127.0.0.1:{options.port}", flush=True)
        server.serve_forever()
