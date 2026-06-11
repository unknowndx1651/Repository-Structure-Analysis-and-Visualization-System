import ast
import re
from pathlib import Path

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
    else:
        return []

# Language specific parsers definition:

def _parse_python(source: str) -> list[str]:
    """
    Use Python's ast module to extract imports
    Handles:
        import os
        import os, sys
        from pathlib import Path
        from . import utils          (relative imports)
        from ..config import setting (relative imports)
    """
    imports = []

    try:
        tree = ast.parse(source)
    except SyntaxError:
        # File may be Python 2 or have encoding issues - fallback
        return _parse_python_regex_fallback(source)

    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                imports.append(alias.name)
        elif isinstance(node, ast.ImportFrom):
            if node.module:
                # Prepend dots to represent relative depth, e.g. "..config"
                prefix = "." * (node.level or 0)
                imports.append(f"{prefix}{node.module}")
            elif node.level:
                # e.g "from . import utils" — module is None, only dots
                imports.append("." * node.level)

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
    """
    Regex-based parser for C and C++ files
    Handles:
        #include "myheader.h"     (local/project includes)
        #include <stdio.h>        (system includes)
    """
    pattern = re.compile(r'#include\s+[<"]([^>"]+)[>"]', re.MULTILINE)
    return pattern.findall(source)