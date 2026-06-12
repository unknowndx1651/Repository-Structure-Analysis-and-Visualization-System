import { memo } from "react"
import { Handle, Position } from "reactflow"
import { getLanguageColour } from "../utils/transform"

/**
 * Custom Reactflow node rendered for every source file
 * Props injected automatically by React Flow:
 *   data     — the object we put in node.data during transform
 *   selected — true when the node is clicked/selected
*/
function FileNode({ data, selected }) {
  const colour = getLanguageColour(data.language)

  return (
    <>
      {/* Target handle — top of card. Edges pointing TO this file attach here*/}

      <Handle
        type="target"
        position={Position.Top}
        className="!bg-indigo-400 !border-indigo-600 !w-2 !h-2"
      />

      {/* Card */}

      <div
        className={`
          w-[200px] rounded-lg border px-3 py-2.5
          bg-gray-900 text-white
          transition-all duration-150 cursor-pointer
          ${selected
            ? "border-indigo-400 shadow-lg shadow-indigo-500/30 ring-1 ring-indigo-400"
            : "border-gray-700 hover:border-gray-500"
          }
        `}
      >
        {/* Language badge */}

        <div className="flex items-center justify-between mb-1.5">
          <span
            className={`
              text-[10px] font-semibold px-1.5 py-0.5 rounded
              border ${colour.bg} ${colour.text} ${colour.border}
            `}
          >
            {data.language}
          </span>

          {/* Lines of code */}

          <span className="text-[10px] text-gray-500 font-mono">
            {data.loc} loc
          </span>
        </div>

        {/* Filename */}

        <p
          className="text-xs font-semibold text-gray-100 truncate"
          title={data.rel_path}   // full path on hover
        >
          {data.filename}
        </p>

        {/* Relative path — dimmed, truncated */}
        <p className="text-[10px] text-gray-500 truncate mt-0.5">
          {data.rel_path}
        </p>
      </div>

      {/* Source handle — bottom of card. Edges FROM this file originate here */}

      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-indigo-400 !border-indigo-600 !w-2 !h-2"
      />
    </>
  )
}
// memo prevents re-rendering nodes that haven't changed when the canvas updates
export default memo(FileNode)