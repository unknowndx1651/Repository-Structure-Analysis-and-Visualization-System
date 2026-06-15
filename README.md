# Repository Visualiser


Name : Shah Daksh Akhil  
Enrollment no. : 24115132  

Demo Video Link: https://youtu.be/dLtXxmrT4fk

---

A local-first developer tool that parses any Git repository and renders an interactive dependency graph — showing exactly how files import each other, how complex each file is, and what each file does in plain English. Built for developers who need to onboard into unfamiliar codebases quickly.

![Repo-Visualiser](image.png)
---

## Features

- **Automatic Dependency Extraction** — statically parses import statements across 9 file types without executing any code
- **Interactive Canvas** — infinite, draggable, zoomable graph powered by React Flow with a live minimap
- **Per-Language Colour Coding** — each language has a distinct colour scheme across nodes, badges, and selection highlights
- **AI File Summaries** — click any node and ask Gemini 2.0 Flash to explain what that file does in plain English
- **Smart Cache** — AI summaries are cached locally by SHA-256 content hash; a file is only re-analysed when its contents change
- **Lines of Code Metric** — displayed per node; notebook LoC counts only actual code cell lines, not JSON structure
- **Resizable Side Panel** — drag the left edge of the AI panel between 300px and 600px
- **Light / Dark Mode** — full theme toggle across canvas, nodes, panel, and toolbar
- **34-test suite** — unit tests for all parsers and integration tests for graph resolution across all supported languages

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.10+, FastAPI, Uvicorn |
| Parsing | `ast` (Python/Notebook), `re` regex (all other languages) |
| AI | Google Gemini 2.0 Flash via `google-genai` |
| Cache | Local `cache.json` keyed by SHA-256 content hash |
| Frontend | React 18, Vite |
| Visualisation | React Flow |
| Styling | Tailwind CSS v3 |

---

## Supported Languages

| Language | Parsing Method | Import Syntax Detected |
|---|---|---|
| Python | AST-based | `import x`, `from x import y`, relative imports |
| JavaScript | Regex | `import x from '...'`, `require('...')` |
| TypeScript | Regex | `import x from '...'`, `require('...')` |
| C | Regex | `#include "..."`, `#include <...>` |
| C++ | Regex | `#include "..."`, `#include <...>` |
| Java | Regex | `import com.example.Class` |
| C# | Regex | `using Namespace.Class` |
| Go | Regex (single + grouped) | `import "pkg"`, `import ( "pkg" )` |
| Jupyter Notebook | JSON + AST | Python imports extracted from code cells only |

---

## Project Structure

```
repo-visualiser/
├── backend/
│   ├── main.py              # FastAPI app — REST endpoints + CORS config
│   ├── traversal.py         # Recursive directory walker + LoC counter
│   ├── parser.py            # Language-specific import extractor
│   ├── graph_builder.py     # Resolves imports → nodes + edges
│   ├── ai_service.py        # Gemini API calls + SHA-256 cache management
│   ├── requirements.txt
│   ├── pytest.ini
│   ├── .env                 # GEMINI_API_KEY 
│   └── tests/
│       ├── test_parser.py
│       ├── test_graph_builder.py
│       └── fixtures/        # Sample source files per language for testing
│
└── frontend/
    └── src/
        ├── components/
        │   ├── Canvas.jsx       # React Flow canvas, minimap, controls
        │   ├── FileNode.jsx     # Custom draggable node card
        │   ├── SidePanel.jsx    # Resizable AI summary panel
        │   └── Toolbar.jsx      # Path input, analyse button, theme toggle
        ├── hooks/
        │   ├── useGraph.js      # Fetches and transforms graph data
        │   └── useExplain.js    # Handles AI summary requests + state
        ├── utils/
        │   └── transform.js     # Converts backend JSON to React Flow format
        └── App.jsx              # Root component, layout, shared state
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/graph?path=<dir>` | Traverses directory and returns full node-edge graph |
| `POST` | `/api/explain` | Returns AI summary for a file `{ "abs_path": "..." }` |
| `GET` | `/health` | Liveness check — returns `{ "status": "ok" }` |

Interactive API docs (Swagger UI) are available at `http://localhost:8000/docs` when the backend is running.

---

## Prerequisites

- Python 3.10 or higher
- Node.js 18 or higher
- A Google Gemini API key

---

## Setup and Running

### 1. Clone the repository

```bash
git clone https://github.com/unknowndx1651/Repository-Structure-Analysis-and-Visualization-System.git
cd Repository-Structure-Analysis-and-Visualization-System
```

### 2. Backend setup

```bash
cd backend

# Create and activate virtual environment
python -m venv venv

# Windows
venv\Scripts\activate
# Mac/Linux
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

Create a `.env` file inside `backend/`:

```
GEMINI_API_KEY = put_your_gemini_api_key_here
```

Start the backend server:

```bash
uvicorn main:app --reload --port 8000
```

The backend is ready when you see:
```
INFO: Uvicorn running on http://127.0.0.1:8000
```

Verify it is live at: `http://localhost:8000/health` → `{ "status": "ok" }`

### 3. Frontend setup

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend is ready when you see:
```
VITE ready on http://localhost:5173
```

### 4. Using the app

1. Open `http://localhost:5173` in your browser
2. Paste the **absolute path** to any local repository into the toolbar
3. Click **Analyse**
4. Click any node to open the detail panel
5. Click **✨ Explain with AI** to generate a Gemini summary

---

## Assumptions and Additional Notes

- **Static analysis only** — the tool reads file text without executing any code. This is intentional for security; dynamic imports are out of scope
- **Local files only** — only imports that resolve to a file within the scanned directory produce edges. External library imports (e.g. `numpy`, `react`) are detected but produce no edges
- **Notebook LoC** — for `.ipynb` files, Lines of Code counts only non-empty lines inside `code` type cells, not the surrounding JSON structure
- **AI cache** — the cache is keyed to the SHA-256 hash of file content, not the filename. Renaming a file without changing it serves the cached summary instantly. Changing even one character invalidates it
- **Path must be absolute** — the toolbar accepts absolute paths only (e.g. `C:\Users\name\project` or `/home/name/project`). Relative paths will return a 400 error
- **Both servers must run simultaneously** — the React frontend proxies all `/api/` requests to the FastAPI backend on port 8000 via Vite's dev server proxy

---

## Limitations

**Parsing**
- Dynamic imports (`importlib.import_module()`, `require(variable)`) are not resolved
- C/C++ system headers and Java/Go stdlib imports are detected but produce no edges
- TypeScript path aliases (`@/`) and Webpack module resolution are not supported

**Graph**
- Initial layout is a flat grid — no force-directed or hierarchical auto-layout
- Node positions are not saved between sessions and cannot be exported

**AI**
- Very large files may be truncated by the Gemini context window
- Requires an active internet connection and a valid API key with available quota
- `cache.json` is machine-local and not shared across team members

**General**
- Directory path must be absolute and valid on the machine running the backend
- No authentication, no multi-user support — local developer tool only
- No hosted version; both servers must be running locally

