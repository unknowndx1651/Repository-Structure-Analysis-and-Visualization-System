import ast
import re
from pathlib import Path
import json as _json


def extract_imports(abs_path: str, language: str) -> list[str]:
    """
    Extract raw import strings from a source file
    Routes to the correct parser based on language
    Returns a list of raw import targets as strings, e.g.:
        ["os", "pathlib", "./utils", "../config", "myheader.h"]
    Returns an empty list if the file cannot be read or parsed
    """
    try:
        source = Path(abs_path).read_text(encoding="utf-8", errors="ignore")
    except Exception:
        return []

    if language == "Python":
        return _parse_python(source)
    elif language in ("JavaScript", "TypeScript"):
        return _parse_js_ts(source)
    elif language in ("C", "C++", "C/C++ Header"):
        return _parse_c_cpp(source)
    elif language == "Java":
        return _parse_java(source)
    elif language == "C#":
        return _parse_csharp(source)
    elif language == "Go":
        return _parse_go(source)
    elif language == "Jupyter Notebook":
        return _parse_notebook(abs_path)
    else:
        return []

# Language specific parsers definition:

def _parse_python(source: str) -> list[str]:
    imports = []

    try:
        tree = ast.parse(source)
    except SyntaxError:
        return _parse_python_regex_fallback(source)

    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                imports.append(alias.name)

        elif isinstance(node, ast.ImportFrom):
            if node.module:
                prefix = "." * (node.level or 0)
                imports.append(f"{prefix}{node.module}")
            elif node.level:
                # "from . import auth, utils" — module is None
                # Emit one entry per name so graph_builder can try resolving each
                prefix = "." * node.level
                for alias in node.names:
                    imports.append(f"{prefix}{alias.name}")

    return imports

def _parse_python_regex_fallback(source: str) -> list[str]:
    """
    Regex fallback for Python files that ast cannot parse
    Catches the most common patterns only
    """
    imports = []
    import_re = re.compile(r"^\s*import\s+([\w.,\s]+)", re.MULTILINE)
    from_re = re.compile(r"^\s*from\s+([\.\w]+)\s+import", re.MULTILINE)
    for match in import_re.findall(source):
        for name in match.split(","):
            name = name.strip()
            if name:
                imports.append(name)
    imports.extend(from_re.findall(source))
    return imports


def _parse_js_ts(source: str) -> list[str]:
    """
    Regex-based parser for JavaScript and TypeScript
    Handles:
        import x from './utils'
        import { a, b } from "../config"
        import './sideeffect'
        const x = require('./something')
        export { x } from './module'
    """
    imports = []
    patterns = [
        # import ... from '...' or "..."
        re.compile(r'(?:import|export).*?from\s+[\'"]([^\'"]+)[\'"]', re.MULTILINE),
        # import '...' (side-effect imports)
        re.compile(r'import\s+[\'"]([^\'"]+)[\'"]', re.MULTILINE),
        # require('...') or require("...")
        re.compile(r'require\s*\(\s*[\'"]([^\'"]+)[\'"]\s*\)', re.MULTILINE),
    ]
    for pattern in patterns:
        imports.extend(pattern.findall(source))
    # Deduplicate while preserving order
    seen = set()
    unique = []
    for imp in imports:
        if imp not in seen:
            seen.add(imp)
            unique.append(imp)
    return unique


def _parse_c_cpp(source: str) -> list[str]:
   
    source_no_comments = re.sub(r'//.*', '', source)
    pattern = re.compile(r'#include\s+[<"]([^>"]+)[>"]', re.MULTILINE)
    return pattern.findall(source_no_comments)


def _parse_java(source: str) -> list[str]:
    pattern = re.compile(r'^\s*import\s+(?:static\s+)?([\w.*]+)\s*;', re.MULTILINE)
    return pattern.findall(source)


def _parse_csharp(source):
    pattern = re.compile(r'^\s*using\s+([\w.]+)\s*;', re.MULTILINE)
    return pattern.findall(source)


def _parse_go(source):
    # handles both single and grouped imports
    single = re.compile(r'import\s+"([\w./]+)"')
    grouped = re.compile(r'"([\w./]+)"', re.MULTILINE)
    imports = single.findall(source)
    if 'import (' in source:
        imports += grouped.findall(source)
    return list(set(imports))


def _parse_notebook(abs_path):
    try:
        data = _json.loads(Path(abs_path).read_text(encoding="utf-8"))
        all_imports = []
        for cell in data.get("cells", []):
            if cell.get("cell_type") == "code":
                source = "".join(cell.get("source", []))
                all_imports.extend(_parse_python(source))
        return all_imports
    except Exception:
        return []