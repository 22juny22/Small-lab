#!/usr/bin/env python3
"""Validate semantic graph data and render an offline DeepRead HTML file."""

import argparse
import hashlib
import html
import json
import os
from pathlib import Path
import re
import tempfile
import base64
import binascii
import math

from migrate import migrate
from optimize_assets import referenced_assets

ROOT = Path(__file__).resolve().parents[1]


def check_schema(value, rule, path, definitions):
    """Validate the small JSON Schema vocabulary used by the bundled contract."""
    if "$ref" in rule:
        rule = definitions[rule["$ref"].split("/")[-1]]
    types = {"object": dict, "array": list, "string": str, "integer": int,
             "number": (int, float), "boolean": bool}
    if "type" in rule and (not isinstance(value, types[rule["type"]]) or
                           rule["type"] in {"integer", "number"} and isinstance(value, bool)):
        raise ValueError(f"{path}: expected {rule['type']}")
    if "enum" in rule and value not in rule["enum"]:
        raise ValueError(f"{path}: invalid value {value!r}")
    if isinstance(value, dict):
        for key in rule.get("required", []):
            if key not in value:
                raise ValueError(f"{path}: missing {key}")
        properties = rule.get("properties", {})
        for key, child in value.items():
            if key in properties:
                check_schema(child, properties[key], f"{path}.{key}", definitions)
            elif rule.get("additionalProperties") is False:
                raise ValueError(f"{path}: unknown field {key}")
    if isinstance(value, list):
        if len(value) < rule.get("minItems", 0):
            raise ValueError(f"{path}: too few items")
        if rule.get("uniqueItems") and len({json.dumps(v, sort_keys=True) for v in value}) != len(value):
            raise ValueError(f"{path}: duplicate items")
        for index, child in enumerate(value):
            check_schema(child, rule.get("items", {}), f"{path}[{index}]", definitions)
    if isinstance(value, str):
        if len(value.strip()) < rule.get("minLength", 0):
            raise ValueError(f"{path}: empty text")
        if "pattern" in rule and not re.fullmatch(rule["pattern"], value):
            raise ValueError(f"{path}: invalid format")


