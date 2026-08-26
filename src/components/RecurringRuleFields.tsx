"use client";

import { FormField, inputCls } from "@/components/ui/FormField";
import { DAY_NAMES } from "@/lib/constants";

interface RecurringRuleFieldsProps {
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  firstOccurrence: string;
  lastOccurrence: string;
  setDayOfWeek: (v: string) => void;
  setStartTime: (v: string) => void;
  setEndTime: (v: string) => void;
  setFirstOccurrence: (v: string) => void;
  setLastOccurrence: (v: string) => void;
}

export function RecurringRuleFields({
  dayOfWeek,
  startTime,
  endTime,
  firstOccurrence,
  lastOccurrence,
  setDayOfWeek,
  setStartTime,
  setEndTime,
  setFirstOccurrence,
  setLastOccurrence,
}: RecurringRuleFieldsProps) {
  return (
    <>
      <FormField label="Day of week" id="dayOfWeek">
        <select
          id="dayOfWeek"
          value={dayOfWeek}
          onChange={(e) => setDayOfWeek(e.target.value)}
          className={inputCls}
        >
          {DAY_NAMES.map((name, i) => (
            <option key={name} value={i}>
              {name}
            </option>
          ))}
        </select>
      </FormField>

      <div className="grid grid-cols-2 gap-4">
        <FormField label="Start time" id="rrStartTime">
          <input
            id="rrStartTime"
            type="time"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className={inputCls}
          />
        </FormField>
        <FormField label="End time" id="rrEndTime">
          <input
            id="rrEndTime"
            type="time"
            required
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className={inputCls}
          />
        </FormField>
      </div>

      <FormField label="First occurrence" id="firstOccurrence">
        <input
          id="firstOccurrence"
          type="date"
          required
          value={firstOccurrence}
          onChange={(e) => setFirstOccurrence(e.target.value)}
          className={inputCls}
        />
      </FormField>

      <FormField label="Last occurrence" id="lastOccurrence">
        <input
          id="lastOccurrence"
          type="date"
          required
          value={lastOccurrence}
          onChange={(e) => setLastOccurrence(e.target.value)}
          className={inputCls}
        />
      </FormField>
    </>
  );
}
