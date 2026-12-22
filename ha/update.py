"""Fetches the latest version of the dashboard from GitHub into /config/www.

Runs in Home Assistant (see calm_dashboard.yaml). Uses nothing but the Python standard library.
Using your own fork? Then change REPO.
The version file is switched last, so if something goes wrong halfway, the old version keeps working.
The messages are in Dutch, because Home Assistant shows them to the user.
"""
import hashlib
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

REPO = "Waylikemark/dashboard-HA"
BRANCH = "ha"
HERE = Path(__file__).resolve().parent
TARGET = Path(os.environ.get("CALM_TARGET", HERE.parent / "www"))
API = os.environ.get("CALM_API", "https://api.github.com")
LOADER = "calm-dashboard.js"
VERSION = "calm-dashboard-version.txt"
EXTRAS = "calm-dashboard-files.txt"  # names of files that the dashboard only loads when it needs them
EXTRA_NAME = re.compile(r"calm-dashboard-(?!app-)[a-z]+-([0-9a-f]{8})\.js")


def fetch(name):
    request = urllib.request.Request(
        f"{API}/repos/{REPO}/contents/{name}?ref={BRANCH}",
        headers={"Accept": "application/vnd.github.raw+json", "User-Agent": "calm-dashboard"},
    )
    # A connection sometimes hangs: try three times. Short, because Home Assistant stops a command after 60 seconds.
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=8) as response:
                return response.read()
        except urllib.error.HTTPError:
            raise  # a clear answer from GitHub: trying again does not help
        except OSError:
            if attempt == 2:
                raise
            time.sleep(1)


def write(name, content):
    """Write the whole file first and only then swap it in: never a half file."""
    temporary = TARGET / f".{name}.new"
    temporary.write_bytes(content)
    os.replace(temporary, TARGET / name)


def checked(content, code, what):
    """The name of a file contains the start of its checksum."""
    if hashlib.sha256(content).hexdigest()[:8] != code:
        raise ValueError(f"{what} kwam beschadigd binnen")
    return content


def update_extras():
    """Fetch the extra files that are not there yet, and remove the ones no longer used. Returns whether anything was fetched."""
    try:
        names = fetch(EXTRAS).decode().split()
    except urllib.error.HTTPError as error:
        if error.code != 404:
            raise
        return False  # a version without extra files
    matches = [EXTRA_NAME.fullmatch(name) for name in names]
    if not all(matches):
        raise ValueError("onverwachte bestandsnaam van GitHub")
    TARGET.mkdir(exist_ok=True)
    missing = [m for m in matches if not (TARGET / m[0]).exists()]
    for m in missing:
        write(m[0], checked(fetch(m[0]), m[1], "een extra bestand"))
    for old in TARGET.glob("calm-dashboard-*-*.js"):
        if EXTRA_NAME.fullmatch(old.name) and old.name not in names:
            old.unlink()
    return bool(missing)


def update():
    version = fetch(VERSION).decode().strip()
    match = re.fullmatch(r"\d+\.\d+\.\d+-([0-9a-f]{8})", version)
    if not match:
        raise ValueError("onverwacht versienummer van GitHub")
    app = f"calm-dashboard-app-{version}.js"
    previous = (TARGET / VERSION).read_text().strip() if (TARGET / VERSION).exists() else None
    if previous == version and (TARGET / app).exists() and (TARGET / LOADER).exists():
        return f"Bijgewerkt: {version}" if update_extras() else f"Al bij: {version}"

    content = checked(fetch(app), match[1], "het dashboard")
    loader = fetch(LOADER)
    TARGET.mkdir(exist_ok=True)
    update_extras()  # before the version changes, so the new dashboard never looks for a file that is not there
    write(app, content)
    if not (TARGET / LOADER).exists() or (TARGET / LOADER).read_bytes() != loader:
        write(LOADER, loader)
    write(VERSION, version.encode() + b"\n")
    # The previous version stays for screens that are still open; older ones are removed.
    for old in TARGET.glob("calm-dashboard-app-*.js"):
        if old.name not in (app, f"calm-dashboard-app-{previous}.js"):
            old.unlink()
    return f"Bijgewerkt: {version}"


try:
    print(update())
except urllib.error.HTTPError as error:
    reasons = {403: "te veel verzoeken, probeer het over een uur nog eens", 429: "te veel verzoeken, probeer het later nog eens",
               404: "niet gevonden: is er al gebouwd op GitHub?"}
    sys.exit(f"GitHub gaf fout {error.code}: {reasons.get(error.code, error.reason)}")
except (OSError, ValueError) as error:
    sys.exit(f"Bijwerken mislukt: {error}")
