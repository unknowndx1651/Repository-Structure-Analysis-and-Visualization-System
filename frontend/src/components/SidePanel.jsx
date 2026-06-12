import { useEffect, useState, useRef, useCallback } from "react"
import { getLanguageColour } from "../utils/transform"

const MIN_WIDTH = 300
const MAX_WIDTH = 600
const DEFAULT_WIDTH = 380

export default function SidePanel({
  selectedNode, summary, cached,
  loading, error, explain, onClose,
}) {
  const isOpen = Boolean(selectedNode)
  const data   = selectedNode?.data

  const [width, setWidth]       = useState(DEFAULT_WIDTH)
  const dragging                = useRef(false)
  const startX                  = useRef(0)
  const startWidth              = useRef(DEFAULT_WIDTH)

  // Resize drag logic 
  const onMouseDown = useCallback((e) => {
    dragging.current   = true
    startX.current     = e.clientX
    startWidth.current = width
    document.body.style.cursor    = "ew-resize"
    document.body.style.userSelect = "none"
  }, [width])

  useEffect(() => {
    const onMouseMove = (e) => {
      if (!dragging.current) return
      const delta    = startX.current - e.clientX
      const newWidth = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, startWidth.current + delta))
      setWidth(newWidth)
    }
    const onMouseUp = () => {
      dragging.current = false
      document.body.style.cursor     = ""
      document.body.style.userSelect = ""
    }
    window.addEventListener("mousemove", onMouseMove)
    window.addEventListener("mouseup",   onMouseUp)
    return () => {
      window.removeEventListener("mousemove", onMouseMove)
      window.removeEventListener("mouseup",   onMouseUp)
    }
  }, [])


  //  Escape key 
  useEffect(() => {
    const fn = (e) => { if (e.key === "Escape" && isOpen) onClose() }
    window.addEventListener("keydown", fn)
    return () => window.removeEventListener("keydown", fn)
  }, [isOpen, onClose])

  const colour = data ? getLanguageColour(data.language) : null

  return (
    <>
      {/* Invisible backdrop */}
      <div
        style={{ position: "fixed", inset: 0, zIndex: 39, pointerEvents: isOpen ? "auto" : "none" }}
        onClick={onClose}
      />

      {/* Panel */}
      <div style={{
        position:      "fixed",
        top: 0, right: 0,
        height:        "100%",
        width:         width,
        zIndex:        40,
        background:    "var(--bg-panel)",
        borderLeft:    "1px solid var(--border)",
        display:       "flex",
        flexDirection: "column",
        transform:     isOpen ? "translateX(0)" : "translateX(100%)",
        transition:    dragging.current ? "none" : "transform 0.25s ease-in-out",
        boxShadow:     isOpen ? "-8px 0 32px rgba(0,0,0,0.15)" : "none",
      }}>

        {/* ── Resize handle ── */}
        <div
          onMouseDown={onMouseDown}
          style={{
            position:   "absolute",
            left:       0, top: 0, bottom: 0,
            width:      6,
            cursor:     "ew-resize",
            zIndex:     21,
            display:    "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* Visual grip dots */}
          <div style={{
            width: 3, height: 32,
            borderRadius: 99,
            background: "var(--border)",
            transition: "background 0.15s",
          }} />
        </div>

        {/* ── Header ── */}
        <div style={{
          padding: "18px 20px 14px 24px",
          borderBottom: "1px solid var(--border)",
          display: "flex", alignItems: "flex-start", justifyContent: "space-between",
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* File icon + name */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 16 }}>
                {data?.language === "Python" ? "🐍"
                  : data?.language?.startsWith("Java") ? "🟨"
                  : data?.language?.startsWith("Type") ? "🔷"
                  : "📄"}
              </span>
              <p style={{
                color: "var(--text-primary)", fontWeight: 700, fontSize: 15,
                margin: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
              }}>
                {data?.filename ?? ""}
              </p>
            </div>
            <p style={{
              color: "var(--text-muted)", fontSize: 12, margin: 0,
              whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
              paddingLeft: 24,
            }}>
              {data?.rel_path ?? ""}
            </p>
          </div>

          <button onClick={onClose} style={{
            marginLeft: 12, color: "var(--text-muted)",
            background: "var(--bg-input)", border: "1px solid var(--border)",
            cursor: "pointer", fontSize: 13, lineHeight: 1,
            padding: "4px 8px", borderRadius: 6,
            transition: "all 0.15s",
          }}>
            ✕ Esc
          </button>
        </div>

        {/* ── Metadata chips ── */}
        {data && colour && (
          <div style={{
            display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap",
            padding: "10px 20px", borderBottom: "1px solid var(--border)",
          }}>
            <span style={{
              fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 99,
              background: "var(--lang-bg)", color: "var(--lang-text)",
              border: "1px solid var(--accent)",
            }}>
              {data.language}
            </span>

            <span style={{
              fontSize: 12, color: "var(--text-muted)",
              fontFamily: "monospace",
              background: "var(--bg-input)",
              border: "1px solid var(--border)",
              padding: "2px 8px", borderRadius: 99,
            }}>
              {data.loc} lines
            </span>

            {cached && summary && (
              <span style={{
                marginLeft: "auto", fontSize: 11, fontWeight: 700,
                padding: "3px 9px", borderRadius: 99,
                border: "1px solid #16a34a", background: "#dcfce7", color: "#15803d",
                display: "flex", alignItems: "center", gap: 4,
              }}>
                Cached
              </span>
            )}
          </div>
        )}

        {/* ── Body ── */}
        <div style={{ flex: 1, overflowY: "auto", padding: "20px 20px" }}>

          {/* Loading */}
          {loading && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 14 }}>
              <div style={{
                width: 36, height: 36, borderRadius: "50%",
                border: "3px solid var(--lang-bg)",
                borderTopColor: "var(--accent)",
                animation: "spin 0.8s linear infinite",
              }} />
              <p style={{ color: "var(--text-muted)", fontSize: 13, margin: 0 }}>Asking Gemini...</p>
              <p style={{ color: "var(--text-muted)", fontSize: 11, margin: 0, opacity: 0.6 }}>This may take a few seconds</p>
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div style={{
              borderRadius: 10, border: "1px solid #fca5a5",
              background: "#fef2f2", padding: "14px 16px", marginBottom: 16,
            }}>
              <p style={{ color: "#dc2626", fontSize: 13, lineHeight: 1.6, margin: 0, fontWeight: 600 }}>
                ⚠ Error
              </p>
              <p style={{ color: "#dc2626", fontSize: 12, lineHeight: 1.6, margin: "6px 0 0", opacity: 0.85 }}>
                {error}
              </p>
            </div>
          )}

          {/* Summary */}
          {!loading && !error && summary && (
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
                <p style={{
                  fontSize: 10, fontWeight: 800, color: "var(--text-muted)",
                  textTransform: "uppercase", letterSpacing: "0.12em", margin: 0,
                }}>
                  AI Summary
                </p>
                <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
              </div>

              {/* Split into sentences for better readability */}
              {summary.split(/(?<=[.!?])\s+/).map((sentence, i) => (
                <div key={i} style={{
                  display: "flex", gap: 10, marginBottom: 14,
                  padding: "10px 12px", borderRadius: 8,
                  background: "var(--bg-input)",
                  border: "1px solid var(--border)",
                }}>
                  <span style={{
                    fontSize: 10, fontWeight: 800, color: "var(--accent)",
                    marginTop: 2, flexShrink: 0,
                    width: 18, height: 18, borderRadius: "50%",
                    background: "var(--lang-bg)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    {i + 1}
                  </span>
                  <p style={{
                    color: "var(--text-secondary)", fontSize: 13,
                    lineHeight: 1.75, margin: 0,
                  }}>
                    {sentence}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Idle */}
          {!loading && !error && !summary && (
            <div style={{
              display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center",
              height: "100%", gap: 12, textAlign: "center",
            }}>
              <div style={{
                width: 56, height: 56, borderRadius: 16,
                background: "var(--lang-bg)",
                border: "1px solid var(--border)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 26,
              }}>
                ✨
              </div>
              <p style={{ color: "var(--text-primary)", fontSize: 14, fontWeight: 700, margin: 0 }}>
                AI explanation ready
              </p>
              <p style={{ color: "var(--text-muted)", fontSize: 13, margin: 0, lineHeight: 1.65, maxWidth: 240 }}>
                Click to get Gemini Explanation of the selected file.
              </p>
            </div>
          )}
        </div>

        {/* ── Footer with button ── */}
        <div style={{
          padding: "14px 20px 18px",
          borderTop: "1px solid var(--border)",
          display: "flex", flexDirection: "column", gap: 10,
          background: "var(--bg-panel)",
        }}>
          <button
            onClick={() => data?.abs_path && explain(data.abs_path)}
            disabled={loading || !data}
            style={{
              width: "100%", padding: "11px 0",
              borderRadius: 10, border: "none",
              background: loading || !data
                ? "var(--border)"
                : summary
                ? "var(--bg-input)"
                : "var(--accent)",
              color: loading || !data
                ? "var(--text-muted)"
                : summary
                ? "var(--accent)"
                : "#fff",
              fontSize: 14, fontWeight: 700,
              cursor: loading || !data ? "not-allowed" : "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              transition: "all 0.15s",
              border: summary && !loading ? "1px solid var(--accent)" : "none",
            }}
          >
            {loading ? (
              <>
                <div style={{ width: 14, height: 14, borderRadius: "50%", border: "2px solid currentColor", borderTopColor: "transparent", animation: "spin 0.8s linear infinite" }} />
                Asking Gemini...
              </>
            ) : summary
              ? "↺  Re-explain this file"
              : "✨  Explain with AI"
            }
          </button>

          <p style={{ fontSize: 11, color: "var(--text-muted)", textAlign: "center", margin: 0 }}>
            Gemini 2.0 Flash · Esc to close
          </p>
        </div>

      </div>
    </>
  )
}