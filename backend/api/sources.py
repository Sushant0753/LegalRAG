from hashlib import sha256
from uuid import UUID

import pymupdf as fitz
from fastapi import APIRouter, HTTPException, Request, Response

from core import settings as cfg

router = APIRouter()


@router.get("/sources/{point_id}")
def preview(point_id: UUID, request: Request):
    records = request.app.state.db.retrieve(cfg.COLLECTION, ids=[str(point_id)])
    if not records:
        raise HTTPException(404, "Source unavailable")
    hit = records[0].payload
    path = (cfg.DOCS / hit["filename"]).resolve()
    if path.parent != cfg.DOCS.resolve() or not path.is_file():
        raise HTTPException(404, "Source PDF missing")
    data = path.read_bytes()
    if sha256(data).hexdigest() != hit["digest"]:
        raise HTTPException(409, "Source changed. Reindex first.")
    with fitz.open(stream=data, filetype="pdf") as pdf:
        page = pdf[hit["page_number"] - 1]
        boxes = page.search_for(hit["text_chunk"])
        if not boxes:
            words = hit["text_chunk"].split()
            for start in range(0, len(words), 8):
                phrase = words[start : start + 8]
                if len(phrase) >= 4:
                    boxes.extend(page.search_for(" ".join(phrase)))
        if boxes:
            page.add_highlight_annot(boxes)
        return Response(
            page.get_pixmap(dpi=128).tobytes("png"),
            media_type="image/png",
            headers={"X-Highlight": str(bool(boxes))},
        )
