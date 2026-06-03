import { useCallback } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Note } from "../types";
import { getBacklinks } from "../utils/linkParser";

interface MarkdownEditorProps {
  note: Note | null;
  notes: Note[];
  onNoteUpdate: (note: Note) => void;
  onNoteClick: (title: string) => void;
}

export default function MarkdownEditor({
  note,
  notes,
  onNoteUpdate,
  onNoteClick,
}: MarkdownEditorProps) {
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (note) {
      onNoteUpdate({
        ...note,
        title: e.target.value,
        updatedAt: Date.now(),
      });
    }
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (note) {
      onNoteUpdate({
        ...note,
        content: e.target.value,
        updatedAt: Date.now(),
      });
    }
  };

  const handlePreviewClick = useCallback(
    (e: React.MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains("wikilink")) {
        const title = decodeURIComponent(target.dataset.title || "");
        if (title) {
          onNoteClick(title);
        }
      }
    },
    [onNoteClick]
  );

  const renderMarkdown = useCallback(
    (content: string) => {
      const WIKILINK_REGEX = /\[\[(.+?)(?:\|(.+?))?\]\]/g;
      const titleExists = (title: string) =>
        notes.some((n) => n.title.toLowerCase() === title.toLowerCase());

      let lastIndex = 0;
      const parts: (string | JSX.Element)[] = [];
      let match;

      while ((match = WIKILINK_REGEX.exec(content)) !== null) {
        if (match.index > lastIndex) {
          parts.push(content.slice(lastIndex, match.index));
        }

        const title = match[1].trim();
        const text = match[2]?.trim() || title;
        const exists = titleExists(title);
        const className = exists ? "wikilink" : "wikilink missing";

        parts.push(
          <span
            key={match.index}
            className={className}
            data-title={encodeURIComponent(title)}
          >
            {text}
          </span>
        );

        lastIndex = match.index + match[0].length;
      }

      if (lastIndex < content.length) {
        parts.push(content.slice(lastIndex));
      }

      return parts.length > 0 ? parts : content;
    },
    [notes]
  );

  if (!note) {
    return (
      <div className="editor-container">
        <div className="empty-state">
          <div className="empty-state-icon">📝</div>
          <div className="empty-state-text">选择或创建一个笔记开始</div>
        </div>
      </div>
    );
  }

  const backlinks = getBacklinks(note.id, notes);

  return (
    <>
      <div className="editor-container">
        <div className="editor-pane">
          <div className="editor-header">
            <input
              type="text"
              className="editor-title-input"
              placeholder="笔记标题..."
              value={note.title}
              onChange={handleTitleChange}
            />
          </div>
          <div className="editor-content">
            <textarea
              className="editor-textarea"
              placeholder="在这里编写 Markdown 内容...&#10;&#10;使用 [[笔记标题]] 创建双向链接"
              value={note.content}
              onChange={handleContentChange}
            />
          </div>
        </div>
        <div className="preview-pane" onClick={handlePreviewClick}>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              p: ({ children }) => <p>{renderMarkdown(String(children))}</p>,
              li: ({ children }) => <li>{renderMarkdown(String(children))}</li>,
              h1: ({ children }) => <h1>{renderMarkdown(String(children))}</h1>,
              h2: ({ children }) => <h2>{renderMarkdown(String(children))}</h2>,
              h3: ({ children }) => <h3>{renderMarkdown(String(children))}</h3>,
              h4: ({ children }) => <h4>{renderMarkdown(String(children))}</h4>,
              h5: ({ children }) => <h5>{renderMarkdown(String(children))}</h5>,
              h6: ({ children }) => <h6>{renderMarkdown(String(children))}</h6>,
              blockquote: ({ children }) => (
                <blockquote>{renderMarkdown(String(children))}</blockquote>
              ),
            }}
          >
            {note.content || "*暂无内容*"}
          </ReactMarkdown>
        </div>
      </div>
      {backlinks.length > 0 && (
        <div className="backlinks-section">
          <div className="backlinks-title">反向链接 ({backlinks.length})</div>
          <div className="backlinks-list">
            {backlinks.map((backlink) => (
              <div
                key={backlink.id}
                className="backlink-tag"
                onClick={() => onNoteClick(backlink.title)}
              >
                {backlink.title}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
