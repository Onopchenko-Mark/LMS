"use client";
import { useParams } from "next/navigation";
import CodeEditor from "@/components/CodeEditor/CodeEditor";

const CodeEditorPage = () => {
  const { exerciseId } = useParams<{ exerciseId: string }>();
  return <CodeEditor exerciseId={exerciseId} />;
};

export default CodeEditorPage;
