import os
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api import analysis, sources
from core import settings as cfg
from services.retrieval import database


@asynccontextmanager
async def lifespan(app):
    app.state.db = database()
    try:
        yield
    finally:
        app.state.db.close()


app = FastAPI(title="LegalRAG", lifespan=lifespan)
app.include_router(analysis.router)
app.include_router(sources.router)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.getenv(
            "ALLOWED_ORIGINS",
            "http://localhost:3000,http://127.0.0.1:3000,https://legal-rag-livid.vercel.app",
        ).split(",")
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"chunks": app.state.db.count(cfg.COLLECTION).count, "model": cfg.MODEL}


if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=int(os.getenv("PORT", "8011")))
