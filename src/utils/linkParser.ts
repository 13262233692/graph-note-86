import type { Note, ParsedLink } from "../types";

const WIKILINK_REGEX = /\[\[(.+?)(?:\|(.+?))?\]\]/g;

export function parseWikilinks(content: string): string[] {
  const links: string[] = [];
  let match;

  while ((match = WIKILINK_REGEX.exec(content)) !== null) {
    const targetTitle = match[1].trim();
    if (targetTitle && !links.includes(targetTitle)) {
      links.push(targetTitle);
    }
  }

  return links;
}

export function parseAllLinks(notes: Note[]): ParsedLink[] {
  const links: ParsedLink[] = [];
  const titleToId = new Map(notes.map((n) => [n.title.toLowerCase(), n.id]));

  for (const note of notes) {
    const wikilinks = parseWikilinks(note.content);
    for (const targetTitle of wikilinks) {
      const targetId = titleToId.get(targetTitle.toLowerCase());
      if (targetId && targetId !== note.id) {
        links.push({
          source: note.id,
          target: targetId,
        });
      }
    }
  }

  return links;
}

export function getBacklinks(noteId: string, notes: Note[]): Note[] {
  const backlinks: Note[] = [];
  const targetNote = notes.find((n) => n.id === noteId);
  if (!targetNote) return backlinks;

  for (const note of notes) {
    if (note.id === noteId) continue;
    const wikilinks = parseWikilinks(note.content);
    if (wikilinks.some((w) => w.toLowerCase() === targetNote.title.toLowerCase())) {
      backlinks.push(note);
    }
  }

  return backlinks;
}

export function renderWikilinks(content: string, notes: Note[]): string {
  const titleExists = (title: string) =>
    notes.some((n) => n.title.toLowerCase() === title.toLowerCase());

  return content.replace(
    WIKILINK_REGEX,
    (_match: string, targetTitle: string, displayText?: string) => {
      const title = targetTitle.trim();
      const text = displayText?.trim() || title;
      const exists = titleExists(title);
      const className = exists ? "wikilink" : "wikilink missing";

      return `<span class="${className}" data-title="${encodeURIComponent(title)}">${text}</span>`;
    }
  );
}
