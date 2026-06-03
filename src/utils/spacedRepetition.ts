import type { Note, ReviewData, ReviewResult, ForgettingCurvePoint } from "../types";

const DAY_IN_MS = 24 * 60 * 60 * 1000;

const DEFAULT_EASE_FACTOR = 2.5;
const MIN_EASE_FACTOR = 1.3;
const INITIAL_INTERVALS = [1, 6];

export function createDefaultReviewData(dueInDays: number = 1): ReviewData {
  return {
    easeFactor: DEFAULT_EASE_FACTOR,
    interval: 1,
    repetitions: 0,
    lastReviewedAt: null,
    nextReviewAt: Date.now() + dueInDays * DAY_IN_MS,
    reviews: [],
  };
}

export function calculateRetention(lastReviewedAt: number | null, easeFactor: number): number {
  if (!lastReviewedAt) return 1;

  const daysSinceReview = (Date.now() - lastReviewedAt) / DAY_IN_MS;
  const stability = Math.pow(easeFactor, 1.5) * 10;
  const retention = Math.exp(-daysSinceReview / stability);

  return Math.max(0, Math.min(1, retention));
}

export function calculateUrgency(nextReviewAt: number, retention: number): number {
  const now = Date.now();
  const overdueDays = (now - nextReviewAt) / DAY_IN_MS;

  if (overdueDays >= 0) {
    return 1 + Math.min(overdueDays / 7, 1) * 0.5;
  }

  const daysUntilDue = -overdueDays;
  const timeFactor = Math.max(0, 1 - daysUntilDue / 7);
  const retentionFactor = 1 - retention;

  return (timeFactor * 0.6 + retentionFactor * 0.4) * 0.9;
}

export function getReviewQueue(notes: Note[]): ReviewResult[] {
  const now = Date.now();

  return notes
    .map((note) => {
      const review = note.review || createDefaultReviewData();
      const retention = calculateRetention(review.lastReviewedAt, review.easeFactor);
      const urgency = calculateUrgency(review.nextReviewAt, retention);
      return { note, urgency, retention };
    })
    .filter((r) => r.urgency > 0.3 || r.retention < 0.7)
    .sort((a, b) => b.urgency - a.urgency);
}

export function getDailyReviewCount(notes: Note[]): number {
  return notes.filter((n) => (n.review?.nextReviewAt || 0) <= Date.now()).length;
}

export function applyReview(
  note: Note,
  quality: number,
  responseTime: number = 10000
): Note {
  const review = note.review || createDefaultReviewData();
  const now = Date.now();

  let { easeFactor, interval, repetitions } = review;

  if (quality < 3) {
    repetitions = 0;
    interval = 1;
  } else {
    if (repetitions === 0) {
      interval = INITIAL_INTERVALS[0];
    } else if (repetitions === 1) {
      interval = INITIAL_INTERVALS[1];
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetitions++;
  }

  easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  easeFactor = Math.max(MIN_EASE_FACTOR, easeFactor);

  const nextReviewAt = now + interval * DAY_IN_MS;

  const newReview: ReviewData = {
    ...review,
    easeFactor,
    interval,
    repetitions,
    lastReviewedAt: now,
    nextReviewAt,
    reviews: [
      ...review.reviews,
      {
        reviewedAt: now,
        quality,
        responseTime,
      },
    ],
  };

  return {
    ...note,
    review: newReview,
  };
}

export function getForgettingCurve(review: ReviewData, days: number = 30): ForgettingCurvePoint[] {
  const points: ForgettingCurvePoint[] = [];
  const stability = Math.pow(review.easeFactor, 1.5) * 10;
  const lastReviewedAt = review.lastReviewedAt || Date.now();

  for (let day = 0; day <= days; day++) {
    const daysSinceReview = (Date.now() - lastReviewedAt) / DAY_IN_MS + day;
    const retention = Math.exp(-daysSinceReview / stability);
    points.push({
      day,
      retention: Math.max(0, Math.min(1, retention)),
    });
  }

  return points;
}

export function migrateNoteWithReview(note: Omit<Note, "review">): Note {
  const now = Date.now();
  const ageInDays = (now - note.createdAt) / DAY_IN_MS;
  const dueInDays = Math.max(1, Math.round(Math.max(1, 7 - ageInDays)));

  return {
    ...note,
    review: createDefaultReviewData(dueInDays),
  };
}
