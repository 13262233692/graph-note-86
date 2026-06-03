import type { Note, GraphData, RandomWalkStep } from "../types";
import { parseWikilinks, getBacklinks } from "./linkParser";

export function getRandomWalkStep(
  currentNoteId: string | null,
  notes: Note[],
  graph: GraphData,
  preferUnconnected: boolean = true
): string {
  if (notes.length === 0) return "";

  if (!currentNoteId) {
    return notes[Math.floor(Math.random() * notes.length)].id;
  }

  const currentNote = notes.find((n) => n.id === currentNoteId);
  if (!currentNote) return notes[0].id;

  const outLinks = parseWikilinks(currentNote.content)
    .map((title) => notes.find((n) => n.title.toLowerCase() === title.toLowerCase())?.id)
    .filter((id): id is string => !!id);

  const inLinks = getBacklinks(currentNoteId, notes).map((n) => n.id);

  let candidates = [...new Set([...outLinks, ...inLinks])];

  if (preferUnconnected && Math.random() < 0.2) {
    const visitedInWalk = new Set([currentNoteId]);
    const unvisited = notes.filter((n) => !visitedInWalk.has(n.id)).map((n) => n.id);
    if (unvisited.length > 0) {
      return unvisited[Math.floor(Math.random() * unvisited.length)];
    }
  }

  if (candidates.length === 0) {
    const others = notes.filter((n) => n.id !== currentNoteId).map((n) => n.id);
    return others.length > 0 ? others[Math.floor(Math.random() * others.length)] : currentNoteId;
  }

  const degrees = candidates.map((id) => {
    let degree = 0;
    for (const link of graph.links) {
      if (link.source === id || link.target === id) {
        degree++;
      }
    }
    return { id, degree };
  });

  const maxDegree = Math.max(...degrees.map((d) => d.degree), 1);
  const weights = degrees.map((d) => 1 + (maxDegree - d.degree) / maxDegree);
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  let random = Math.random() * totalWeight;
  for (let i = 0; i < candidates.length; i++) {
    random -= weights[i];
    if (random <= 0) {
      return candidates[i];
    }
  }

  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function generateRandomWalk(
  startNoteId: string | null,
  steps: number,
  notes: Note[],
  graph: GraphData
): RandomWalkStep[] {
  const walk: RandomWalkStep[] = [];
  let currentId = startNoteId;
  let fromId: string | null = null;

  for (let i = 0; i < steps; i++) {
    const nextId = getRandomWalkStep(currentId, notes, graph, false);
    if (!nextId) break;

    walk.push({
      noteId: nextId,
      fromNoteId: fromId,
      timestamp: Date.now() + i * 1000,
    });

    fromId = currentId;
    currentId = nextId;
  }

  return walk;
}

export function getWalkPathLinks(walk: RandomWalkStep[]): Array<{ source: string; target: string }> {
  const links: Array<{ source: string; target: string }> = [];
  for (let i = 1; i < walk.length; i++) {
    const from = walk[i - 1].noteId;
    const to = walk[i].noteId;
    if (from && to) {
      links.push({ source: from, target: to });
    }
  }
  return links;
}
