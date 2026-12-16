import re

import pymupdf as fitz

from core.settings import PARAGRAPH_THRESHOLD


def parse_pdf_chunks(pdf_path):
    """
    Opens a PDF and yields paragraph chunks with metadata.
    """
    doc = fitz.open(pdf_path)

    for page_num_plus_one in range(1, len(doc) + 1):
        page = doc.load_page(page_num_plus_one - 1)
        blocks = page.get_text("blocks")
        blocks.sort(key=lambda b: (b[1], b[0]))  # Sort by y0, then x0

        current_paragraph_text = ""
        current_paragraph_num = 1
        last_block_y1 = 0

        for i, block in enumerate(blocks):
            block_text = block[4].strip()
            if not block_text:
                continue

            block_y0 = block[1]
            is_new_paragraph = False

            if i == 0:
                is_new_paragraph = True
            else:
                vertical_distance = block_y0 - last_block_y1
                if vertical_distance > PARAGRAPH_THRESHOLD:
                    is_new_paragraph = True

            if is_new_paragraph and current_paragraph_text:
                clean_text = re.sub(r"\s+", " ", current_paragraph_text).strip()
                if clean_text:
                    yield {
                        "page_number": page_num_plus_one,
                        "paragraph_number": current_paragraph_num,
                        "text": clean_text,
                    }
                current_paragraph_num += 1
                current_paragraph_text = block_text
            else:
                if current_paragraph_text:
                    current_paragraph_text += " " + block_text
                else:
                    current_paragraph_text = block_text
            last_block_y1 = block[3]

        if current_paragraph_text:
            clean_text = re.sub(r"\s+", " ", current_paragraph_text).strip()
            if clean_text:
                yield {
                    "page_number": page_num_plus_one,
                    "paragraph_number": current_paragraph_num,
                    "text": clean_text,
                }
    doc.close()


def extract_upload(data, suffix):
    import subprocess
    from io import BytesIO

    from docx import Document

    if suffix == ".pdf":
        with fitz.open(stream=data, filetype="pdf") as doc:
            text = "\n".join(page.get_text() for page in doc)
    elif suffix == ".docx":
        doc = Document(BytesIO(data))
        text = "\n".join(p.text for p in doc.paragraphs)
        for table in doc.tables:
            for row in table.rows:
                text += "\n" + " ".join(cell.text for cell in row.cells)
    elif suffix in (".jpg", ".jpeg", ".png"):
        text = subprocess.run(
            ["tesseract", "stdin", "stdout"],
            input=data,
            capture_output=True,
            timeout=30,
            check=True,
        ).stdout.decode()
    else:
        raise ValueError("Unsupported file")
    if not text.strip():
        raise ValueError("No readable text")
    return text.strip()
