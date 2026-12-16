import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import pymupdf
from fastapi.testclient import TestClient

import main
from core import settings as cfg
from services import ingestion


class ResearchTests(unittest.TestCase):
    def test_citation_formats(self):
        from services.retrieval import normalize_citations

        self.assertEqual(normalize_citations("【1†L21-L22】【4】 [2]"), "[1][4] [2]")

    def test_round_trip(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            path = root / "example.pdf"
            with pymupdf.open() as doc:
                doc.new_page().insert_text((40, 80), "Test text for citation review.")
                doc.save(path)
            vector = [1.0] + [0.0] * (cfg.SIZE - 1)
            with (
                patch.multiple(cfg, REMOTE=None, DB=root / "database", DOCS=root),
                patch("services.ingestion.embed", return_value=[vector]),
                patch("services.retrieval.encoder") as encoder,
                patch("api.analysis.answer", return_value="A test [1]"),
                TestClient(main.app) as client,
            ):
                import numpy as np

                encoder.return_value.query_embed.return_value = iter([np.array(vector)])
                for _ in range(2):
                    ingestion.index(main.app.state.db, path, "demo")
                self.assertEqual(client.get("/health").json()["chunks"], 1)
                data = {"user_query": "What does this contain?"}
                response = client.post(
                    "/analyze/",
                    data=data,
                    files={"file": ("test.pdf", path.read_bytes())},
                )
                self.assertEqual(response.status_code, 200)
                source = response.json()["sources"][0]
                self.assertEqual(source["page"], 1)
                url = "/sources/" + source["id"]
                self.assertEqual(client.get(url).headers["x-highlight"], "True")
                path.write_bytes(b"changed")
                self.assertEqual(client.get(url).status_code, 409)
                self.assertEqual(
                    client.post(
                        "/analyze/", data=data, files={"file": ("bad.pdf", b"bad")}
                    ).status_code,
                    400,
                )
                self.assertEqual(
                    client.post("/analyze/", data={"user_query": " "}).status_code, 422
                )
