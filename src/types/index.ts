export interface AppUser {
  id: string;
  email: string;
  name: string;
  createdAt: Date | string;
}

export interface Appointment {
  id: string;
  title: string;
  customer: string;
  description: string | null;
  startsAt: Date | string;
  endsAt: Date | string;
  userId: string;
  recurringRuleId: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface CreateAppointmentInput {
  title: string;
  customer: string;
  description?: string;
  startsAt: string;
  endsAt: string;
}

export interface UpdateAppointmentInput {
  title?: string;
  customer?: string;
  description?: string;
  startsAt?: string;
  endsAt?: string;
}

export interface RecurringRule {
  id: string;
  title: string;
  customer: string;
  description: string | null;
  dayOfWeek: number; // 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
  startTime: string; // "HH:mm"
  endTime: string;   // "HH:mm"
  firstOccurrence: string | null; // "YYYY-MM-DD"
  lastOccurrence: string | null;  // "YYYY-MM-DD"
  cancelledDates: string[];       // ["YYYY-MM-DD", ...]
  userId: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface RecurringOccurrence {
  id: string; // virtual: `${ruleId}_${dateStr}`
  ruleId: string;
  title: string;
  customer: string;
  description: string | null;
  startsAt: string;
  endsAt: string;
  occurrenceDate: string; // "YYYY-MM-DD"
  isRecurring: true;
}

export interface CreateRecurringRuleInput {
  title: string;
  customer: string;
  description?: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  firstOccurrence?: string;
  lastOccurrence?: string;
}

export interface UpdateRecurringRuleInput {
  title?: string;
  customer?: string;
  description?: string;
  dayOfWeek?: number;
  startTime?: string;
  endTime?: string;
  firstOccurrence?: string | null;
  lastOccurrence?: string | null;
}