def validate(data):
    version = data.get("schema_version")
    modern = "figure_registry" in data
    schema_name = "graph.schema.json" if modern else "graph-v1.schema.json"
    schema = json.loads((ROOT / "assets" / schema_name).read_text(encoding="utf-8"))
    check_schema(data, schema, "graph", schema["$defs"])
    nodes = {node["id"]: node for node in data["nodes"]}
    edges = {edge["id"]: edge for edge in data["edges"]}
    issues = {item["id"]: item for item in data["critical_thinking"]}
    sources = {item["id"]: item for item in data["source_verification"]["sources"]}
    for label, items, indexed in [("node", data["nodes"], nodes),
                                  ("edge", data["edges"], edges),
                                  ("critical thinking", data["critical_thinking"], issues),
                                  ("source", data["source_verification"]["sources"], sources)]:
        if len(items) != len(indexed):
            raise ValueError(f"duplicate {label} ID")
    for node in nodes.values():
        prefix = {"argument": "A", "experiment": "E", "calculation": "C", "simulation": "S"}[node["type"]]
        if not re.fullmatch(prefix + r"[1-9][0-9]*", node["id"]):
            raise ValueError(f"{node['id']}: ID/type mismatch")
        fields = ["core_claim", "explanation", "supporting_evidence", "claim_kind"] if prefix == "A" else [
            "objective", "method", "sample_and_conditions", "independent_variables",
            "measured_observables", "derived_quantities"]
        required_fields = fields if not modern or node.get("presentation", {}).get("legacy_unclassified") else (
            fields if prefix == "A" else ["objective", "method"])
        for key in required_fields:
            if key not in node["detail"]:
                raise ValueError(f"{node['id']}: missing detail.{key}")
        if not set(node["detail"]) <= set(fields) or (not modern and set(node["detail"]) != set(fields)):
            raise ValueError(f"{node['id']}: detail fields do not match its node type")
        if prefix == "A" and node["detail"]["claim_kind"] not in ["result", "theoretical", "hypothesis", "outlook"]:
            raise ValueError(f"{node['id']}: invalid claim kind")
    for kind, ids in data["analysis_inventory"].items():
        actual = [n["id"] for n in data["nodes"] if n["type"] == kind]
        if ids != actual:
            raise ValueError(f"inventory mismatch for {kind}")
        numbers = [int(i[1:]) for i in ids]
        if numbers != sorted(numbers):
            raise ValueError(f"{kind}: preserve ascending analysis order")
    if not data["analysis_inventory"]["argument"]:
        raise ValueError("at least one Argument is required")
    signatures = set()
    for edge in edges.values():
        source, target = edge["source"], edge["target"]
        if source not in nodes or target not in nodes or source == target:
            raise ValueError(f"{edge['id']}: invalid endpoints")
        signature = (source, target, edge["relation_type"])
        if signature in signatures:
            raise ValueError(f"{edge['id']}: duplicate relation")
        signatures.add(signature)
        if modern and 'logical_relation' in edge:
            expected = {'dependency':'depends_on','refutes':'refutes','limits':'limits'}.get(edge['relation_type'],'supports')
            if edge['logical_relation'] != expected:
                raise ValueError('Logical relation conflicts with compatibility relation')
            dependency = expected == 'depends_on'
            for key in ['evidence_origin','directness','evidence_type','evidence_sufficiency']:
                if key in edge and dependency != (edge[key] == 'not_applicable'):
                    raise ValueError('Only dependencies use not-applicable evidence dimensions')
            if edge.get('directness') == 'direct' and any(loc['status'] != 'verified' for loc in edge['evidence_locations']):
                raise ValueError('Direct evidence requires inspected source locations')
            if edge.get('evidence_sufficiency') in ['sufficient','partial','insufficient'] and not edge.get('sufficiency_reason','').strip():
                raise ValueError('Sufficiency judgment requires an analyst rationale')
        if nodes[target]["type"] != "argument":
            raise ValueError(f"{edge['id']}: target must be an Argument")
        if (edge["relation_type"] == "dependency") != (nodes[source]["type"] == "argument"):
            raise ValueError(f"{edge['id']}: Argument links must be logical dependencies")
        if edge["relation_type"] == "direct_support" and edge["evidence_classification"] != "source_facts":
            raise ValueError(f"{edge['id']}: direct evidence must be classified as source facts")
        if not modern and edge["relation_type"] == "direct_support" and nodes[source]["type"] != "experiment":
            raise ValueError(f"{edge['id']}: computations require model_inference or indirect_support")
        if edge["relation_type"] == "direct_support" and any(
                location["status"] != "verified" for location in edge["evidence_locations"]):
            raise ValueError(f"{edge['id']}: direct evidence requires inspected source locations")
    visiting, visited = set(), set()

    def visit(node_id):
        if node_id in visiting:
            raise ValueError("cyclic Argument dependency")
        if node_id in visited:
            return
        visiting.add(node_id)
        for edge in edges.values():
            if edge["relation_type"] == "dependency" and edge["source"] == node_id:
                visit(edge["target"])
        visiting.remove(node_id)
        visited.add(node_id)

    for node_id in nodes:
        visit(node_id)
    grouped = set()
    argument_ids = data["analysis_inventory"]["argument"]
    for group in data["argument_flow_groups"]:
        if any(n not in nodes or nodes[n]["type"] != "argument" for n in group["node_ids"]):
            raise ValueError("flow group refers to an unknown/non-Argument node")
        indices = [argument_ids.index(n) for n in group["node_ids"]]
        if indices != list(range(min(indices), max(indices) + 1)) or grouped.intersection(group["node_ids"]):
            raise ValueError("flow groups must be non-overlapping consecutive Argument ranges")
        grouped.update(group["node_ids"])
    for item in issues.values():
        if any(n not in nodes for n in item["related_nodes"]):
            raise ValueError(f"{item['id']}: unknown related node")
    checked_targets = set()
    for item in data["source_verification"]["checks"]:
        if item["target"] not in nodes.keys() | edges.keys() | issues.keys():
            raise ValueError("verification check has an unknown target")
        checked_targets.add(item["target"])
    if checked_targets != nodes.keys() | edges.keys() | issues.keys():
        raise ValueError("every node, edge, and Critical Thinking item needs a source review record")

    def locations(value):
        if isinstance(value, dict):
            if "source_id" in value and "locator" in value:
                source = sources.get(value["source_id"])
                if not source or source["kind"] != value["document"]:
                    raise ValueError("source locator has an unknown or mismatched document")
                if value["status"] == "verified" and source["status"] != "verified":
                    raise ValueError("a verified locator requires an inspected source")
            for child in value.values():
                locations(child)
        elif isinstance(value, list):
            for child in value:
                locations(child)

    locations(data)
    if data["source_verification"]["status"] == "verified":
        statuses = []

        def collect(value):
            if isinstance(value, dict):
                if "status" in value:
                    statuses.append(value["status"])
                for child in value.values():
                    collect(child)
            elif isinstance(value, list):
                for child in value:
                    collect(child)

        collect(data)
        if any(status != "verified" for status in statuses):
            raise ValueError("verified overall status conflicts with unresolved source checks")
    if modern:
        validate_reading_data(data, sources)
    return data


