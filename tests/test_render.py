"""Regression checks for graph validation, stable data, and safe packaging."""

import copy
import json
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from render import build, validate
from migrate import migrate
from verify_html import Page, verify


class RendererTests(unittest.TestCase):
    def setUp(self):
        self.data = json.loads((ROOT / "tests/fixtures/graph.json").read_text(encoding="utf-8"))

    def rejects(self, change):
        change(self.data)
        with self.assertRaises(ValueError):
            validate(self.data)

    def test_valid_many_to_many(self):
        validate(self.data)

    def test_duplicate_node(self):
        self.rejects(lambda d: d["nodes"].append(copy.deepcopy(d["nodes"][0])))

    def test_unknown_endpoint(self):
        self.rejects(lambda d: d["edges"][0].update(target="A999"))

    def test_self_edge(self):
        self.rejects(lambda d: d["edges"][0].update(target="E1"))

    def test_id_type_mismatch(self):
        self.rejects(lambda d: d["nodes"][0].update(id="S8"))

    def test_missing_experiment_conditions(self):
        self.rejects(lambda d: d["nodes"][0]["detail"].pop("sample_and_conditions"))

    def test_missing_argument_explanation(self):
        self.rejects(lambda d: d["nodes"][4]["detail"].pop("explanation"))

    def test_inventory_omission(self):
        self.rejects(lambda d: d["analysis_inventory"]["argument"].pop())

    def test_unverified_overall_claim(self):
        self.rejects(lambda d: d["source_verification"]["checks"][0].update(status="unverified"))

    def test_unknown_source(self):
        self.rejects(lambda d: d["edges"][0]["evidence_locations"][0].update(source_id="missing"))

    def test_main_si_mismatch(self):
        self.rejects(lambda d: d["nodes"][0]["source_locations"][0].update(document="si"))

    def test_missing_edge_source_location(self):
        self.rejects(lambda d: d["edges"][0].update(evidence_locations=[]))

    def test_missing_review_record(self):
        self.rejects(lambda d: d["source_verification"]["checks"].pop())

    def test_direct_computational_evidence_rejected(self):
        self.rejects(lambda d: d["edges"][3].update(relation_type="direct_support", evidence_classification="source_facts"))

    def test_uninspected_direct_evidence(self):
        self.rejects(lambda d: d["edges"][0]["evidence_locations"][0].update(status="unavailable"))

    def test_wrong_detail_type(self):
        self.rejects(lambda d: d["nodes"][4]["detail"].update(method="Misplaced experiment method"))

    def test_dependency_cycle(self):
        edge = copy.deepcopy(self.data["edges"][-1])
        edge.update(id="R9", source="A2", target="A1")
        self.data["edges"].append(edge)
        with self.assertRaisesRegex(ValueError, "cyclic"):
            validate(self.data)

    def test_unknown_critical_thinking_node(self):
        self.rejects(lambda d: d["critical_thinking"][0].update(related_nodes=["E900"]))

    def test_unknown_field(self):
        self.rejects(lambda d: d.update(unused="x"))

    def test_overlapping_groups(self):
        self.rejects(lambda d: d["argument_flow_groups"][1]["node_ids"].insert(0, "A2"))

    def test_nonconsecutive_group(self):
        self.rejects(lambda d: d["argument_flow_groups"].__setitem__(0, {"label": "Bad", "node_ids": ["A1", "A3"]}))

    def test_all_browser_fixture_variants(self):
        from make_browser_fixtures import variants
        with tempfile.TemporaryDirectory() as folder:
            for name, data in variants():
                with self.subTest(name=name):
                    path = Path(folder) / f"{name}.html"
                    build(data, path)
                    verify(path)

    def test_unverified_report_can_render_with_disclosure(self):
        self.data["source_verification"]["status"] = "unverified"
        self.data["source_verification"]["checks"][0]["status"] = "unverified"
        validate(self.data)

    def test_theoretical_paper_without_experiments(self):
        self.data["nodes"] = self.data["nodes"][4:]
        self.data["edges"] = []
        for key in ["experiment", "calculation", "simulation"]:
            self.data["analysis_inventory"][key] = []
        self.data["critical_thinking"] = []
        self.data["source_verification"]["checks"] = [
            c for c in self.data["source_verification"]["checks"] if c["target"].startswith("A")]
        validate(self.data)

    def test_build_and_safe_round_trip(self):
        malicious = '</script><img src=x onerror="alert(1)"> & <b>literal</b>\u2028'
        self.data["paper"]["title"] = malicious
        self.data["nodes"][0]["detail"]["sample_and_conditions"] = malicious
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "reader.html"
            original = copy.deepcopy(self.data)
            first = build(self.data, path)
            self.assertEqual(first, build(self.data, path))
            self.assertEqual(original, self.data)
            page = Page()
            page.feed(path.read_text(encoding="utf-8"))
            payload = next(code for attrs, code in page.scripts if attrs.get("id") == "graph-data")
            self.assertNotIn("<", payload)
            self.assertEqual(json.loads(payload), migrate(self.data))
            verify(path)

    def test_reject_before_overwriting_output(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "reader.html"
            path.write_text("existing", encoding="utf-8")
            self.data["edges"][0]["target"] = "absent"
            with self.assertRaises(ValueError):
                build(self.data, path)
            self.assertEqual(path.read_text(encoding="utf-8"), "existing")

    def test_source_code_strings_are_not_treated_as_resources(self):
        self.data["nodes"][0]["detail"]["method"] = "Literal @import and url(https://example.invalid/) in a source."
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "reader.html"
            build(self.data, path)
            verify(path)


if __name__ == "__main__":
    unittest.main()
