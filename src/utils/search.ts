import type { Note, SearchResult } from "../types";
import { parseWikilinks } from "./linkParser";

export function searchNotes(notes: Note[], query: string): SearchResult[] {
  if (!query.trim()) return [];

  const lowerQuery = query.toLowerCase();
  const results: SearchResult[] = [];

  for (const note of notes) {
    const matches: string[] = [];
    const lowerTitle = note.title.toLowerCase();

    if (lowerTitle.includes(lowerQuery)) {
      matches.push(`标题匹配: ${note.title}`);
    }

    const contentLines = note.content.split("\n");
    for (const line of contentLines) {
      if (line.toLowerCase().includes(lowerQuery)) {
        const context = line.trim().slice(0, 100);
        matches.push(`内容: ${context}`);
        if (matches.length >= 3) break;
      }
    }

    const wikilinks = parseWikilinks(note.content);
    for (const link of wikilinks) {
      if (link.toLowerCase().includes(lowerQuery) && matches.length < 5) {
        matches.push(`链接: [[${link}]]`);
      }
    }

    if (matches.length > 0) {
      results.push({ note, matches });
    }
  }

  return results.sort((a, b) => {
    const aTitleMatch = a.matches.some((m) => m.startsWith("标题匹配"));
    const bTitleMatch = b.matches.some((m) => m.startsWith("标题匹配"));
    if (aTitleMatch && !bTitleMatch) return -1;
    if (!aTitleMatch && bTitleMatch) return 1;
    return b.matches.length - a.matches.length;
  });
}
