import { useState, useEffect } from "react"

export default function Toolbar({ onAnalyse, loading, error, nodeCount, edgeCount }) {
  const STORAGE_KEY = "repo-visualiser-last-path"

  const [path, setPath] = useState(() => localStorage.getItem(STORAGE_KEY) || "")
  const [light, setLight] = useState(() => localStorage.getItem("rv-theme") === "light")

  useEffect(() => { localStorage.setItem(STORAGE_KEY, path) }, [path])

  useEffect(() => {
    document.documentElement.classList.toggle("light", light)
    localStorage.setItem("rv-theme", light ? "light" : "dark")
  }, [light])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!loading) onAnalyse(path)
  }

  const hasGraph = nodeCount > 0

  const styles = {
    bar: {
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 30,
      display: "flex", alignItems: "center", gap: 12,
      padding: "0 16px", height: 49,
      background: "var(--bg-panel)",
      borderBottom: "1px solid var(--border)",
      boxShadow: "0 2px 12px rgba(0,0,0,0.12)",
    },
    brand: {
      display: "flex", alignItems: "center", gap: 8, flexShrink: 0,
    },
    brandBadge: {
      width: 28, height: 28, borderRadius: 6,
      background: "var(--accent)",
      display: "flex", alignItems: "center", justifyContent: "center",
      color: "#fff", fontSize: 11, fontWeight: 700,
    },
    brandText: {
      color: "var(--text-primary)", fontSize: 15, fontWeight: 700,
    },
    divider: {
      width: 1, height: 22, background: "var(--border)", flexShrink: 0,
    },
    input: {
      flex: 1,
      background: "var(--bg-input)",
      border: "1px solid var(--border)",
      borderRadius: 8,
      padding: "7px 12px",
      fontSize: 13,
      color: "var(--text-primary)",
      fontFamily: "monospace",
      outline: "none",
    },
    button: {
      flexShrink: 0,
      padding: "7px 20px",
      borderRadius: 8,
      fontSize: 14,
      fontWeight: 600,
      background: loading || !path.trim() ? "#4b5563" : "var(--accent)",
      color: "#fff",
      border: "none",
      cursor: loading || !path.trim() ? "not-allowed" : "pointer",
      display: "flex", alignItems: "center", gap: 8,
      opacity: loading || !path.trim() ? 0.5 : 1,
    },
    themeBtn: {
      flexShrink: 0,
      width: 34, height: 34,
      borderRadius: 8,
      border: "1px solid var(--border)",
      background: "var(--bg-input)",
      color: "var(--text-primary)",
      cursor: "pointer",
      fontSize: 16,
      display: "flex", alignItems: "center", justifyContent: "center",
    },
    stat: {
      display: "flex", alignItems: "center", gap: 6, flexShrink: 0,
    },
    statDot: {
      width: 8, height: 8, borderRadius: "50%", background: "var(--accent)",
    },
    statText: {
      fontSize: 13, color: "var(--text-muted)", fontFamily: "monospace",
    },
    errorBar: {
      position: "fixed", top: 49, left: 0, right: 0, zIndex: 30,
      padding: "8px 16px",
      background: "#450a0a",
      borderBottom: "1px solid #7f1d1d",
    },
    errorText: {
      color: "#f87171", fontSize: 13, fontFamily: "monospace",
    },
  }

  return (
    <>
      <div style={styles.bar}>
        {/* Brand */}
        <div style={styles.brand}>
          
          <span style={styles.brandText}>Repo Visualiser</span>
        </div>

        <div style={styles.divider} />

        {/* Path form */}
        <form onSubmit={handleSubmit} style={{ display: "flex", alignItems: "center", gap: 8, flex: 1 }}>
          <input
            type="text"
            value={path}
            onChange={(e) => setPath(e.target.value)}
            placeholder="Enter absolute path to a local repository..."
            style={styles.input}
            disabled={loading}
            spellCheck={false}
          />
          <button type="submit" disabled={loading || !path.trim()} style={styles.button}>
            {loading && (
              <div style={{ width: 14, height: 14, borderRadius: "50%", border: "2px solid #fff", borderTopColor: "transparent", animation: "spin 0.8s linear infinite" }} />
            )}
            {loading ? "Analysing..." : "Analyse"}
          </button>
        </form>

        {/* Stats */}
        {hasGraph && !loading && (
          <>
            <div style={styles.divider} />
            <div style={styles.stat}>
              <div style={styles.statDot} />
              <span style={styles.statText}>{nodeCount} files</span>
            </div>
            <div style={styles.stat}>
              <div style={{ ...styles.statDot, borderRadius: 2, transform: "rotate(45deg)" }} />
              <span style={styles.statText}>{edgeCount} deps</span>
            </div>
          </>
        )}

        {/* Theme toggle */}
        <button style={styles.themeBtn} onClick={() => setLight(l => !l)} title="Toggle light/dark mode">
          {light ? "🌙" : "☀️"}
        </button>
      </div>

      {error && !loading && (
        <div style={styles.errorBar}>
          <p style={styles.errorText}>{error}</p>
        </div>
      )}
    </>
  )
}