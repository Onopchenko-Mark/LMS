import Link from "next/link";
import type { DocumentUser } from "@/schema/document.types";
import userColor from "@/utils/userColor";
import { TITLE_MAX } from "./useDocumentSession";

type Props = {
  backUrl?: string;
  title: string;
  editable: boolean;
  onTitleChange: (title: string) => void;
  activeUsers: DocumentUser[];
};

// Back link, the shared title and the other users in the document (styles in TextEditorStyling.css).
const DocumentHeader = ({ backUrl, title, editable, onTitleChange, activeUsers }: Props) => (
  <div className="documentHeader">
    {backUrl && (
      <Link href={backUrl} className="label-sm text-lms-purple-600 hover:underline">
        Back to the course
      </Link>
    )}
    <input
      type="text"
      value={title}
      onChange={(event) => onTitleChange(event.target.value)}
      disabled={!editable}
      maxLength={TITLE_MAX}
      placeholder="Untitled document"
      aria-label="Document title"
      title={title || undefined}
      className="docTitle"
    />{" "}
    <div className="activeUsers">
      <h3>Active Editors</h3>
      <ul>
        {activeUsers.map((user) => (
          <li key={user.userId} style={{ color: userColor(user.username) }}>
            {user.username}
          </li>
        ))}
      </ul>
    </div>
  </div>
);

export default DocumentHeader;
