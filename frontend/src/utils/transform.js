// Layout constants
const NODE_WIDTH  = 200   
const NODE_HEIGHT = 80    
const H_GAP       = 60    
const V_GAP       = 60    
const COLS        = 6     

// Language colour map — used for the badge on each node card
export const LANGUAGE_COLOURS = {
  "Python":         { bg: "bg-blue-500/20",   text: "text-blue-300",   border: "border-blue-500/40"   },
  "JavaScript":     { bg: "bg-yellow-500/20", text: "text-yellow-300", border: "border-yellow-500/40" },
  "TypeScript":     { bg: "bg-cyan-500/20",   text: "text-cyan-300",   border: "border-cyan-500/40"   },
  "C":              { bg: "bg-purple-500/20", text: "text-purple-300", border: "border-purple-500/40" },
  "C++":            { bg: "bg-pink-500/20",   text: "text-pink-300",   border: "border-pink-500/40"   },
  "C/C++ Header":   { bg: "bg-rose-500/20",   text: "text-rose-300",   border: "border-rose-500/40"   },
  "default":        { bg: "bg-gray-500/20",   text: "text-gray-300",   border: "border-gray-500/40"   },
}

// Main transform function
/**
 * Transform raw backend graph json into reactflow nodes and edges
 * @param {Object} graphData  - { nodes: [...], edges: [...] } from the backend
 * @returns {Object}          - { nodes: [...], edges: [...] } for reactflow
 */

export function transformGraph(graphData) {
  if (!graphData || !graphData.nodes || !graphData.edges) {
    return { nodes: [], edges: [] }
  }

  const rfNodes = graphData.nodes.map((node, index) => {
    const col = index % COLS
    const row = Math.floor(index / COLS)

    return {
      id:       node.id,
      type:     "fileNode",          
      position: {
        x: col * (NODE_WIDTH  + H_GAP),
        y: row * (NODE_HEIGHT + V_GAP),
      },
      data: {
        filename: node.filename,
        rel_path: node.rel_path,
        abs_path: node.abs_path,
        language: node.language,
        loc:      node.loc,
      },
    }
  })

  const rfEdges = graphData.edges.map((edge) => ({
    id:           edge.id,
    source:       edge.source,
    target:       edge.target,
    type:         "smoothstep",      
    animated:     true,             
    style:        { stroke: "#6366f1", strokeWidth: 1.5 },  
    markerEnd:    {
      type:       "arrowclosed",
      color:      "#6366f1",
    },
  }))

  return { nodes: rfNodes, edges: rfEdges }
}

// Helper — get language colour or fall back to default
export function getLanguageColour(language) {
  return LANGUAGE_COLOURS[language] || LANGUAGE_COLOURS["default"]
}