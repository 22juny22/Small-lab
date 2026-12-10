"""Read a local PDF without changing it; preserve page boundaries for evidence."""
import json
import sys
from pypdf import PdfReader
sys.stdout.reconfigure(encoding='utf-8')

def extract():
    document = PdfReader(sys.argv[1])
    if document.is_encrypted:
        raise ValueError("Encrypted PDF requires an unlocked source")
    pages = [{"page": i + 1, "text": page.extract_text() or ""} for i, page in enumerate(document.pages)]
    if not pages or any(len(p["text"].strip()) < 30 for p in pages):
        raise ValueError("PDF has empty/scanned pages; OCR and source verification required")
    if any("\ufffd" in p["text"] for p in pages):
        raise ValueError("PDF text has replacement characters; source verification required")
    print(json.dumps({"page_count": len(pages), "pages": pages}, ensure_ascii=False))

extract()
