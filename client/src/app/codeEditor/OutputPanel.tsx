"use client";
import useEditor from "./EditorContext";
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Copy,
  Terminal,
} from "lucide-react";
import RunButton from "./RunButton";

const OutputPanel = () => {
  const { output, error, isRunning } = useEditor();

  // TODO: loading skeleton
  return (
    <div className="relative bg-lms-black-400 rounded-xl p-4 outline outline-gray-800/50 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-[#12162e] ring-1 ring-gray-800/50">
            <Terminal className="w-4 h-4 text-lms-purple-500" />
          </div>
          <div className="label-sm text-white/80">Output</div>
        </div>
        <RunButton />
      </div>

      {/* Output Area */}
      <div className="relative">
        <div className="relative bg-[#12162e] backdrop-blur-sm border border-[#313244] rounded-xl p-4 h-[70vh] overflow-auto label-sm">
          {isRunning ? (
            <OutputPanelSkeleton />
          ) : error ? (
            <div className="flex items-start gap-3 text-red-400">
              <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-1" />
              <div className="space-y-1">
                <div className="font-medium">Execution Error</div>
                <pre className="whitespace-pre-wrap text-red-400/80">
                  {error}
                </pre>
              </div>
            </div>
          ) : output ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 mb-3">
                <CheckCircle className="w-5 h-5" />
                <span className="font-medium">Execution Successful</span>
              </div>
              <pre className="whitespace-pre-wrap text-gray-300">{output}</pre>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-gray-500">
              <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-gray-800/50 ring-1 ring-gray-700/50 mb-4">
                <Clock className="w-6 h-6" />
              </div>
              <p className="text-center">
                Run your code to see the output here...
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OutputPanel;

const OutputPanelSkeleton = () => (
  <div className="space-y-4 animate-pulse">
    <div className="space-y-2">
      <div className="h-4 bg-gray-800/50 rounded w-3/4" />
      <div className="h-4 bg-gray-800/50 rounded w-1/2" />
      <div className="h-4 bg-gray-800/50 rounded w-5/6" />
    </div>

    <div className="space-y-2 pt-4">
      <div className="h-4 bg-gray-800/50 rounded w-2/3" />
      <div className="h-4 bg-gray-800/50 rounded w-4/5" />
      <div className="h-4 bg-gray-800/50 rounded w-3/4" />
    </div>
  </div>
);
