from pathlib import Path
from traversal import collect_files
from parser import extract_imports

# Extensions to probe when an import has no explicit extension
PROBE_EXTENSIONS = [".py", ".js", ".jsx", ".ts", ".tsx", ".c", ".cpp", ".h"]

def build_graph(root_path: str) -> dict:
    """
    Build the complete node-edge graph for a given directory
    Returns a dictionary with:
        {
            "nodes": [ { id, filename, rel_path, language, loc } ... ],
            "edges": [ { id, source, target } ... ]
        }
    Edges are only created for imports that resolve to a known local file
    """
    files = collect_files(root_path)

    # Build a lookup map: relative path string -> file record
    # This is what we probe against during resolution
    path_index = {f["rel_path"].replace("\\", "/"): f for f in files}

    nodes = []
    edges = []
    edge_set = set()   
    edge_counter = 0

    for file in files:
        # Add this file as a node
        nodes.append({
            "id":       file["id"],
            "filename": file["filename"],
            "rel_path": file["rel_path"],
            "abs_path": file["abs_path"],
            "language": file["language"],
            "loc":      file["loc"],
        })

        # Extract raw imports from this file
        raw_imports = extract_imports(file["abs_path"], file["language"])

        for raw in raw_imports:
            resolved = _resolve_import(
                raw_import=raw,
                importer_rel_path=file["rel_path"],
                language=file["language"],
                path_index=path_index,
                root_path=root_path,
            )
            if resolved is None:
                # Could not resolve to a local file — external library, skip
                continue
            source_id = file["id"]
            target_id = resolved["id"]
            
            # Avoid self-loops and duplicate edges
            if source_id == target_id:
                continue
            if (source_id, target_id) in edge_set:
                continue

            # Add to edge_set
            edge_set.add((source_id, target_id))
            edges.append({
                "id":     f"e{edge_counter}",
                "source": source_id,
                "target": target_id,
            })
            edge_counter += 1
    return {"nodes": nodes, "edges": edges}


# Import Resolution:

def _resolve_import(
    
    raw_import: str,
    importer_rel_path: str,
    language: str,
    path_index: dict,
    root_path: str,
    
) -> dict | None:
    """
    Attempt to resolve a raw import string to a known file in path_index.
    Returns the matching file record dict, or None if no match is found.
    """
    if language in ("Python", "Jupyter Notebook"):
        return _resolve_python(raw_import, importer_rel_path, path_index)
    elif language in ("JavaScript", "TypeScript"):
        return _resolve_js_ts(raw_import, importer_rel_path, path_index)
    elif language in ("C", "C++", "C/C++ Header"):
        return _resolve_c_cpp(raw_import, importer_rel_path, path_index)
    elif language == "Java":
        return _resolve_java(raw_import, path_index)
    elif language == "C#":
        return _resolve_csharp(raw_import, importer_rel_path, path_index)
    elif language == "Go":
        return _resolve_go(raw_import, path_index)
    return None


def _resolve_python(
    raw_import: str,
    importer_rel_path: str,
    path_index: dict,
) -> dict | None:
    importer_dir = Path(importer_rel_path).parent

    if raw_import.startswith("."):
        dots = len(raw_import) - len(raw_import.lstrip("."))
        module_part = raw_import.lstrip(".")

        base = importer_dir
        for _ in range(dots - 1):
            base = base.parent

        if module_part:
            # e.g. "from .parser import x" → look for parser.py
            candidates = _build_python_candidates(base, module_part)
        else:
            # e.g. "from . import auth" — module name is in the `names`
            # We can't know the exact name here since ast gives us the
            # module=None case. Return None and let the import names
            # handle it via the ImportFrom node's names list.
            # Best effort: search for any sibling file matching common names
            candidates = _build_python_candidates(base, raw_import.lstrip("."))

        # For bare relative imports like "." we can't resolve without
        # knowing the imported name — skip gracefully
        if not candidates:
            return None

    else:
        candidates = (
            _build_python_candidates(Path(""), raw_import) +
            _build_python_candidates(importer_dir, raw_import)
        )

    return _probe(candidates, path_index)


