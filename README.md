# Repository Visualiser



Name: Daksh Shah  
Enrollment no.: 24115132

---

An interactive dependency graph tool for exploring unfamiliar codebases. Parses a local repository, maps inter-file dependencies, calculates complexity metrics, and generates AI-powered plain-English explanations for any file — all rendered on a draggable, zoomable canvas.

![Repo-Visualiser](image.png)

---

## Features

- **Dependency Graph** — automatically extracts import relationships across Python, JavaScript, TypeScript, C, and C++, and other language files and renders them as a directed node-edge graph
- **Interactive Canvas** — infinite, draggable, zoomable canvas powered by React Flow with a live minimap
- **AI File Summaries** — click any file node and ask Gemini 2.0 Flash to explain what it does in plain English
- **Smart Cache** — AI summaries are cached locally by SHA-256 content hash; unchanged files are never re-analysed
- **Complexity Metrics** — lines of code displayed per node for instant identification of bloated files
- **Per-language Colors** — Every Language has their own distinct color schemes
- **Light / Dark Mode** — full theme support across canvas, nodes, panel, and toolbar
- **Resizable Side Panel** — drag the left edge of the AI panel between 300px and 600px wide

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.10+, FastAPI, Uvicorn |
| Parsing | **ast** (Python), **re** regex (JS/TS/C/C++,Java,C#,Go,Jupyter NB) |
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
