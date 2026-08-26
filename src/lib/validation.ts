export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateTimeRange(
  startTime: string,
  endTime: string,
): string | null {
  if (!TIME_RE.test(startTime) || !TIME_RE.test(endTime))
    return "Invalid time format";
  if (startTime >= endTime) return "End time must be after start time";
  return null;
}
