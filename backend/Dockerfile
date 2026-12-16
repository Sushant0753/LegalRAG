FROM python:3.11-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends tesseract-ocr libgomp1 && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY *.py sources.csv ./
COPY api/ api/
COPY core/ core/
COPY services/ services/
ENV PDF_DIRECTORY=public_docs CSV_FILE_PATH=sources.csv COLLECTION_NAME=public_law_v1 FASTEMBED_CACHE_PATH=/app/models
RUN python -c "from services.ingestion import files; from services.retrieval import encoder; list(files()); encoder()"
CMD ["sh","-c","exec uvicorn main:app --host 0.0.0.0 --port ${PORT:-8011}"]
