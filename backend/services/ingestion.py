import csv
import hashlib
import re
import uuid

import httpx
from qdrant_client import models
from qdrant_client.models import (
    FieldCondition,
    Filter,
    HasIdCondition,
    MatchValue,
    PointStruct,
)

from core import settings as cfg
from services.documents import parse_pdf_chunks
from services.retrieval import database, embed


def files():
    if cfg.CSV:
        with open(cfg.ROOT / cfg.CSV, encoding="utf-8-sig") as stream:
            for row in csv.DictReader(stream):
                name = row["filename"]
                if not name or "/" in name or not name.lower().endswith(".pdf"):
                    raise ValueError("Expected a PDF filename")
                path = cfg.DOCS / name
                url = row.get("url") or ""
                if url:
                    if not url.startswith("https://"):
                        raise ValueError("Use HTTPS sources")
                    response = httpx.get(url, timeout=60, follow_redirects=True)
                    response.raise_for_status()
                    if not response.content.startswith(b"%PDF"):
                        raise ValueError("Expected a PDF response")
                    path.parent.mkdir(parents=True, exist_ok=True)
                    if path.exists() and path.read_bytes() != response.content:
                        raise ValueError("Use a new filename for a changed source")
                    path.write_bytes(response.content)
                yield path, row["source_id"], url
    else:
        for path in sorted(cfg.DOCS.glob("*")):
            if path.suffix.lower() == ".pdf":
                yield path, path.stem, ""


def index(db, path, source, url=""):
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    chunks = []
    for item in parse_pdf_chunks(str(path)):
        for start in range(0, len(item["text"]), 1500):
            chunks.append(
                {
                    "filename": path.name,
                    "source_id": source,
                    "url": url,
                    "digest": digest,
                    "page_number": item["page_number"],
                    "paragraph_number": item["paragraph_number"],
                    "text_chunk": item["text"][start : start + 1600],
                }
            )
    if not chunks:
        raise ValueError(f"No extractable text in {path}")
    for chunk in chunks:
        chunk["provisions"] = re.findall(
            r"(?<!\d)(\d+[A-Z]?)\. (?=.{1,160}?[—–])", chunk["text_chunk"]
        )
    points = []
    for offset in range(0, len(chunks), 32):
        batch = chunks[offset : offset + 32]
        vectors = embed([c["text_chunk"] for c in batch])
        for i, (chunk, vector) in enumerate(zip(batch, vectors, strict=True)):
            key = uuid.uuid5(uuid.NAMESPACE_URL, f"{path.name}/{offset + i}")
            points.append(PointStruct(id=str(key), vector=vector, payload=chunk))
    for offset in range(0, len(points), 100):
        db.upsert(cfg.COLLECTION, points[offset : offset + 100])
    db.delete(
        cfg.COLLECTION,
        Filter(
            must=[FieldCondition(key="filename", match=MatchValue(value=path.name))],
            must_not=[HasIdCondition(has_id=[p.id for p in points])],
        ),
    )
    print(path.name, len(points), flush=True)


def run():
    inputs = list(files())
    if not inputs:
        raise SystemExit(f"No PDFs found in {cfg.DOCS}")
    db = database()
    try:
        if cfg.REMOTE:
            for key in ("filename", "provisions"):
                db.create_payload_index(
                    cfg.COLLECTION, key, models.PayloadSchemaType.KEYWORD, wait=True
                )
        for path, source, url in inputs:
            index(db, path, source, url)
    finally:
        db.close()
