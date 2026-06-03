export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  review: ReviewData;
}

export interface ReviewData {
  easeFactor: number;
  interval: number;
  repetitions: number;
  lastReviewedAt: number | null;
  nextReviewAt: number;
  reviews: ReviewRecord[];
}

export interface ReviewRecord {
  reviewedAt: number;
  quality: number;
  responseTime: number;
}

export interface ReviewResult {
  note: Note;
  urgency: number;
  retention: number;
}

export interface GraphNode {
  id: string;
  title: string;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface GraphLink {
  source: string;
  target: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

export interface ParsedLink {
  source: string;
  target: string;
}

export interface SearchResult {
  note: Note;
  matches: string[];
}

export interface RandomWalkStep {
  noteId: string;
  fromNoteId: string | null;
  timestamp: number;
}

export interface ForgettingCurvePoint {
  day: number;
  retention: number;
}
