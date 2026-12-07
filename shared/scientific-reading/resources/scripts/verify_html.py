#!/usr/bin/env python3
"""Check packaged data, offline assets, and JavaScript syntax; not visual behavior."""

import argparse
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

from render import validate


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.scripts = []
        self.capture = None
        self.styles = []
        self.style = None
        self.errors = []
        self.policy = ""

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag == "meta" and attrs.get("http-equiv", "").lower() == "content-security-policy":
            self.policy = attrs.get("content", "")
        if tag in {"iframe", "object", "embed", "base", "form", "link", "image", "use"}:
            self.errors.append(f"unexpected resource/container tag: {tag}")
        if any(key.lower().startswith("on") for key in attrs):
            self.errors.append("inline event attribute")
        if "src" in attrs and not (tag == "img" and re.fullmatch(
                r"data:image/(?:png|jpeg);base64,[A-Za-z0-9+/=]+", attrs["src"])):
            self.errors.append("external or unresolved asset")
        if tag == "script":
            self.capture = [attrs, ""]
        if tag == "style":
            self.style = ""

    def handle_data(self, content):
        if self.capture is not None:
            self.capture[1] += content
        if self.style is not None:
            self.style += content

    def handle_endtag(self, tag):
        if tag == "script" and self.capture is not None:
            self.scripts.append(self.capture)
            self.capture = None
        if tag == "style" and self.style is not None:
            self.styles.append(self.style)
            self.style = None


def verify(path):
    page = Page()
    content = Path(path).read_text(encoding="utf-8")
    page.feed(content)
    if len(set(page.ids)) != len(page.ids):
        page.errors.append("duplicate HTML IDs")
    if not {"graph", "scene", "panel", "tooltip", "critical-thinking", "graph-data"} <= set(page.ids):
        page.errors.append("missing reader elements")
    if "__GRAPH_JSON__" in content or "__PAPER_TITLE__" in content:
        page.errors.append("unreplaced template token")
    if "connect-src 'none'" not in page.policy or "default-src 'none'" not in page.policy:
        page.errors.append("missing offline content security policy")
    payloads = [code for attrs, code in page.scripts if attrs.get("id") == "graph-data"]
    if len(payloads) != 1:
        page.errors.append("expected one graph data block")
    else:
        validate(json.loads(payloads[0]))
    code = "\n".join(code for attrs, code in page.scripts if attrs.get("type", "") != "application/json")
    if re.search(r"\b(?:fetch|WebSocket|EventSource|XMLHttpRequest|importScripts)\s*\(|\bimport\s*\(", code):
        page.errors.append("runtime network API")
    if re.search(r"@import|url\(\s*['\"]?(?:https?:|//)", "\n".join(page.styles)):
        page.errors.append("remote CSS resource")
    if "innerHTML" in code or "document.write" in code or re.search(r"\beval\s*\(", code):
        page.errors.append("unsafe text insertion")
    node = shutil.which("node")
    if node is None:
        raise RuntimeError("JavaScript syntax check unrun: Node.js is unavailable")
    with tempfile.TemporaryDirectory() as folder:
        script = Path(folder) / "inline.js"
        script.write_text(code, encoding="utf-8")
        result = subprocess.run([node, "--check", str(script)], capture_output=True, text=True)
        if result.returncode:
            page.errors.append(result.stderr)
    if page.errors:
        raise ValueError("; ".join(page.errors))
    return True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("html", type=Path)
    args = parser.parse_args()
    try:
        verify(args.html)
    except (ValueError, OSError, RuntimeError) as error:
        parser.exit(1, str(error) + "\n")
    print("Static packaging and JavaScript syntax passed. Browser and source review are separate checks.")


if __name__ == "__main__":
    main()
