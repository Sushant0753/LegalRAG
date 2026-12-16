from os import getenv
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / getenv("ENV_FILE", ".env"))
DB = ROOT / getenv("QDRANT_PATH", "qdrant_db_bge")
DOCS = ROOT / getenv("PDF_DIRECTORY", "docs")
CSV = getenv("CSV_FILE_PATH")
COLLECTION = getenv("COLLECTION_NAME", "legal_bge_v1")
SIZE = int(getenv("VECTOR_SIZE", "384"))
PARAGRAPH_THRESHOLD = int(getenv("PARAGRAPH_THRESHOLD", "12"))
HOST = getenv("OLLAMA_HOST", "http://127.0.0.1:11434").rstrip("/")
MODEL = getenv("LLM_MODEL", "llama3:8b")
EMBED = getenv("EMBEDDING_MODEL", "BAAI/bge-small-en-v1.5")
LIMIT = int(getenv("TOP_K_RESULTS", "5"))
THRESHOLD = float(getenv("SCORE_THRESHOLD", "0.55"))
REMOTE = getenv("QDRANT_URL")
KEY = getenv("QDRANT_API_KEY")
GROQ = getenv("GROQ_API_KEY")
if GROQ:
    MODEL = getenv("GROQ_MODEL", "openai/gpt-oss-120b")
