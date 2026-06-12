import { useEffect } from "react"
import { getLanguageColour } from "../utils/transform"
/**
 * Sliding right panel that shows AI summary for the selected file
 * Properties:
 *   selectedNode  — the full React Flow node object that was clicked, or null
 *   explain       — function from useExplain to trigger the API call
 *   summary       — the AI summary string, or null
 *   cached        — boolean, true if summary came from local cache
 *   loading       — boolean, true while the API call is in progress
 *   error         — error string, or null
 *   onClose       — function to call when the panel is closed
*/
export default function SidePanel({
    selectedNode,
    explain,
    summary,
    cached,
    loading,
    error,
    onClose,
}) {
    const isOpen = Boolean(selectedNode)
    const data = selectedNode?.data

    // Trigger AI summary whenever the selected file changes
    useEffect(() => {
        if (selectedNode && data?.abs_path) {
            explain(data.abs_path)
        }
    }, [selectedNode?.id])  

    // Close on Escape key
    useEffect(() => {
        const handleKey = (e) => {
            if (e.key === "Escape" && isOpen) onClose()
        }
        window.addEventListener("keydown", handleKey)
        return () => window.removeEventListener("keydown", handleKey)
    }, [isOpen, onClose])

    const colour = data ? getLanguageColour(data.language) : null

    return (
        <>
            {/* Backdrop — clicking it closes the panel */}

            <div
                className={`
          fixed inset-0 z-10 transition-opacity duration-200
          ${isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}
        `}
                onClick={onClose}
            />

            {/* Panel */}
            <div
                className={`
          fixed top-0 right-0 h-full w-[360px] z-20
          bg-gray-900 border-l border-gray-700
          flex flex-col
          transition-transform duration-250 ease-in-out
          ${isOpen ? "translate-x-0" : "translate-x-full"}
        `}
            >
                {/* Header*/}
                <div className="flex items-start justify-between px-5 py-4 border-b border-gray-700">
                    <div className="flex-1 min-w-0">
                        <p className="text-white font-semibold text-sm truncate">
                            {data?.filename ?? ""}
                        </p>
                        <p className="text-gray-500 text-xs truncate mt-0.5">
                            {data?.rel_path ?? ""}
                        </p>
                    </div>

                    {/* Close button */}
                    <button
                        onClick={onClose}
                        className="ml-3 text-gray-500 hover:text-white transition-colors text-lg leading-none mt-0.5"
                        aria-label="Close panel"
                    >
                        ✕
                    </button>
                </div>

                {/* Metadata row*/}
                {data && (
                    <div className="flex items-center gap-2 px-5 py-3 border-b border-gray-700/50">
                        {/* Language badge */}
                        <span
                            className={`
                text-[10px] font-semibold px-2 py-0.5 rounded border
                ${colour.bg} ${colour.text} ${colour.border}
              `}
                        >
                            {data.language}
                        </span>

                        {/* LoC */}
                        <span className="text-xs text-gray-500 font-mono">
                            {data.loc} lines of code
                        </span>

                        {/* Cached badge only shown when summary came from cache */}
                        {cached && summary && (
                            <span className="ml-auto text-[10px] font-semibold px-2 py-0.5 rounded border bg-green-500/10 text-green-400 border-green-500/30">
                                Cached
                            </span>
                        )}
                    </div>
                )}

                {/* Body — loading / error / summary*/}
                <div className="flex-1 overflow-y-auto px-5 py-4">

                    {/* Loading */}
                    {loading && (
                        <div className="flex flex-col items-center justify-center h-full gap-3">
                            <div className="w-7 h-7 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin" />
                            <p className="text-gray-500 text-xs">Asking Gemini...</p>
                        </div>
                    )}

                    {/* Error */}
                    {!loading && error && (
                        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3">
                            <p className="text-red-400 text-xs leading-relaxed">{error}</p>
                        </div>
                    )}

                    {/* Summary */}
                    {!loading && !error && summary && (
                        <div>
                            <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-widest mb-3">
                                AI Summary
                            </p>
                            <p className="text-gray-200 text-sm leading-relaxed">
                                {summary}
                            </p>
                        </div>
                    )}

                    {/* Empty state — panel open but nothing loaded yet */}
                    {!loading && !error && !summary && (
                        <div className="flex items-center justify-center h-full">
                            <p className="text-gray-600 text-xs">Select a file to generate a summary.</p>
                        </div>
                    )}

                </div>

                {/* Footer*/}
                <div className="px-5 py-3 border-t border-gray-700/50">
                    <p className="text-[10px] text-gray-600 text-center">
                        Powered by Gemini 2.0 Flash · Press Esc to close
                    </p>
                </div>
            </div>
        </>
    )
}