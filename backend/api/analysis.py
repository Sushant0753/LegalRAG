from pathlib import Path
from typing import Annotated

import httpx
from fastapi import APIRouter, File, Form, HTTPException, Request, UploadFile

from services.documents import extract_upload
from services.retrieval import answer, search

router = APIRouter()


@router.post("/analyze", include_in_schema=False)
@router.post("/analyze/")
def analyze(
    request: Request,
    user_query: Annotated[str, Form(max_length=2000)],
    file: Annotated[UploadFile | None, File()] = None,
):
    question = user_query.strip()
    if not question:
        raise HTTPException(422, "Enter a question.")
    document = ""
    if file:
        limit = 5 * 1024 * 1024
        data = file.file.read(limit + 1)
        if len(data) > limit:
            raise HTTPException(413, "Maximum file size is 5 MB.")
        try:
            document = extract_upload(data, Path(file.filename or "").suffix.lower())
        except Exception as exc:
            raise HTTPException(
                400, "Cannot read file. Use a text PDF, DOCX, PNG or JPEG."
            ) from exc
    # Select the parts of longer uploads with the most question terms.
    if len(document) > 6000:
        terms = set(question.lower().split())
        parts = [document[i : i + 1000] for i in range(0, len(document), 1000)]
        selected = sorted(
            range(len(parts)),
            key=lambda i: -len(terms.intersection(parts[i].lower().split())),
        )[:6]
        document = "\n".join(parts[i] for i in sorted(selected))
        document = "Selected excerpts only:\n" + document
    try:
        hits = search(request.app.state.db, question + "\n" + document[:600])
        if hits or document:
            result = answer(question, document, hits)
        else:
            result = (
                "No relevant passages found. Try naming a statute or attach a document."
            )
    except httpx.HTTPError as exc:
        raise HTTPException(
            503,
            "The answer service is unavailable. Check model credentials or rate limits.",
        ) from exc
    return {
        "answer": result,
        "retrieved_sources_count": len(hits),
        "sources": [
            {
                "id": h["id"],
                "url": h.get("url"),
                "source_file": h["filename"],
                "page": h["page_number"],
                "paragraph": h["paragraph_number"],
                "text_excerpt": h["text_chunk"],
            }
            for h in hits
        ],
    }
