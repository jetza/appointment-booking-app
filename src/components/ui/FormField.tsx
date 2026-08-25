import { ReactNode } from "react";

interface FormFieldProps {
  label: string;
  id: string;
  error?: string;
  children: ReactNode;
}

export function FormField({ label, id, error, children }: FormFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-gray-700">
        {label}
      </label>
      {children}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export const inputCls =
  "block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 font-normal placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500";
