import os
import json
import hashlib
from pathlib import Path

from google import genai
from dotenv import load_dotenv

load_dotenv()

# Configuration
CACHE_FILE = Path(__file__).parent / "cache.json"

SUMMARY_PROMPT = """You are a senior software engineer helping a developer understand an unfamiliar codebase.

Analyse the following source code and explain what it does in exactly 3 sentences:
1. What is the primary purpose of this file?
2. What are the key functions, classes, or logic it contains?
3. How does it likely interact with the rest of the codebase?

Be concise, plain-English, and avoid restating the code. Do not use bullet points.

Source code:
{source_code}
"""


# Public API
def get_summary(abs_path: str) -> dict:
    """
    Return an AI-generated plain-English summary for a source file
    Checks the local cache first. Only calls the Gemini API on a cache miss
    Returns a dict:
        {
            "summary":  str,   the 3-sentence explanation
            "cached":   bool,  True if returned from cache
            "hash":     str,   SHA-256 hash of the file content
        }
    """
    path = Path(abs_path)
    if not path.exists():
        raise FileNotFoundError(f"File not found: {abs_path}")

    source_code = path.read_text(encoding="utf-8", errors="ignore")
    content_hash = _hash_content(source_code)
    cache = _load_cache()

    # Cache hit
    if content_hash in cache:
        return {
            "summary": cache[content_hash],
            "cached":  True,
            "hash":    content_hash,
        }

    # Cache miss — call Gemini
    summary = _call_gemini(source_code)

    cache[content_hash] = summary
    _save_cache(cache)

    return {
        "summary": summary,
        "cached":  False,
        "hash":    content_hash,
    }


# Gemini API
def _call_gemini(source_code: str) -> str:
    """
    Send source code to Gemini 2.0 Flash and return a plain-English summary
    """
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise EnvironmentError(
            "GEMINI_API_KEY is not set. "
            "Add it to backend/.env before using AI summaries."
        )

    client = genai.Client(api_key=api_key)
    prompt = SUMMARY_PROMPT.format(source_code=source_code)

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
        )
        return response.text.strip()
    except Exception as e:
        raise RuntimeError(f"Gemini API call failed: {e}")


# Cache helpers
def _hash_content(content: str) -> str:
    return hashlib.sha256(content.encode("utf-8")).hexdigest()

def _load_cache() -> dict:
    if not CACHE_FILE.exists():
        return {}
    try:
        return json.loads(CACHE_FILE.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return {}


def _save_cache(cache: dict) -> None:
    try:
        CACHE_FILE.write_text(
            json.dumps(cache, indent=2),
            encoding="utf-8"
        )
    except OSError as e:
        print(f"Warning: Could not write cache file: {e}")