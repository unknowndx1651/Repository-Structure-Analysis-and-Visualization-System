import os
from pathlib import Path

# These directories have to be ignored
IGNORED_DIRS = {
    "node_modules", ".git", "__pycache__", "venv", ".venv",
    "dist", "build", ".next", ".nuxt", "coverage", ".mypy_cache",
    ".pytest_cache", "eggs", ".eggs"
}

# Only these extensions are supported
SUPPORTED_EXTENSIONS = {
    ".py":   "Python",
    ".js":   "JavaScript",
    ".jsx":  "JavaScript",
    ".ts":   "TypeScript",
    ".tsx":  "TypeScript",
    ".c":    "C",
    ".cpp":  "C++",
    ".h":    "C/C++ Header",
    ".java":  "Java",
    ".cs":    "C#",
    ".go":    "Go",
    ".ipynb": "Jupyter Notebook",
}

def collect_files(root_path: str) -> list[dict]:
    """
    This function recursively walks root_path and returns a list of source file records
    Each record is a dictionary with:
        - id       : unique string identifier (the relative path)
        - abs_path : absolute path to the file on disk
        - rel_path : path relative to root_path (used as display label)
        - filename : just the file's name with extension
        - language : human-readable language label
        - loc      : lines of code count
    Files inside IGNORED_DIRS or with unsupported extensions are skipped
    """
    root = Path(root_path).resolve()

    if not root.exists():
        raise FileNotFoundError(f"Directory not found: {root}")
    if not root.is_dir():
        raise NotADirectoryError(f"Path is not a directory: {root}")

    files = []

    for dirpath, dirnames, filenames in os.walk(root):
        # Prune ignored directories in-place so os.walk never descends into them
        dirnames[:] = [
            d for d in dirnames
            if d not in IGNORED_DIRS and not d.startswith(".")
        ]

        for filename in filenames:
            ext = Path(filename).suffix.lower()

            # Skip files with unsupported extensions
            if ext not in SUPPORTED_EXTENSIONS:
                continue

            abs_path = Path(dirpath) / filename
            rel_path = abs_path.relative_to(root)
            loc = _count_notebook_lines(abs_path) if ext == ".ipynb" else _count_lines(abs_path)

            files.append({
                "id":       str(rel_path),
                "abs_path": str(abs_path),
                "rel_path": str(rel_path),
                "filename": filename,
                "language": SUPPORTED_EXTENSIONS[ext],
                "loc":      loc,
            })

    return files


def _count_lines(file_path: Path) -> int:
    """
    Count non-empty lines in a file
    """
    try:
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            return sum(1 for line in f if line.strip())
    except Exception:
        return 0
    
def _count_notebook_lines(file_path: Path) -> int:
    import json
    try:
        data = json.loads(file_path.read_text(encoding="utf-8", errors="ignore"))
        total = 0
        for cell in data.get("cells", []):
            if cell.get("cell_type") == "code":
                for line in cell.get("source", []):
                    if line.strip():
                        total += 1
        return total
    except Exception:
        return 0