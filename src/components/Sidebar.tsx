import { useState } from "react";
import { Plus, X } from "lucide-react";
import type { Note, SearchResult } from "../types";
import { searchNotes } from "../utils/search";

interface SidebarProps {
  notes: Note[];
  activeNoteId: string | null;
  onNoteSelect: (note: Note) => void;
  onNoteCreate: () => void;
  onNoteDelete: (noteId: string) => void;
}

export default function Sidebar({
  notes,
  activeNoteId,
  onNoteSelect,
  onNoteCreate,
  onNoteDelete,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    setSearchResults(searchNotes(notes, query));
  };

  const handleResultClick = (note: Note) => {
    onNoteSelect(note);
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleDeleteNote = (e: React.MouseEvent, noteId: string) => {
    e.stopPropagation();
    onNoteDelete(noteId);
  };

  const displayNotes = searchQuery.trim()
    ? searchResults.map((r) => r.note)
    : notes;

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h1>📚 知识图谱笔记</h1>
        <input
          type="text"
          className="search-box"
          placeholder="搜索笔记..."
          value={searchQuery}
          onChange={handleSearchChange}
        />
      </div>

      {searchResults.length > 0 && (
        <div className="search-results">
          {searchResults.map((result) => (
            <div
              key={result.note.id}
              className="search-result-item"
              onClick={() => handleResultClick(result.note)}
            >
              <div className="search-result-title">{result.note.title}</div>
              {result.matches.slice(0, 2).map((match, idx) => (
                <div key={idx} className="search-result-highlight">
                  {match}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      <div className="note-list">
        {displayNotes.length === 0 ? (
          <div
            style={{
              padding: "20px",
              textAlign: "center",
              color: "#7a7a9a",
              fontSize: "14px",
            }}
          >
            {searchQuery.trim() ? "未找到匹配的笔记" : "暂无笔记，点击下方按钮创建"}
          </div>
        ) : (
          displayNotes.map((note) => (
            <div
              key={note.id}
              className={`note-item ${note.id === activeNoteId ? "active" : ""}`}
              onClick={() => onNoteSelect(note)}
            >
              <span className="note-item-title">{note.title}</span>
              <span
                className="note-item-delete"
                onClick={(e) => handleDeleteNote(e, note.id)}
              >
                <X size={14} />
              </span>
            </div>
          ))
        )}
      </div>

      <button className="new-note-btn" onClick={onNoteCreate}>
        <Plus size={18} />
        新建笔记
      </button>
    </div>
  );
}
