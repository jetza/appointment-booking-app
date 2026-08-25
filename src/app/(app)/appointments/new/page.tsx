import CreateAppointmentForm from "@/components/CreateAppointmentForm";

export default function NewAppointmentPage() {
  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">New Appointment</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Fill in the details below
        </p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <CreateAppointmentForm />
      </div>
    </div>
  );
}
