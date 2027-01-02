export interface RecurringOccurrence {
  dateKey: string; // YYYY-MM-DD in local time
  scheduledDate: Date;
  startTime: Date;
  endTime: Date;
  isToday: boolean;
  isRescheduled: boolean;
}

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Returns the active occurrence for a recurring live class using MIDNIGHT (12:00 AM) rollover.
 * - Keeps TODAY's date visible for the entire day (even after endTime passes, in case it runs long or is rescheduled).
 * - At 12:00 AM, rolls forward to the next weekday in `recurringDays` that is not in `skippedDates`.
 * - Never returns a date earlier than the class's original `scheduledDate` (loop start date).
 * - Applies `rescheduledDates[dateKey]` ("HH:mm") if set for that day.
 */
export function getActiveRecurringOccurrence(
  lc: {
    scheduledDate: string | Date;
    startTime: string | Date;
    endTime: string | Date;
    isRecurring?: boolean | null;
    isRecurringActive?: boolean | null;
    recurringDays?: number[] | null;
    skippedDates?: string[] | null;
    completedDates?: string[] | null;
    rescheduledDates?: Record<string, string> | any;
  },
  now: Date = new Date()
): RecurringOccurrence | null {
  if (!lc.isRecurring || lc.isRecurringActive === false) return null;

  const baseDate = new Date(lc.scheduledDate);
  const baseStartDay = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startCursor = baseStartDay.getTime() > today.getTime() ? baseStartDay : today;

  const baseStart = new Date(lc.startTime);
  const baseEnd = new Date(lc.endTime);
  const durationMs = Math.max(30 * 60 * 1000, baseEnd.getTime() - baseStart.getTime());

  const days =
    Array.isArray(lc.recurringDays) && lc.recurringDays.length > 0
      ? lc.recurringDays
      : [1, 2, 3, 4, 5, 6];
  const skipped = Array.isArray(lc.skippedDates) ? lc.skippedDates : [];
  const completed = Array.isArray(lc.completedDates) ? lc.completedDates : [];
  const rescheduled =
    lc.rescheduledDates && typeof lc.rescheduledDates === "object"
      ? (lc.rescheduledDates as Record<string, string>)
      : {};

  for (let offset = 0; offset < 14; offset++) {
    const candidate = new Date(
      startCursor.getFullYear(),
      startCursor.getMonth(),
      startCursor.getDate() + offset
    );
    const dateKey = toLocalDateKey(candidate);
    if (!days.includes(candidate.getDay()) || skipped.includes(dateKey) || completed.includes(dateKey)) continue;

    const candStart = new Date(candidate);
    const overrideHHmm = rescheduled[dateKey];
    let isRescheduled = false;
    if (overrideHHmm && /^\d{1,2}:\d{2}$/.test(overrideHHmm)) {
      const [h, m] = overrideHHmm.split(":").map(Number);
      candStart.setHours(h, m, 0, 0);
      isRescheduled = true;
    } else {
      candStart.setHours(baseStart.getHours(), baseStart.getMinutes(), 0, 0);
    }
    const candEnd = new Date(candStart.getTime() + durationMs);

    return {
      dateKey,
      scheduledDate: candidate,
      startTime: candStart,
      endTime: candEnd,
      isToday: dateKey === toLocalDateKey(today),
      isRescheduled,
    };
  }

  return null;
}

export function applyRecurringOccurrence<
  T extends {
    scheduledDate: string | Date;
    startTime: string | Date;
    endTime: string | Date;
    isRecurring?: boolean | null;
    isRecurringActive?: boolean | null;
    recurringDays?: number[] | null;
    skippedDates?: string[] | null;
    completedDates?: string[] | null;
    rescheduledDates?: any;
  }
>(lc: T, now: Date = new Date()): T {
  const occ = getActiveRecurringOccurrence(lc, now);
  if (!occ) return lc;
  const asString = typeof lc.scheduledDate === "string";
  return {
    ...lc,
    scheduledDate: asString ? occ.scheduledDate.toISOString() : occ.scheduledDate,
    startTime: asString ? occ.startTime.toISOString() : occ.startTime,
    endTime: asString ? occ.endTime.toISOString() : occ.endTime,
  };
}
