# Repository Visualiser



Name: Daksh Shah  
Enrollment no.: 24115132

---

An interactive dependency graph tool for exploring unfamiliar codebases. Parses a local repository, maps inter-file dependencies, calculates complexity metrics, and generates AI-powered plain-English explanations for any file — all rendered on a draggable, zoomable canvas.

![Repo-Visualiser](image.png)

---

## Features

- **Dependency Graph** — automatically extracts import relationships across Python, JavaScript, TypeScript, C, and C++ files and renders them as a directed node-edge graph
- **Interactive Canvas** — infinite, draggable, zoomable canvas powered by React Flow with a live minimap
- **AI File Summaries** — click any file node and ask Gemini 2.0 Flash to explain what it does in plain English
- **Smart Cache** — AI summaries are cached locally by SHA-256 content hash; unchanged files are never re-analysed
- **Complexity Metrics** — lines of code displayed per node for instant identification of bloated files
- **Per-language Colors** — Python, JavaScript, TypeScript, C, C++, and C/C++ headers each have distinct color schemes
- **Light / Dark Mode** — full theme support across canvas, nodes, panel, and toolbar
- **Resizable Side Panel** — drag the left edge of the AI panel between 300px and 600px wide

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.10+, FastAPI, Uvicorn |
| Parsing | **ast** (Python), **re** regex (JS/TS/C/C++) |
| AI | Google Gemini 2.0 Flash (**google-genai**) |
| Frontend | React 18, Vite |
| Visualisation | React Flow |
| Styling | Tailwind CSS v3 |
| Cache | Local **cache.json** keyed by SHA-256 hash |

---

## Project Structure

```
repo-visualiser/
├── backend/
│   ├── main.py            # FastAPI app — two endpoints + CORS
│   ├── traversal.py       # Recursive directory walker
│   ├── parser.py          # Language-specific import extractor
│   ├── graph_builder.py   # Resolves imports → nodes + edges
│   ├── ai_service.py      # Gemini API calls + cache management
│   ├── requirements.txt
│   └── .env               # GEMINI_API_KEY 
│
└── frontend/
    └── src/
        ├── components/
        │   ├── Canvas.jsx     # React Flow canvas
        │   ├── FileNode.jsx   # Custom draggable node card
        │   ├── SidePanel.jsx  # Resizable AI summary panel
        │   └── Toolbar.jsx    # Path input + theme toggle
        ├── hooks/
        │   ├── useGraph.js    # Graph fetch + state
        │   └── useExplain.js  # AI summary fetch + state
        ├── utils/
        │   └── transform.js   # Backend JSON → React Flow format
        └── App.jsx
```

---

## Getting Started

### Prerequisites

- Python 3.10+
- Node.js 18+
- A [Google Gemini API key](https://aistudio.google.com)

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/repo-visualiser.git
cd repo-visualiser
```

### 2. Set up the backend

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# Mac/Linux
source venv/bin/activate

pip install -r requirements.txt
```

Create a `.env` file inside `backend/`:

```
GEMINI_API_KEY=your_api_key_here
```

Start the backend server:

```bash
uvicorn main:app --reload --port 8000
```

### 3. Set up the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

### 4. Open the app

Navigate to `http://localhost:5173`, paste an absolute path to any local repository, and click **Analyse**.

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/graph?path=<dir>` | Returns full node-edge graph for a directory |
| `POST` | `/api/explain` | Returns AI summary for a file (`{ "abs_path": "..." }`) |
| `GET` | `/health` | Liveness check |

Interactive API docs available at `http://localhost:8000/docs` when the backend is running.

---

## Supported Languages

| Language | Import Syntax Detected |
|---|---|
| Python | `import x`, `from x import y`, relative imports |
| JavaScript | `import x from '...'`, `require('...')` |
| TypeScript | `import x from '...'`, `require('...')` |
| C | `#include "..."`, `#include <...>` |
| C++ | `#include "..."`, `#include <...>` |

---

## Limitations

**Parsing**
- Only detects statically declared imports — dynamic imports like `importlib.import_module()`, `require(variable)`, or `dlopen()` are not resolved
- No support for other languages (Rust, Go, Java, Ruby, etc.) in the current version
- C/C++ system headers (e.g. `<stdio.h>`) are detected but not linked as edges since they are not local files
- Monorepos with complex path aliases (e.g. Webpack `@/` aliases or TypeScript `paths` config) will not resolve correctly

**Graph Layout**
- Initial layout is a simple grid — no force-directed or hierarchical auto-layout. Large repos (100+ files) will require manual node organisation
- No ability to save or export the canvas layout between sessions

**AI Summaries**
- Summary quality depends on file size — very large files are truncated by the Gemini context window
- Requires an active internet connection and a valid Gemini API key with available quota
- Cache is stored as a local `cache.json` file and is machine-specific; it is not shared across team members

**General**
- Backend path resolution is filesystem-dependent — paths entered in the toolbar must be absolute and valid on the machine running the backend server
- No authentication or multi-user support — intended as a local developer tool only
- The frontend communicates with a locally running backend; there is no deployed/hosted version

---
