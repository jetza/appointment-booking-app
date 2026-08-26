export interface AppointmentData {
  id: string;
  userId: string;
  title: string;
  customer: string;
  description: string | null;
  startsAt: string;
  endsAt: string;
  createdAt: string;
}

export interface RecurringRuleData {
  id: string;
  userId: string;
  title: string;
  customer: string;
  description: string | null;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  firstOccurrence: string; // YYYY-MM-DD
  lastOccurrence: string;  // YYYY-MM-DD
  cancelledDates: string[];
  createdAt: string;
}

export interface RecurringOccurrenceData {
  ruleId: string;
  title: string;
  customer: string;
  description: string | null;
  date: string;       // YYYY-MM-DD
  startTime: string;  // HH:mm
  endTime: string;    // HH:mm
  cancelled: boolean;
}

export type AppointmentItem =
  | { kind: "appointment"; data: AppointmentData }
  | { kind: "occurrence"; data: RecurringOccurrenceData };
