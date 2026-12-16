# LegalRAG

A Next.js research interface for a FastAPI backend. FastEmbed runs BGE Small English on the backend CPU. Qdrant stores 384-dimensional vectors, page text and PDF provenance. The source dialog shows a rendered page from the indexed PDF, with text matches highlighted where possible. Page numbers count PDF pages from one, including covers. Retrieved passages can be irrelevant. Verify answers against the original and check subsequent amendments.

## Architecture

[![LegalRAG cloud architecture showing chat, PDF citations and document indexing](docs/architecture.svg)](docs/architecture.svg)

[Open the full-size SVG](docs/architecture.svg)

The indexing job reads PDF links from `backend/sources.csv` and stores passages and vectors in Qdrant. For each question, FastAPI retrieves relevant passages and sends them to Groq with the question and any selected upload text. Opening a citation checks the PDF against its indexed hash before rendering the page.

## Run locally

Use Python 3.11+ and Node 20+. Install Tesseract for JPEG and PNG OCR. PDF uploads require extractable text.

```sh
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m unittest
```

For local use, put public or authorized PDFs in backend/docs. Run Ollama with llama3:8b available, or set GROQ_API_KEY in backend/.env to use Groq. The first FastEmbed run downloads the model. Stop the server before writing to the embedded database. Skip ingestion if the local index already exists.

```sh
.venv/bin/python ingestion.py
.venv/bin/python main.py
```

For hosted services, configure backend/.env.cloud with QDRANT_URL (HTTPS, port 6333), QDRANT_API_KEY, GROQ_API_KEY, PDF_DIRECTORY=public_docs, CSV_FILE_PATH=sources.csv and COLLECTION_NAME=public_law_v1. Keep this file private. The cloud corpus uses the public PDFs listed in sources.csv. Run ingestion only for new or updated data. Use a write key for indexing and a read-only database key for serving an existing collection.

```sh
ENV_FILE=.env.cloud .venv/bin/python ingestion.py
ENV_FILE=.env.cloud .venv/bin/python main.py
```

In another terminal from the repository root run the following.

```sh
cd frontend
npm ci
npm run dev
```

Open http://localhost:3000 and check http://127.0.0.1:8011/health for the indexed chunk count. Run npm run lint and npm run build for frontend checks.

## Publish a private demo

1. Deploy the backend directory as a Docker web service. The image downloads only public PDFs from sources.csv and the embedding model during build. Set QDRANT_URL, QDRANT_API_KEY and GROQ_API_KEY as runtime secrets. The service must have outbound access to Qdrant and Groq. Set the health path to /health. Confirm the host has sufficient RAM for ONNX inference and PDF rendering.
2. On Vercel, use frontend as the project root. Set the server variable BACKEND_URL to the backend HTTPS origin without /analyze/. Redeploy the frontend. Never put provider keys in NEXT_PUBLIC variables.
3. Protect both services with access controls and rate limits before allowing public traffic. The app does not authenticate users. Groq receives questions, selected upload text and retrieved passages. Chat history and excerpts persist in browser local storage. Uploaded files are not added to Qdrant. Questions are independent, including within a thread.
4. Add trusted, public HTTPS PDF URLs to backend/sources.csv with unique filenames and stable source IDs. Reindex and rebuild the backend together. Changed PDFs require a new filename. Removing rows does not delete the old vectors. Use a fresh collection for a replacement corpus or embedding model. The viewer checks the SHA-256 digest before displaying a page.

## Limits

The UI allows uploads up to 4 MB. The API accepts up to 5 MB. For long uploads the model sees six selected excerpts of up to 1,000 characters each. OCR is for individual images only. Highlights use extracted text and can miss scanned or unusually formatted passages. The hosted sample covers the Constitution as of 1 May 2024. It is not a comprehensive or current Indian law database.
