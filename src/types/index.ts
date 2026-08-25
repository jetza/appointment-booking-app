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
