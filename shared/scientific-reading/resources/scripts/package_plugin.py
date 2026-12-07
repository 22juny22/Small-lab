"""Package only public skill resources into a validated ChatGPT plugin archive."""
import argparse
import json
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]

def package(output):
    manifest = json.loads((ROOT / 'assets/plugin-manifest.json').read_text(encoding='utf-8'))
    required = {'displayName', 'shortDescription', 'longDescription', 'developerName', 'category', 'capabilities'}
    if not required <= manifest.get('interface', {}).keys():
        raise ValueError('Plugin interface fields are incomplete')
    output = Path(output)
    output.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(output, 'w', zipfile.ZIP_DEFLATED) as archive:
        archive.writestr('.codex-plugin/plugin.json', json.dumps(manifest, ensure_ascii=False, indent=2))
        archive.write(ROOT / 'assets/plugin-icon.svg', 'assets/plugin-icon.svg')
        for path in sorted(ROOT.rglob('*')):
            relative = path.relative_to(ROOT)
            if not path.is_file() or any(part.startswith('.') or part == '__pycache__' for part in relative.parts):
                continue
            if path.suffix in {'.pyc', '.zip', '.pdf'}:
                continue
            archive.write(path, 'skills/scientific-paper-reader/' + relative.as_posix())
    with zipfile.ZipFile(output) as archive:
        assert archive.testzip() is None
        names = archive.namelist()
        assert '.codex-plugin/plugin.json' in names
        assert 'skills/scientific-paper-reader/SKILL.md' in names
        for key in ['composerIcon', 'logo']:
            assert manifest['interface'][key].removeprefix('./') in names
    return output

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    print(package(parser.parse_args().output))
