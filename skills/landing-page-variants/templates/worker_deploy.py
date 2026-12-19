#!/usr/bin/env python3
"""Deploy an ES-module Worker script via Cloudflare API v4 (multipart),
using the stored <CF_CONNECTOR> credential through the surrogate.
Usage: worker_deploy.py <script_name> <local_js_path>
"""
import json
import sys
import urllib.error
import urllib.request
import uuid

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request

PROVIDER = "<CF_CONNECTOR>"
ACCOUNT_ID = "<CF_ACCOUNT_ID>"
BASE = "https://api.cloudflare.com"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise RuntimeError("redirect refused, verify the endpoint")


def main(argv):
    script_name, local_path = argv[1], argv[2]
    with open(local_path, "rb") as f:
        script = f.read()
    metadata = json.dumps({
        "main_module": "worker.js",
        "compatibility_date": "2026-12-01",
    }).encode("utf-8")
    boundary = uuid.uuid4().hex
    body = b""
    body += f"--{boundary}\r\n".encode()
    body += b'Content-Disposition: form-data; name="metadata"\r\n'
    body += b"Content-Type: application/json\r\n\r\n"
    body += metadata + b"\r\n"
    body += f"--{boundary}\r\n".encode()
    body += b'Content-Disposition: form-data; name="worker.js"; filename="worker.js"\r\n'
    body += b"Content-Type: application/javascript+module\r\n\r\n"
    body += script + b"\r\n"
    body += f"--{boundary}--\r\n".encode()
    url = f"{BASE}/client/v4/accounts/{ACCOUNT_ID}/workers/scripts/{script_name}"
    request = urllib.request.Request(url, data=body, method="PUT")
    request.add_header("Content-Type", f"multipart/form-data; boundary={boundary}")
    request.add_header("Content-Length", str(len(body)))
    add_surrogate_to_request(request, PROVIDER, allowed_hosts=["api.cloudflare.com"])
    try:
        with urllib.request.build_opener(NoRedirect()).open(request, timeout=120) as response:
            print(response.read().decode("utf-8", "replace")[:800])
    except urllib.error.HTTPError as err:
        print(f"HTTP {err.code}: {err.read().decode('utf-8', 'replace')[:800]}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
