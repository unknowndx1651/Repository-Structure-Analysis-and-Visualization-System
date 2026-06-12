import { useState, useCallback } from "react"
import { useGraph }   from "./hooks/useGraph"
import { useExplain } from "./hooks/useExplain"
import Toolbar   from "./components/Toolbar"
import Canvas    from "./components/Canvas"
import SidePanel from "./components/SidePanel"

export default function App() {
  const { nodes, edges, loading: graphLoading, error: graphError, fetchGraph } = useGraph()
  const { summary, cached, loading: explainLoading, error: explainError, explain, reset: resetExplain } = useExplain()

  const [selectedNode, setSelectedNode] = useState(null)

  const handleNodeClick = useCallback((node) => {
  console.log("Node clicked:", node)   
  setSelectedNode(node)
  resetExplain()
}, [resetExplain])

  const handlePanelClose = useCallback(() => {
    setSelectedNode(null)
    resetExplain()
  }, [resetExplain])

  return (
    <div style={{ width: "100vw", height: "100vh", overflow: "hidden", background: "var(--bg-base)" }}>
      <Toolbar
        onAnalyse={fetchGraph}
        loading={graphLoading}
        error={graphError}
        nodeCount={nodes.length}
        edgeCount={edges.length}
      />
      <div style={{
        position: "fixed",
        top:      graphError ? 89 : 49,
        left: 0, right: 0, bottom: 0,
      }}>
        <Canvas
          nodes={nodes}
          edges={edges}
          loading={graphLoading}
          onNodeClick={handleNodeClick}
        />
      </div>
      <SidePanel
        selectedNode={selectedNode}
        summary={summary}
        cached={cached}
        loading={explainLoading}
        error={explainError}
        explain={explain}
        onClose={handlePanelClose}
      />
    </div>
  )
}