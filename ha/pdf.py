"""Fetches a pdf of the FIA for the dashboard and prints it as base64.

Runs in Home Assistant (see calm_dashboard.yaml). Needed because a browser may not read files of another site, and an iPhone only shows
the first page of a pdf that is embedded in a page. Only fetches from fia.com, so it cannot be used to reach anything else.
Uses nothing but the Python standard library. The messages are in Dutch, because the dashboard can show them to the user.
"""
import base64
import sys
import urllib.error
import urllib.parse
import urllib.request

HOSTS = ("fia.com", "www.fia.com")
MAX_BYTES = 20 * 1024 * 1024


def checked(url):
    parts = urllib.parse.urlsplit(url)
    if parts.scheme != "https" or parts.netloc.lower() not in HOSTS or not parts.path.lower().endswith(".pdf"):
        raise ValueError("alleen pdf's van fia.com")
    # Spaces and accents in the name of a file: as a browser would send them. What is already encoded stays that way.
    return urllib.parse.urlunsplit(("https", parts.netloc, urllib.parse.quote(parts.path, safe="/%"), urllib.parse.quote(parts.query, safe="=&%"), ""))


class SameSite(urllib.request.HTTPRedirectHandler):
    """A redirect may not lead away from the FIA either."""

    def redirect_request(self, request, response, code, message, headers, new_url):
        return super().redirect_request(request, response, code, message, headers, checked(new_url))


def fetch(url, opener=None):
    opener = opener or urllib.request.build_opener(SameSite)
    request = urllib.request.Request(checked(url), headers={"User-Agent": "Mozilla/5.0 (compatible; calm-dashboard)", "Accept": "application/pdf"})
    with opener.open(request, timeout=20) as response:
        content = response.read(MAX_BYTES + 1)
    if len(content) > MAX_BYTES:
        raise ValueError("de pdf is te groot")
    if b"%PDF-" not in content[:1024]:
        raise ValueError("de FIA gaf geen pdf terug")
    return content


if __name__ == "__main__":
    try:
        if len(sys.argv) != 2:
            raise ValueError("geef precies één adres op")
        print(base64.b64encode(fetch(sys.argv[1])).decode())
    except urllib.error.HTTPError as error:
        sys.exit(f"De FIA gaf fout {error.code}")
    except (OSError, ValueError) as error:
        sys.exit(f"Ophalen mislukt: {error}")
