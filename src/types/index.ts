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

export type AppointmentItem = { kind: "appointment"; data: AppointmentData };
