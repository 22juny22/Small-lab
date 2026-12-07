"""Extract explicitly selected slide evidence without cropping or changing bytes.

This does not infer experiment dates, render charts or upload to Notion.
"""
import argparse
import hashlib
import json
import posixpath
from pathlib import Path
import xml.etree.ElementTree as ET
from zipfile import ZipFile


def digest(data):
    return hashlib.sha256(data).hexdigest()


def extract(source, destination, slides):
    source = Path(source)
    destination = Path(destination)
    destination.mkdir(parents=True, exist_ok=False)
    manifest = {"source_file": str(source.resolve()), "source_sha256": digest(source.read_bytes()),
                "date_inferred": False, "visual_axis_preservation_verified": False,
                "notion_upload_performed": False, "slides": []}
    with ZipFile(source) as archive:
        names = set(archive.namelist())
        for number in sorted(set(slides)):
            slide_name = f"ppt/slides/slide{number}.xml"
            if slide_name not in names:
                raise ValueError(f"Slide {number} missing")
            root = ET.fromstring(archive.read(slide_name))
            text = [n.text for n in root.iter() if n.tag.endswith("}t") and n.text]
            row = {"slide_number": number, "text": text, "media": [], "charts": [], "external_relationships_skipped": 0}
            relationships = f"ppt/slides/_rels/slide{number}.xml.rels"
            if relationships in names:
                for rel in ET.fromstring(archive.read(relationships)):
                    if rel.attrib.get("TargetMode") == "External":
                        row["external_relationships_skipped"] += 1
                        continue
                    kind = rel.attrib.get("Type", "").rsplit("/", 1)[-1]
                    if kind not in ("image", "chart"):
                        continue
                    target = posixpath.normpath(posixpath.join("ppt/slides", rel.attrib["Target"]))
                    if not target.startswith(("ppt/media/", "ppt/charts/")) or target not in names:
                        raise ValueError("Unsafe or unresolved media relationship")
                    info = archive.getinfo(target)
                    if info.file_size > 100 * 1024 * 1024:
                        raise ValueError("Media exceeds extraction limit")
                    data = archive.read(target)
                    identity = digest(data)
                    filename = identity + Path(target).suffix
                    output = destination / filename
                    if not output.exists():
                        output.write_bytes(data)
                    row["media" if kind == "image" else "charts"].append(
                        {"source_part": target, "relationship_id": rel.attrib["Id"],
                         "file": filename, "sha256": identity, "size_bytes": len(data),
                         "bytes_preserved": True, "chart_rendered": False})
            manifest["slides"].append(row)
    (destination / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    return manifest


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source")
    parser.add_argument("--out", required=True)
    parser.add_argument("--slides", required=True, help="Explicit relevant slide numbers, e.g. 2,5,6")
    args = parser.parse_args()
    selected = [int(value) for value in args.slides.split(",")]
    if not selected or any(number < 1 for number in selected):
        parser.error("Positive slide numbers required")
    result = extract(args.source, args.out, selected)
    print(json.dumps({"slides": len(result["slides"]), "manifest": str(Path(args.out) / "manifest.json")}))
