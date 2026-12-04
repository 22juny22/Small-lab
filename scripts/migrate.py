"""Normalize legacy drafts to the current v1 reader, preserving IDs and source records."""

import copy
import json
from pathlib import Path
import sys


def normalize_dimensions(data):
    nodes = {node['id']:node for node in data['nodes']}
    for edge in data['edges']:
        relation = edge['relation_type']; dependency = relation == 'dependency'
        origin = 'not_applicable' if dependency else {'experiment':'experiment',
          'calculation':'calculation','simulation':'simulation'}.get(nodes[edge['source']]['type'],'literature')
        defaults = {'evidence_origin':origin, 'evidence_type':'not_applicable' if dependency else 'not_assessed',
          'directness':'not_applicable' if dependency else 'direct' if relation=='direct_support' else 'indirect',
          'logical_relation':{'dependency':'depends_on','limits':'limits','refutes':'refutes'}.get(relation,'supports'),
          'evidence_sufficiency':'not_applicable' if dependency else 'not_assessed',
          'warrant':edge['explanation'], 'assumptions':[], 'alternative_explanations':[],
          'sufficiency_reason':'Not independently assessed. No sufficiency judgment inferred from the old relation label.',
          'assessment_attribution':'analyst','assessment_status':'unreviewed',
          'assessment_note':'Imported legacy rationale. Review evidence type, directness, assumptions and sufficiency against the sources.'}
        for key,value in defaults.items():edge.setdefault(key,value)


def migrate(data):
    result = copy.deepcopy(data)
    if result.get("schema_version") in {"1.0", "2.0"} and 'figure_registry' in result:
        result['schema_version'] = '1.0'
        normalize_dimensions(result)
        return result
    if result.get("schema_version") != "1.0":
        raise ValueError("Unsupported graph schema version")
    result["schema_version"] = "1.0"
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
    normalize_dimensions(result)
    return result


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("Usage: python scripts/migrate.py OLD.json NEW.json")
    source, target = map(Path, sys.argv[1:])
    if source.resolve() == target.resolve():
        raise SystemExit("Migration output must differ from input")
    target.write_text(json.dumps(migrate(json.loads(source.read_text(encoding="utf-8-sig"))),
                                 ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
