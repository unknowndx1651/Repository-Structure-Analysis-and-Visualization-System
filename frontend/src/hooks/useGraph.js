import { useState, useCallback } from "react"
import axios from "axios"
import { transformGraph } from "../utils/transform"

/**
 * Fetches and transforms the dependency graph for a given directory path
 * @param {string} path - Absolute path to the local repository to analyse
 * @returns {Object} { nodes, edges, loading, error, fetchGraph }
 * fetchGraph() can be called manually to re-fetch (e.g. on refresh button click)
*/

export function useGraph() {
  const [nodes,   setNodes  ] = useState([])
  const [edges,   setEdges  ] = useState([])
  const [loading, setLoading] = useState(false)
  const [error,   setError  ] = useState(null)

  const fetchGraph = useCallback(async (path) => {
    if (!path || !path.trim()) {
      setError("Please enter a directory path.")
      return
    }

    setLoading(true)
    setError(null)
    setNodes([])
    setEdges([])

    try {
      const response = await axios.get("/api/graph", {
        params: { path: path.trim() },
      })
      const { nodes: rfNodes, edges: rfEdges } = transformGraph(response.data)

      if (rfNodes.length === 0) {
        setError("No supported source files found in that directory.")
        return
      }

      setNodes(rfNodes)
      setEdges(rfEdges)

    } catch (err) {
      
      const detail = err.response?.data?.detail
      setError(detail || "Failed to fetch graph. Is the backend running?")
    } finally {
      setLoading(false)
    }
  }, [])

  return { nodes, edges, loading, error, fetchGraph }
}