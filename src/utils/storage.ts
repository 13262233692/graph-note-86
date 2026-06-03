import type { Note } from "../types";
import { createDefaultReviewData, migrateNoteWithReview } from "./spacedRepetition";

const STORAGE_KEY = "graph-notes";

export function saveNotes(notes: Note[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  } catch (error) {
    console.error("Failed to save notes:", error);
  }
}

export function loadNotes(): Note[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      const parsed = JSON.parse(data);
      return parsed.map((n: any) => {
        if (!n.review) {
          return migrateNoteWithReview(n);
        }
        return n;
      });
    }
  } catch (error) {
    console.error("Failed to load notes:", error);
  }
  return [];
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

export function createNote(title: string = "未命名笔记"): Note {
  const now = Date.now();
  return {
    id: generateId(),
    title,
    content: "",
    createdAt: now,
    updatedAt: now,
    review: createDefaultReviewData(1),
  };
}
