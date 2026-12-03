"use client";
import useEditor from "./EditorContext";
import { AlertTriangle, CheckCircle, Clock, Terminal } from "lucide-react";
import RunButton from "./RunButton";

const OutputPanel = () => {
  const { output, error, notice, isRunning } = useEditor();

  return (
    <div className="flex min-w-0 flex-col lg:min-h-0">
      {/* Header */}
      <div className="flex min-h-14 items-center justify-between gap-2 border-b border-white/10 px-4 py-2">
        <div className="text-sm font-medium text-white/80">Output</div>
        <RunButton />
      </div>

      {/* Output Area */}
      <div className="min-h-48 flex-1 overflow-auto p-4 text-sm">
        {isRunning ? (
          <OutputPanelSkeleton />
        ) : error ? (
          <div className="flex flex-col gap-2 text-red-300">
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle size={16} className="shrink-0" /> The run failed
            </div>
            <pre className="whitespace-pre-wrap break-words font-mono text-red-200/80">{error}</pre>
          </div>
        ) : notice ? (
          <div className="flex flex-col gap-2 text-amber-300">
            <div className="flex items-center gap-2 font-medium">
              <Clock size={16} className="shrink-0" /> Your code was not run
            </div>
            <p className="max-w-prose break-words text-amber-100/80">{notice}</p>
          </div>
        ) : output !== null ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 font-medium text-emerald-300">
              <CheckCircle size={16} className="shrink-0" /> The run finished
            </div>
            {output ? (
              <pre className="whitespace-pre-wrap break-words font-mono text-white/80">{output}</pre>
            ) : (
              <p className="font-mono text-white/50">(no output)</p>
            )}
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-white/50">
            <Terminal size={24} />
            <p className="max-w-[16rem]">Run your code to check it against the tests.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default OutputPanel;

const OutputPanelSkeleton = () => (
  <div className="flex animate-pulse flex-col gap-2">
    {["w-3/4", "w-1/2", "w-5/6", "w-2/3"].map((width) => (
      <div key={width} className={`h-4 rounded bg-white/10 ${width}`} />
    ))}
  </div>
);
