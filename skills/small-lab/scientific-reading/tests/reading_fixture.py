"""Synthetic reader records, never a substitute for paper evidence."""

import base64
import json
from pathlib import Path
import struct
import sys
import zlib

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from migrate import migrate


def png(width=64, height=64):
    def chunk(kind, payload):
        return struct.pack(">I", len(payload)) + kind + payload + struct.pack(">I", zlib.crc32(kind + payload))
    rows = b"".join(b"\0" + bytes([45, 96, 135] if y < height / 2 else [40, 130, 105]) * width for y in range(height))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(rows)) + chunk(b"IEND", b"")


def fixture():
    old = json.loads((Path(__file__).parent / "fixtures/graph.json").read_text(encoding="utf-8"))
    data = migrate(old)
    data["figure_registry"] = [{
        "id": "main-F1", "label": "Figure 1", "kind": "figure", "source_id": "main", "document": "main",
        "pdf_page": 1, "printed_page": "1", "bbox": {"x": 0, "y": 0, "width": 64, "height": 64},
        "image": {"data_uri": "data:image/png;base64," + base64.b64encode(png()).decode(), "width": 64, "height": 64},
        "caption": "Synthetic UI test colors. No scientific data.", "extraction_status": "verified", "note": "Synthetic fixture only.",
        "panels": [{"id": "a", "bbox": {"x": 0, "y": 0, "width": 1, "height": .5}, "extraction_status": "verified"},
                   {"id": "b", "bbox": {"x": 0, "y": .5, "width": 1, "height": .5}, "extraction_status": "verified"}]}]
    data["inline_references"] = [
        {"id": "F1a", "label": "Figure 1a", "figure_id": "main-F1", "panel_ids": ["a"]},
        {"id": "F1b", "label": "Figure 1b", "figure_id": "main-F1", "panel_ids": ["b"]},
        {"id": "F1ab", "label": "Figure 1a–b", "figure_id": "main-F1", "panel_ids": ["a", "b"]}]
    node = data["nodes"][0]
    node["figure_reference_ids"] = ["F1a", "F1b", "F1ab"]
    node["presentation"]["legacy_unclassified"] = False
    node["detail"] = {"objective": "Test structured rendering.", "method": "Synthetic UI fixture."}
    node["presentation"]["tables"] = [{"id": "conditions", "title": "Fixture conditions", "role": "experimental_conditions", "section": "author_work",
        "columns": [{"label": "Parameter", "align": "left"}, {"label": "Value", "align": "right"}, {"label": "Unit", "align": "left"}],
        "rows": [{"values": ["Fixture input", "20", "test units"], "quantity_kind": "reported_setting", "reference_ids": ["F1a"], "source_locations": node["source_locations"]}]}]
    return data
