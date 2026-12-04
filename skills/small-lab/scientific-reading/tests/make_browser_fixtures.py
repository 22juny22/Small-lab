"""Build clearly synthetic browser fixtures outside the source repository."""

import copy
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from render import build


def variants():
    base = json.loads((ROOT / "tests/fixtures/graph.json").read_text(encoding="utf-8"))
    yield "standard", base
    hostile = copy.deepcopy(base)
    hostile["paper"]["title"] = '</script><img src=x onerror="alert(1)"> & literal text'
    hostile["nodes"][0]["detail"]["sample_and_conditions"] = '<script>window.injected=true</script> must stay literal'
    yield "hostile", hostile
    theory = copy.deepcopy(base)
    theory["paper"]["title"] = "Theory-only synthetic UI fixture"
    theory["nodes"] = theory["nodes"][4:]
    theory["edges"] = []
    theory["critical_thinking"] = []
    for key in ["experiment", "calculation", "simulation"]:
        theory["analysis_inventory"][key] = []
    theory["source_verification"]["checks"] = [
        c for c in theory["source_verification"]["checks"] if c["target"].startswith("A")]
    yield "theory", theory
    missing = copy.deepcopy(base)
    missing["paper"]["title"] = "Unavailable SI synthetic UI fixture"
    missing["source_verification"]["status"] = "unverified"
    missing["source_verification"]["sources"].append({
        "id": "supplement", "kind": "si", "name": "Unavailable synthetic SI",
        "status": "unavailable", "coverage": "Not inspected", "sha256": ""})
    missing["nodes"][4]["source_locations"] = [{
        "source_id": "supplement", "document": "si", "locator": "Figure S1",
        "status": "unavailable", "note": "Synthetic missing-source test."}]
    missing["source_verification"]["checks"][4]["status"] = "unavailable"
    missing["source_verification"]["limitations"].append("SI unavailable; A1 needs source review.")
    yield "missing-si", missing
    dense = copy.deepcopy(base)
    dense["paper"]["title"] = "Dense synthetic UI fixture — 36 nodes"
    dense["nodes"], dense["edges"], dense["critical_thinking"] = [], [], []
    for index in range(1, 25):
        node = copy.deepcopy(base["nodes"][4])
        node.update(id=f"A{index}", title=f"Synthetic Argument {index}")
        dense["nodes"].append(node)
    for index in range(1, 13):
        node = copy.deepcopy(base["nodes"][0])
        node.update(id=f"E{index}", title=f"Synthetic Experiment {index}")
        dense["nodes"].append(node)
        for target in [index, index + 12]:
            edge = copy.deepcopy(base["edges"][0])
            edge.update(id=f"R{len(dense['edges'])+1}", source=node["id"], target=f"A{target}")
            dense["edges"].append(edge)
    dense["analysis_inventory"] = {kind: [n["id"] for n in dense["nodes"] if n["type"] == kind]
                                   for kind in base["analysis_inventory"]}
    dense["argument_flow_groups"] = [{"label": f"Fixture group {index//6+1}",
                                      "node_ids": [f"A{i}" for i in range(index+1,index+7)]}
                                     for index in range(0,24,6)]
    dense["source_verification"]["checks"] = [
        {"target": item["id"], "status": "verified", "note": "Synthetic fixture only."}
        for item in dense["nodes"] + dense["edges"]]
    yield "dense", dense


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python tests/make_browser_fixtures.py OUTPUT_DIRECTORY")
    output = Path(sys.argv[1])
    for name, data in variants():
        build(data, output / f"{name}.html")
        print(name)
