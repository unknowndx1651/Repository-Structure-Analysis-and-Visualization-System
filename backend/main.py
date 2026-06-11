import os
from pathlib import Path
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from graph_builder import build_graph
from ai_service import get_summary


# App setup
app = FastAPI(
    title="Repo Visualiser API",
    description="Parses local repositories and returns dependency graphs.",
    version="1.0.0",
)

# CORS — allow the React dev server to call this backend freely
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",   # Vite dev server (Frontend)
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Request / Response models
class ExplainRequest(BaseModel):
    abs_path: str   # Absolute path to the file to summarise

class ExplainResponse(BaseModel):
    summary: str
    cached:  bool
    hash:    str


# Routes

@app.get("/api/graph")
def get_graph(path: str = Query(..., description="Absolute path to the local repository")):
    """
    Walk the given directory and return a dependency graph.
    Returns:
    {
        "nodes": [ { id, filename, rel_path, language, loc } ... ],
        "edges": [ { id, source, target } ... ]
    }
    Raises:
        400 if the path is missing or not a directory
        500 if graph building fails unexpectedly
    """
    if not path:
        raise HTTPException(status_code=400, detail="Query parameter 'path' is required.")
    resolved = Path(path).resolve()

    if not resolved.exists():
        raise HTTPException(
            status_code=400,
            detail=f"Path does not exist: {path}"
        )
    if not resolved.is_dir():
        raise HTTPException(
            status_code=400,
            detail=f"Path is not a directory: {path}"
        )

    try:
        graph = build_graph(str(resolved))
        return graph
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Graph build failed: {e}")


@app.post("/api/explain", response_model=ExplainResponse)
def explain_file(body: ExplainRequest):
    """
    Return an AI-generated plain-English summary for a source file
    Checks the local cache first, Only calls Gemini on a cache miss
    Raises:
        400 if the file path is invalid or file does not exist
        503 if the Gemini API key is not configured
        502 if the Gemini API call fails
    """
    try:
        result = get_summary(body.abs_path)
        return ExplainResponse(
            summary=result["summary"],
            cached=result["cached"],
            hash=result["hash"],
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except EnvironmentError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Unexpected error: {e}")

# Health check

@app.get("/health")
def health():
    """Quick liveness check — returns 200 if the server is running."""
    return {"status": "ok"}