def _build_python_candidates(base: Path, module_str: str) -> list[str]:
    if not module_str:
        return []

    module_path = Path(*module_str.split(".")) if "." in module_str else Path(module_str)
    joined = base / module_path

    return [
        str(joined.with_suffix(".py")),
        str(joined / "__init__.py"),
    ]

def _resolve_js_ts(
    
    raw_import: str,
    importer_rel_path: str,
    path_index: dict,
    
) -> dict | None:
    """
    Resolve a Javascript or Typescript import to a local file
    Only attempts resolution for relative imports (starting with ./ or ../).
    Bare specifiers like "react" are external — return None
    """
    if not raw_import.startswith("."):
        return None

    importer_dir = Path(importer_rel_path).parent
    candidate_base = importer_dir / raw_import
    
    candidates = []
    p = Path(raw_import)
    
    if p.suffix in PROBE_EXTENSIONS:
        # Import already has an explicit extension — try it directly
        candidates.append(str(candidate_base))
    else:
        # No extension — probe all known extensions and index file patterns
        for ext in PROBE_EXTENSIONS:
            candidates.append(str(candidate_base.with_suffix(ext)))
        for ext in PROBE_EXTENSIONS:
            candidates.append(str(candidate_base / f"index{ext}"))

    return _probe(candidates, path_index)


def _resolve_c_cpp(
    
    raw_import: str,
    importer_rel_path: str,
    path_index: dict,
    
) -> dict | None:
    """
    Resolve a C/C++ #include to a local file
    Tries relative to the importer's directory first, then from repo root.
    System headers like <stdio.h> that don't match any local file return None.
    """
    importer_dir = Path(importer_rel_path).parent
    candidates = [
        str(importer_dir / raw_import),  # relative to importer
        raw_import,                       # relative to repo root
    ]
    return _probe(candidates, path_index)


def _probe(candidates: list[str], path_index: dict) -> dict | None:
    for candidate in candidates:
        # Normalise all separators to forward slash
        normalised = candidate.replace("\\", "/")

        # Try as-is
        if normalised in path_index:
            return path_index[normalised]

        # Strip leading ./ or /
        stripped = normalised.lstrip("./")
        if stripped in path_index:
            return path_index[stripped]

        # Try just the filename stem as a last resort for root-level files
        stem = normalised.split("/")[-1]
        if stem in path_index:
            return path_index[stem]

    return None

def _resolve_java(
    
    raw_import: str,
    path_index: dict,
    
) -> dict | None:

    if raw_import.endswith(".*"):
        return None
    as_path = raw_import.replace(".", "/") + ".java"
    result = _probe([as_path], path_index)
    if result:
        return result
    for key in path_index:
        if key.replace("\\", "/").endswith(as_path):
            return path_index[key]
    return None

def _resolve_csharp(
    
    raw_import: str,
    importer_rel_path: str,
    path_index: dict,
    
) -> dict | None:
    system_prefixes = ("System", "Microsoft", "Newtonsoft", "NUnit", "Xunit")
    if any(raw_import.startswith(p) for p in system_prefixes):
        return None

    importer_dir = Path(importer_rel_path).parent
    parts        = raw_import.split(".")
    last_segment = parts[-1]

    candidates = [
        raw_import.replace(".", "/") + ".cs",
        last_segment + ".cs",
        str(importer_dir / (last_segment + ".cs")),
       
        "/".join(parts[-2:]) + ".cs" if len(parts) >= 2 else None,
    ]

    candidates = [c for c in candidates if c]
    return _probe(candidates, path_index)

def _resolve_go(
    
    raw_import: str,
    path_index: dict,
    
) -> dict | None:
    
    if "/" not in raw_import and not raw_import.startswith("."):
        return None
    last_segment = raw_import.rstrip("/").split("/")[-1]

    for key in path_index:
        parts = key.replace("\\", "/").split("/")
        
        if last_segment in parts[:-1] and key.endswith(".go"):
            return path_index[key]
 
    candidates = [
        last_segment + ".go",
        last_segment + "/main.go",
        last_segment + "/index.go",
    ]
    return _probe(candidates, path_index)