def validate_reading_data(data, sources):
    figures = {item["id"]: item for item in data["figure_registry"]}
    refs = {item["id"]: item for item in data["inline_references"]}
    if len(figures) != len(data["figure_registry"]) or len(refs) != len(data["inline_references"]):
        raise ValueError("Duplicate Figure or inline reference ID")
    for figure in figures.values():
        if figure["source_id"] not in sources or sources[figure["source_id"]]["kind"] != figure["document"]:
            raise ValueError("Figure source identity mismatch")
        if figure["pdf_page"] < 1:
            raise ValueError("Figure PDF pages are one-based")
        box = figure["bbox"]
        if any(not math.isfinite(v) for v in box.values()) or min(box["x"], box["y"]) < 0 or min(box["width"], box["height"]) <= 0:
            raise ValueError("Invalid Figure bounding box")
        image = figure["image"]
        uri = image["data_uri"]
        if uri:
            match = re.fullmatch(r"data:image/(png|jpeg);base64,([A-Za-z0-9+/=]+)", uri)
            if not match:
                raise ValueError("Only embedded PNG/JPEG figure images are supported")
            try:
                raw = base64.b64decode(match[2], validate=True)
            except binascii.Error as error:
                raise ValueError("Invalid image encoding") from error
            signature = b"\x89PNG\r\n\x1a\n" if match[1] == "png" else b"\xff\xd8\xff"
            if not raw.startswith(signature) or min(image["width"], image["height"]) < 1:
                raise ValueError("Image signature or dimensions invalid")
        elif figure["extraction_status"] == "verified":
            raise ValueError("A verified Figure needs an original image asset")
        if data["source_verification"]["status"] == "verified" and figure["extraction_status"] != "verified":
            raise ValueError("Verified report contains an unverified Figure")
        panel_ids = set()
        for panel in figure["panels"]:
            b = panel["bbox"]
            if panel["id"] in panel_ids or min(b.values()) < 0 or min(b["width"], b["height"]) <= 0 or b["x"] + b["width"] > 1.000001 or b["y"] + b["height"] > 1.000001:
                raise ValueError("Invalid or duplicate normalized panel bounds")
            panel_ids.add(panel["id"])
    for ref in refs.values():
        figure = figures.get(ref["figure_id"])
        if not figure or not set(ref["panel_ids"]) <= {p["id"] for p in figure["panels"]}:
            raise ValueError("Inline reference points to an unknown Figure/panel")
    sequence = []
    table_ids = set()
    for node in data["nodes"]:
        order = node["source_order"]
        if order["source_id"] not in sources or order["sequence"] < 1 or order["pdf_page"] < 0:
            raise ValueError("Invalid source-order metadata")
        if node["type"] != "argument":
            sequence.append(order["sequence"])
        for table in node["presentation"]["tables"]:
            if table["id"] in table_ids:
                raise ValueError("Duplicate structured table ID")
            table_ids.add(table["id"])
            if not table["columns"]:
                raise ValueError("Table needs columns")
            for row in table["rows"]:
                if len(row["values"]) != len(table["columns"]):
                    raise ValueError("Table row/column count mismatch")
        span_ends = {}
        for span in sorted(node.get("reference_spans", []), key=lambda span: (span["field"], span["start"])):
            field_parts = span["field"].split(".")
            value = node["detail"].get(field_parts[0])
            if len(field_parts) == 2 and isinstance(value, list) and field_parts[1].isdigit():
                index = int(field_parts[1])
                value = value[index] if index < len(value) else None
            if not isinstance(value, str) or not 0 <= span["start"] < span["end"] <= len(value) or span["start"] < span_ends.get(span["field"], 0):
                raise ValueError("Invalid or overlapping structured reference span")
            span_ends[span["field"]] = span["end"]
    if len(sequence) != len(set(sequence)):
        raise ValueError("Evidence source-order values must be unique")
    ordered = sorted((n for n in data["nodes"] if n["type"] != "argument"), key=lambda n: n["source_order"]["sequence"])
    for kind in ["experiment", "calculation", "simulation"]:
        ids = [int(n["id"][1:]) for n in ordered if n["type"] == kind]
        if ids != sorted(ids):
            raise ValueError("Source order conflicts with existing IDs. Review metadata, never silently renumber.")

    def reference_ids(value):
        if isinstance(value, dict):
            for key, child in value.items():
                ids = [child] if key == "reference_id" else child if key in {"reference_ids", "figure_reference_ids"} else []
                if any(ref not in refs for ref in ids):
                    raise ValueError("Unknown structured Figure reference")
                reference_ids(child)
        elif isinstance(value, list):
            for child in value:
                reference_ids(child)

    reference_ids(data)


