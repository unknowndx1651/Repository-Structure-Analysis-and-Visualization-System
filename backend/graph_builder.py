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
    path_index = {f["rel_path"]: f for f in files}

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
    if language == "Python":
        return _resolve_python(raw_import, importer_rel_path, path_index)
    elif language in ("JavaScript", "TypeScript"):
        return _resolve_js_ts(raw_import, importer_rel_path, path_index)
    elif language in ("C", "C++", "C/C++ Header"):
        return _resolve_c_cpp(raw_import, importer_rel_path, path_index)
    return None


def _resolve_python(
    
    raw_import: str,
    importer_rel_path: str,
    path_index: dict,
    
) -> dict | None:
    """
    Resolve a Python import to a local file
    Handles:
        Absolute: "graph_builder"     -> graph_builder.py
        Relative: ".parser"           -> parser.py (sibling)
        Relative: "..config"          -> ../config.py (parent)
        Package:  "mypackage.module"  -> mypackage/module.py
    """
    importer_dir = Path(importer_rel_path).parent
    
    if raw_import.startswith("."):
        # Count leading dots to determine how many levels up to go
        dots = len(raw_import) - len(raw_import.lstrip("."))
        module_part = raw_import.lstrip(".")

        # Go up (dots - 1) levels from the importer's directory
        base = importer_dir
        for _ in range(dots - 1):
            base = base.parent
        candidates = _build_python_candidates(base, module_part)
    else:
        # Absolute import — try from repo root and from importer's directory
        candidates = (
            _build_python_candidates(Path(""), raw_import) +
            _build_python_candidates(importer_dir, raw_import)
        )
    return _probe(candidates, path_index)


def _build_python_candidates(base: Path, module_str: str) -> list[str]:
    """
    Given a base directory and a dotted module string, produce candidate
    relative paths to probe
    e.g. base="backend", module_str="utils.helpers"
         -> ["backend/utils/helpers.py", "backend/utils/helpers/__init__.py"]
    """
    if not module_str:
        return []

    # Convert dotted module path to a filesystem path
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
    """
    Try each candidate path string against the path_index
    Returns the first matching file record, or None
    Normalises path separators so Windows paths (backslash) match
    the index keys (which use forward slashes via pathlib)
    """
    for candidate in candidates:
        normalised = candidate.replace("\\", "/")
        if normalised in path_index:
            return path_index[normalised]
        # Also try without a leading "./" prefix
        stripped = normalised.lstrip("./")
        if stripped in path_index:
            return path_index[stripped]

    return None