import { useCallback, useMemo, useEffect } from "react"
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  BackgroundVariant,
} from "reactflow"
import FileNode from "./FileNode"

const nodeTypes = { fileNode: FileNode }

export default function Canvas({ nodes: inputNodes, edges: inputEdges, loading, onNodeClick }) {

  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])

  useEffect(() => { setNodes(inputNodes) }, [inputNodes])
  useEffect(() => { setEdges(inputEdges) }, [inputEdges])

  const handleNodeClick = useCallback((_, node) => {
    onNodeClick(node)
  }, [onNodeClick])

  if (loading) {
    return (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12, background: "var(--bg-base)" }}>
        <div style={{ width: 32, height: 32, borderRadius: "50%", border: "2px solid var(--accent)", borderTopColor: "transparent", animation: "spin 0.8s linear infinite" }} />
        <p style={{ color: "var(--text-muted)", fontSize: 14 }}>Analysing repository...</p>
      </div>
    )
  }

  if (!loading && inputNodes.length === 0) {
    return (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16, background: "var(--bg-base)" }}>
        <div style={{ width: 64, height: 64, borderRadius: 16, background: "var(--lang-bg)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30 }}>
          🗂️
        </div>
        <div style={{ textAlign: "center" }}>
          <p style={{ color: "var(--text-primary)", fontSize: 15, fontWeight: 600, margin: 0 }}>No repository loaded</p>
          <p style={{ color: "var(--text-muted)", fontSize: 13, marginTop: 6 }}>Enter an absolute path above and click Analyse</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ width: "100%", height: "100%" }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.05}
        maxZoom={2.5}
        deleteKeyCode={null}
        // key prop forces React Flow to re-render when theme changes
        style={{ background: "var(--bg-base)" }}
      >
        {/* Background dot color reads from a CSS variable set per theme */}
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1.5}
          color="var(--bg-dots)"
        />
        <Controls style={{ background: "var(--bg-panel)", border: "1px solid var(--border)" }} />
        <MiniMap
          nodeColor={(node) => {
            const colours = {
              "Python":       "#3b82f6",
              "JavaScript":   "#eab308",
              "TypeScript":   "#06b6d4",
              "C":            "#a855f7",
              "C++":          "#ec4899",
              "C/C++ Header": "#f43f5e",
            }
            return colours[node.data?.language] || "#6b7280"
          }}
          style={{ background: "var(--bg-panel)", border: "1px solid var(--border)" }}
          maskColor="var(--minimap-mask)"
        />
      </ReactFlow>
    </div>
  )
}