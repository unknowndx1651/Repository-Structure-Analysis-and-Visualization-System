import { useState, useCallback } from "react"
import axios from "axios"

/**
 * Fetches an AI-generated plain-English summary for a given source file
 * @returns {Object} { summary, cached, loading, error, explain, reset }
 * explain(absPath) triggers a POST /api/explain request
 * reset() clears all state — used when the side panel is closed
*/

export function useExplain() {
  const [summary, setSummary] = useState(null)
  const [cached,  setCached ] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error,   setError  ] = useState(null)

  const explain = useCallback(async (absPath) => {
    if (!absPath) return

    setLoading(true)
    setError(null)
    setSummary(null)
    setCached(false)

    try {
      const response = await axios.post("/api/explain", {
        abs_path: absPath,
      })

      setSummary(response.data.summary)
      setCached(response.data.cached)

    } catch (err) {
      const detail = err.response?.data?.detail

      // Error Codes
      if (err.response?.status === 503) {
        setError("Gemini API key is not configured. Add it to backend/.env.")
      } else if (err.response?.status === 502) {
        setError("Gemini API call failed. Check your API key and quota.")
      } else if (err.response?.status === 400) {
        setError(detail || "File not found.")
      } else {
        setError(detail || "Failed to generate summary.")
      }
    } finally {
      setLoading(false)
    }
  }, [])

  const reset = useCallback(() => {
    setSummary(null)
    setCached(false)
    setLoading(false)
    setError(null)
  }, [])

  return { summary, cached, loading, error, explain, reset }
}