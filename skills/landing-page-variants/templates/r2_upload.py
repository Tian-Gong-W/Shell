#!/usr/bin/env python3
"""Upload a binary file to R2 via Cloudflare API v4, using the stored
<CF_CONNECTOR> credential through the surrogate exchange.
Usage: r2_upload.py <local_path> <object_key> <content_type>
"""
import sys
import urllib.error
import urllib.request

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request, read_json_response

PROVIDER = "<CF_CONNECTOR>"
ACCOUNT_ID = "<CF_ACCOUNT_ID>"
BUCKET = "<R2_BUCKET>"
BASE = "https://api.cloudflare.com"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise RuntimeError("redirect refused, verify the endpoint")


def main(argv):
    local_path, key, content_type = argv[1], argv[2], argv[3]
    with open(local_path, "rb") as f:
        data = f.read()
    url = f"{BASE}/client/v4/accounts/{ACCOUNT_ID}/r2/buckets/{BUCKET}/objects/{key}"
    request = urllib.request.Request(url, data=data, method="PUT")
    request.add_header("Content-Type", content_type)
    request.add_header("Content-Length", str(len(data)))
    add_surrogate_to_request(request, PROVIDER, allowed_hosts=["api.cloudflare.com"])
    try:
        with urllib.request.build_opener(NoRedirect()).open(request, timeout=120) as response:
            print(response.read().decode("utf-8", "replace")[:500])
    except urllib.error.HTTPError as err:
        print(f"HTTP {err.code}: {err.read().decode('utf-8', 'replace')[:500]}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
