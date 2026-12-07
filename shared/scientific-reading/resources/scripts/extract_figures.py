"""Render verified original PDF regions with local Poppler, preserving vector/text layers."""

import argparse
import base64
import copy
import hashlib
import json
from pathlib import Path
import re
import shutil
import struct
import subprocess
import tempfile


def poppler_tool(name):
    tool = shutil.which(name)
    if tool:
        return tool
    renderer = shutil.which("pdftoppm")
    if renderer:
        sibling = Path(renderer).with_name(name + (".exe" if Path(renderer).suffix == ".exe" else ""))
        if sibling.is_file():
            return str(sibling)
    raise RuntimeError(f"Local Poppler {name} is required. No PDF is sent to an external service.")


def jpeg_dimensions(raw):
    if not raw.startswith(b'\xff\xd8'):
        raise ValueError('Invalid JPEG signature')
    position=2
    while position < len(raw):
        if raw[position] != 255:
            position+=1; continue
        while position < len(raw) and raw[position] == 255:position+=1
        marker=raw[position];position+=1
        if marker in [216,217] or 208 <= marker <= 215:continue
        length=int.from_bytes(raw[position:position+2],'big')
        if marker in [192,193,194,195,197,198,199,201,202,203,205,206,207]:
            return int.from_bytes(raw[position+5:position+7],'big'), int.from_bytes(raw[position+3:position+5],'big')
        if length < 2:break
        position+=length
    raise ValueError('JPEG dimensions unavailable')


def extract(manifest, base_dir):
    """The analyst supplies inspected page/bounds/captions; extraction never guesses them."""
    output = []
    renderer = poppler_tool("pdftoppm")
    info_tool = poppler_tool("pdfinfo")
    dpi = manifest.get("dpi", 144)
    image_format = manifest.get("image_format", "jpeg")
    quality = manifest.get("jpeg_quality", 82)
    max_dimension = manifest.get("max_dimension", 1600)
    if image_format not in {"png", "jpeg"} or not isinstance(quality,int) or not 50 <= quality <= 95:
        raise ValueError("Use PNG or JPEG with quality 50-95")
    if not isinstance(max_dimension,int) or not 512 <= max_dimension <= 4000:
        raise ValueError("Maximum image dimension must be 512-4000 pixels")
    if not isinstance(dpi, int) or not 100 <= dpi <= 600:
        raise ValueError("DPI must be an integer between 100 and 600")
    padding = manifest.get("padding_points", 6)
    if not isinstance(padding, (int, float)) or not 0 <= padding <= 36:
        raise ValueError("Crop padding must be 0-36 PDF points")
    for item in manifest["figures"]:
        figure = copy.deepcopy(item)
        pdf = (Path(base_dir) / manifest["source_files"][figure["source_id"]]).resolve()
        figure["image"] = {"data_uri": "", "width": 0, "height": 0}
        figure["extraction_status"] = "unavailable"
        try:
            page = figure["pdf_page"]
            info = subprocess.run([info_tool, "-f", str(page), "-l", str(page), str(pdf)],
                                  capture_output=True, check=True).stdout.decode("utf-8", errors="replace")
            match = re.search(r"(?:Page\s+\d+\s+size|Page size):\s*([\d.]+)\s+x\s+([\d.]+)", info)
            if not match:
                raise ValueError("Could not verify PDF page dimensions")
            page_width, page_height = map(float, match.groups())
            b = figure["bbox"]
            if min(b["x"], b["y"]) < 0 or min(b["width"], b["height"]) <= 0 or b["x"] + b["width"] > page_width or b["y"] + b["height"] > page_height:
                raise ValueError("Crop bounds exceed the original PDF page")
            if b['width'] * b['height'] / (page_width * page_height) >= .90 and figure['id'] not in manifest.get('full_page_figure_ids', []):
                raise ValueError('Full-page replacement rejected. Extract the Figure region only; no article body text. Dedicated Figure pages require explicit visual review and full_page_figure_ids.')
            # Expand inspected regions conservatively; page edges are the only automatic clamp.
            original = dict(b)
            x = max(0, b['x'] - padding); y = max(0, b['y'] - padding)
            right = min(page_width, b['x'] + b['width'] + padding)
            bottom = min(page_height, b['y'] + b['height'] + padding)
            b = figure['bbox'] = {'x':x, 'y':y, 'width':right-x, 'height':bottom-y}
            for panel in figure.get('panels', []):
                pb = panel['bbox']
                panel['bbox'] = {'x':(original['x'] + pb['x'] * original['width'] - x) / b['width'],
                    'y':(original['y'] + pb['y'] * original['height'] - y) / b['height'],
                    'width':pb['width'] * original['width'] / b['width'],
                    'height':pb['height'] * original['height'] / b['height']}
            effective_dpi = min(dpi, 72 * max_dimension / max(b["width"], b["height"]))
            scale = effective_dpi / 72
            bounds = [round(b[key] * scale) for key in ["x", "y", "width", "height"]]
            with tempfile.TemporaryDirectory() as folder:
                prefix = Path(folder) / "original"
                command = [renderer, "-f", str(page), "-l", str(page), "-r", str(effective_dpi),
                           "-x", str(bounds[0]), "-y", str(bounds[1]), "-W", str(bounds[2]),
                           "-H", str(bounds[3])]
                command += ["-jpeg", "-jpegopt", f"quality={quality},optimize=y"] if image_format == "jpeg" else ["-png"]
                command += ["-singlefile", str(pdf), str(prefix)]
                subprocess.run(command, capture_output=True, check=True)
                raw = prefix.with_suffix(".jpg" if image_format == "jpeg" else ".png").read_bytes()
            width, height = jpeg_dimensions(raw) if image_format == "jpeg" else struct.unpack(">II", raw[16:24])
            figure["image"] = {"data_uri": f"data:image/{image_format};base64," + base64.b64encode(raw).decode("ascii"),
                               "width": width, "height": height}
            figure["extraction_status"] = "unverified"
            figure["note"] = (figure.get("note", "") + f" Rendered original PDF region at {effective_dpi:.1f} DPI as {image_format.upper()}. "
                              f"Expanded by up to {padding} PDF points for label safety. "
                              "Verify crop, axes, legend, scale bars and caption visually before marking verified. "
                              "PDF SHA-256 " + hashlib.sha256(pdf.read_bytes()).hexdigest()).strip()
        except (OSError, ValueError, subprocess.CalledProcessError) as error:
            figure["note"] = "Extraction failed: " + str(error)
        output.append(figure)
    return output


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    result = extract(json.loads(args.manifest.read_text(encoding="utf-8-sig")), args.manifest.parent)
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    failed = sum(item["extraction_status"] == "unavailable" for item in result)
    print(f"Rendered {len(result) - failed} original regions; {failed} unavailable. Visual verification pending.")
