export type MilestoneType =
  | "ORIENTATION"
  | "GD"
  | "COMMON_MOCK"
  | "PD";

export interface MilestoneStep {
  type: MilestoneType;
  gapDays: number; // Days after the previous milestone
  durationMinutes: number;
}

// Ongoing repeating pattern after Orientation (Day 4):
// GD -> Common Mock -> GD -> Common Mock -> GD -> PD -> Common Mock -> repeat
const ONGOING_PATTERN: MilestoneStep[] = [
  { type: "GD", gapDays: 5, durationMinutes: 60 },
  { type: "COMMON_MOCK", gapDays: 1, durationMinutes: 60 },
  { type: "GD", gapDays: 9, durationMinutes: 60 },
  { type: "COMMON_MOCK", gapDays: 1, durationMinutes: 60 },
  { type: "GD", gapDays: 5, durationMinutes: 60 },
  { type: "PD", gapDays: 0, durationMinutes: 60 },
  { type: "COMMON_MOCK", gapDays: 3, durationMinutes: 60 },
];

export interface ComputedMilestone {
  batchId: string;
  batchName: string;
  courseId: string;
  courseTitle: string;
  mode: string;
  key: string;
  type: MilestoneType;
  label: string;
  dueDate: string; // ISO
  daysFromNow: number;
  statusLabel: string;
}

function getStatusLabel(daysFromNow: number): string {
  if (daysFromNow === 0) return "Today";
  if (daysFromNow === 1) return "Tomorrow";
  if (daysFromNow > 1) return `In ${daysFromNow} days`;
  if (daysFromNow === -1) return "1 day overdue";
  return `${Math.abs(daysFromNow)} days overdue`;
}

function ordinal(n: number): string {
  if (n % 100 >= 11 && n % 100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function computeBatchMilestones(
  batch: {
    id: string;
    name: string;
    courseId: string;
    startDate: Date | string;
    endDate?: Date | string | null;
    mode?: string;
    course?: { title: string } | null;
  },
  now = new Date(),
  completedSessions?: { sessionType: string; scheduledDate: Date | string }[]
): ComputedMilestone[] {
  const start = new Date(batch.startDate);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // Keep generating the ongoing cycle at least 60 days past today (until batch status becomes COMPLETED)
  const end = new Date(todayStart.getFullYear(), todayStart.getMonth(), todayStart.getDate() + 60);

  const completedQueue = (completedSessions || [])
    .map((s) => ({ type: s.sessionType, date: new Date(s.scheduledDate) }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  const consumeCompletedDate = (type: string): Date | null => {
    const idx = completedQueue.findIndex((c) => c.type === type);
    if (idx === -1) return null;
    return completedQueue.splice(idx, 1)[0].date;
  };

  const results: ComputedMilestone[] = [];

  // Orientation once at start of batch (Day 4 = startDate + 3 days), anchored to actual completion if done
  let cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 3);
  const doneOrient = consumeCompletedDate("ORIENTATION");
  if (doneOrient) cursor = new Date(doneOrient.getFullYear(), doneOrient.getMonth(), doneOrient.getDate());
  const orientDays = Math.round((cursor.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24));
  results.push({
    batchId: batch.id,
    batchName: batch.name,
    courseId: batch.courseId,
    courseTitle: batch.course?.title || "Course",
    mode: batch.mode || "ONLINE",
    key: "orientation",
    type: "ORIENTATION",
    label: "Orientation / Overview Meeting",
    dueDate: cursor.toISOString(),
    daysFromNow: orientDays,
    statusLabel: doneOrient ? "Completed" : getStatusLabel(orientDays),
  });

  // Ongoing sequential cycle until batch endDate (no monthly reset, no Individual Mock)
  const counts: Record<string, number> = { GD: 0, COMMON_MOCK: 0, PD: 0 };
  let stepIndex = 0;
  while (stepIndex < 60) {
    const step = ONGOING_PATTERN[stepIndex % ONGOING_PATTERN.length];
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + step.gapDays);
    const doneDate = consumeCompletedDate(step.type);
    if (doneDate) cursor = new Date(doneDate.getFullYear(), doneDate.getMonth(), doneDate.getDate());
    if (!doneDate && cursor.getTime() > end.getTime()) break;

    counts[step.type] = (counts[step.type] || 0) + 1;
    const n = counts[step.type];
    const label =
      step.type === "GD"
        ? `${ordinal(n)} GD Session`
        : step.type === "COMMON_MOCK"
        ? `${ordinal(n)} Common Mock`
        : `${ordinal(n)} Personality Development Session`;

    const daysFromNow = Math.round((cursor.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24));
    results.push({
      batchId: batch.id,
      batchName: batch.name,
      courseId: batch.courseId,
      courseTitle: batch.course?.title || "Course",
      mode: batch.mode || "ONLINE",
      key: `${step.type.toLowerCase()}-${n}`,
      type: step.type,
      label,
      dueDate: cursor.toISOString(),
      daysFromNow,
      statusLabel: doneDate ? "Completed" : getStatusLabel(daysFromNow),
    });
    stepIndex++;
  }

  return results;
}

export interface MergeSuggestion {
  key: string;
  type: MilestoneType;
  targetDate: string;
  items: ComputedMilestone[];
}

// Suggest merging ANY milestone types across DIFFERENT batches within ±1 day
export function findMergeSuggestions(milestones: ComputedMilestone[]): MergeSuggestion[] {
  const candidates = milestones
    .filter((m) => m.daysFromNow >= -3 && m.daysFromNow <= 30)
    .sort((a, b) => a.daysFromNow - b.daysFromNow);

  const suggestions: MergeSuggestion[] = [];
  const used = new Set<string>();

  for (let i = 0; i < candidates.length; i++) {
    const anchor = candidates[i];
    const anchorId = `${anchor.batchId}:${anchor.key}`;
    if (used.has(anchorId)) continue;

    const group = [anchor];
    const batchIdsInGroup = new Set<string>([anchor.batchId]);

    for (let j = i + 1; j < candidates.length; j++) {
      const other = candidates[j];
      const otherId = `${other.batchId}:${other.key}`;
      if (used.has(otherId) || batchIdsInGroup.has(other.batchId) || other.type !== anchor.type) continue;
      if (Math.abs(other.daysFromNow - anchor.daysFromNow) <= 1) {
        group.push(other);
        batchIdsInGroup.add(other.batchId);
      }
    }

    if (group.length > 1) {
      group.forEach((g) => used.add(`${g.batchId}:${g.key}`));
      suggestions.push({
        key: `merge-${anchor.dueDate.slice(0, 10)}-${group.map((g) => g.batchId).join("_")}`,
        type: anchor.type,
        targetDate: anchor.dueDate,
        items: group,
      });
    }
  }

  return suggestions;
}
