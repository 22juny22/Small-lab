"""Losslessly normalize v1 graph records to the v2 reading interface contract."""

import copy
import json
from pathlib import Path
import sys


def migrate(data):
    result = copy.deepcopy(data)
    if result.get("schema_version") == "2.0":
        return result
    if result.get("schema_version") != "1.0":
        raise ValueError("Unsupported graph schema version")
    result["schema_version"] = "2.0"
    result["figure_registry"] = []
    result["inline_references"] = []
    for index, node in enumerate(result["nodes"]):
        node["source_order"] = {
            "sequence": index + 1, "source_id": node["source_locations"][0]["source_id"],
            "pdf_page": 0, "status": "unverified",
            "note": "Legacy stored order retained. Original source sequence requires review."}
        node["figure_reference_ids"] = []
        node["presentation"] = {
            "author_interpretation": [], "analytical_assessment": [],
            "author_limitations": [], "analyst_limitations": [], "tables": [],
            "legacy_unclassified": True}
    for item in result["edges"] + result["critical_thinking"]:
        item["figure_reference_ids"] = []
    result["source_verification"]["status"] = "unverified"
    result["source_verification"]["limitations"].append(
        "Legacy text preserved without splitting conditions or guessing authorship. "
        "Review source order, structured tables, figure references, and provenance before upgrading verification.")
    return result


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("Usage: python scripts/migrate.py OLD.json NEW.json")
    source, target = map(Path, sys.argv[1:])
    if source.resolve() == target.resolve():
        raise SystemExit("Migration output must differ from input")
    target.write_text(json.dumps(migrate(json.loads(source.read_text(encoding="utf-8-sig"))),
                                 ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