def build(data, output, keep_all_figures=False):
    validate(data)
    data = referenced_assets(migrate(data), keep_all_figures)
    validate(data)
    template = (ROOT / "assets/deepread-template.html").read_text(encoding="utf-8")
    template = template.replace("__READING_CSS__", (ROOT / "assets/reading-ui.css").read_text(encoding="utf-8"))
    template = template.replace("__READING_JS__", (ROOT / "assets/reading-ui.js").read_text(encoding="utf-8"))
    payload = json.dumps(data, ensure_ascii=False, allow_nan=False)
    for char, replacement in [("&", "\\u0026"), ("<", "\\u003c"), (">", "\\u003e"),
                              ("\u2028", "\\u2028"), ("\u2029", "\\u2029")]:
        payload = payload.replace(char, replacement)
    page = template.replace("__GRAPH_JSON__", payload).replace("__PAPER_TITLE__", html.escape(data["paper"]["title"], quote=True))
    output = Path(output)
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=output.parent, delete=False) as handle:
        handle.write(page)
        temporary = handle.name
    try:
        os.replace(temporary, output)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)
    return hashlib.sha256(page.encode("utf-8")).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("graph", type=Path)
    parser.add_argument("-o", "--output", type=Path)
    parser.add_argument("--validate", action="store_true")
    parser.add_argument("--all-figures", action="store_true", help="Retain unreferenced Figure assets")
    args = parser.parse_args()
    try:
        data = json.loads(args.graph.read_text(encoding="utf-8-sig"))
        validate(data)
        if not args.validate:
            if not args.output:
                parser.error("--output is required unless --validate is used")
            if args.output.resolve() == args.graph.resolve():
                parser.error("output must differ from graph input")
            digest = build(data, args.output, args.all_figures)
            print(f"Rendered {args.output} (SHA-256 {digest})")
        print("Structural validation passed. Source fidelity still requires the recorded source review.")
    except (ValueError, OSError, KeyError, TypeError) as error:
        parser.exit(1, f"Validation failed: {error}\n")


if __name__ == "__main__":
    main()
