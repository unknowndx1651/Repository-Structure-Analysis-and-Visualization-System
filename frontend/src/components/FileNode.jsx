import { memo } from "react"
import { Handle, Position } from "reactflow"

const LANG_STYLES = {
  "Python": { bg: "#dbeafe", text: "#1d4ed8", border: "#93c5fd", },
  "JavaScript": { bg: "#fef9c3", text: "#a16207", border: "#fde047", },
  "TypeScript": { bg: "#cffafe", text: "#0e7490", border: "#67e8f9", },
  "C": { bg: "#ede9fe", text: "#6d28d9", border: "#c4b5fd", },
  "C++": { bg: "#fce7f3", text: "#be185d", border: "#f9a8d4", },
  "C/C++ Header": { bg: "#fee2e2", text: "#b91c1c", border: "#fca5a5", },
  "default": { bg: "#f3f4f6", text: "#374151", border: "#d1d5db", },
}

// Dark mode
const LANG_STYLES_DARK = {
  "Python": { bg: "#1e3a5f", text: "#93c5fd", border: "#2563eb" },
  "JavaScript": { bg: "#3d2e00", text: "#fde047", border: "#ca8a04" },
  "TypeScript": { bg: "#0c3344", text: "#67e8f9", border: "#0891b2" },
  "C": { bg: "#2e1f5e", text: "#c4b5fd", border: "#7c3aed" },
  "C++": { bg: "#4a1030", text: "#f9a8d4", border: "#be185d" },
  "C/C++ Header": { bg: "#450a0a", text: "#fca5a5", border: "#b91c1c" },
  "default": { bg: "#1f2937", text: "#9ca3af", border: "#374151" },
}

function FileNode({ data, selected }) {
  const isLight = document.documentElement.classList.contains("light")
  const styles = isLight ? LANG_STYLES : LANG_STYLES_DARK
  const lang = styles[data.language] ?? styles["default"]
  const light = LANG_STYLES[data.language] ?? LANG_STYLES["default"]

  return (
    <>
      <Handle
        type="target"
        position="top"
        style={{
          background: lang.border,
          border: `2px solid var(--bg-node)`,
          width: 8, height: 8, top: -4,
        }}
      />

      <div style={{
        width: 220,
        borderRadius: 12,
        border: `1.5px solid ${selected ? lang.border : "var(--node-border)"}`,
        background: "var(--bg-node)",
        padding: "10px 14px 12px",
        cursor: "pointer",
        boxShadow: selected
          ? `0 0 0 3px ${lang.border}55, 0 4px 16px rgba(0,0,0,0.15)`
          : "0 2px 8px rgba(0,0,0,0.08)",
        transition: "border-color 0.15s, box-shadow 0.15s",
        position: "relative",
        overflow: "hidden",
      }}>

        {/* Top accent bar */}
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0,
          height: selected ? 3 : 2,
          background: lang.border,
          borderRadius: "12px 12px 0 0",
          opacity: selected ? 1 : 0.6,
        }} />

        {/* Top row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8, marginTop: 2 }}>
          <span style={{
            fontSize: 10, fontWeight: 800,
            padding: "2px 8px", borderRadius: 99,
            background: lang.bg,
            color: lang.text,
            border: `1px solid ${lang.border}`,
            letterSpacing: "0.03em",
          }}>
            {light.emoji} {data.language}
          </span>
          <span style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "monospace" }}>
            {data.loc} loc
          </span>
        </div>

        {/* Divider */}
        <div style={{ height: 1, background: "var(--border)", marginBottom: 8, opacity: 0.5 }} />

        {/* Filename */}
        <p style={{
          fontSize: 13, fontWeight: 700,
          color: "var(--text-primary)",
          margin: 0,
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
        }} title={data.rel_path}>
          {data.filename}
        </p>

        {/* Rel path */}
        <p style={{
          fontSize: 10, color: "var(--text-muted)",
          margin: "3px 0 0",
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          fontFamily: "monospace",
        }}>
          {data.rel_path}
        </p>
      </div>

      <Handle
        type="source"
        position="bottom"
        style={{
          background: lang.border,
          border: `2px solid var(--bg-node)`,
          width: 8, height: 8, bottom: -4,
        }}
      />
    </>
  )
}

export default memo(FileNode)