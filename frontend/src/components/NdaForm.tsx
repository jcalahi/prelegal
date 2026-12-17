"use client";

import { useState, type ReactNode } from "react";
import { clampYears, MAX_YEARS, MIN_YEARS, termYears, type NdaValues, type PartyValues } from "@/lib/nda/types";

interface NdaFormProps {
  values: NdaValues;
  onChange: (values: NdaValues) => void;
}

const baseInputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm " +
  "focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20";
const inputClass = `${baseInputClass} w-full`;
const optionClass = "flex items-center gap-2 text-sm text-zinc-700";

const PARTY_FIELDS: { field: keyof PartyValues; label: string; hint?: string }[] = [
  { field: "name", label: "Name" },
  { field: "title", label: "Title" },
  { field: "company", label: "Company" },
  { field: "noticeAddress", label: "Notice address", hint: "Email or postal address" },
];

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-zinc-800">{label}</span>
      {hint && <span className="block text-xs text-zinc-500">{hint}</span>}
      {children}
    </label>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-4">
      <legend className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">{title}</legend>
      {children}
    </fieldset>
  );
}

/** A group of radio options, announced to screen readers under its legend. */
function OptionGroup({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium text-zinc-800">{legend}</legend>
      {children}
    </fieldset>
  );
}

/**
 * A number of years from MIN_YEARS to MAX_YEARS. While the user is typing, the field may
 * hold any text (even nothing); valid numbers are applied as they are typed, and the field
 * shows the applied value again when it loses focus.
 */
function YearsInput({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  disabled: boolean;
  onChange: (years: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <input
      type="number"
      inputMode="numeric"
      min={MIN_YEARS}
      max={MAX_YEARS}
      step={1}
      value={draft ?? String(value)}
      disabled={disabled}
      aria-label={label}
      onChange={(event) => {
        setDraft(event.target.value);
        const typed = Number(event.target.value);
        if (event.target.value !== "" && Number.isFinite(typed)) onChange(clampYears(typed));
      }}
      onBlur={() => setDraft(null)}
      className={`${baseInputClass} w-16 shrink-0 disabled:opacity-50`}
    />
  );
}

/** Today's date as YYYY-MM-DD in the user's local time zone. */
function todayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function NdaForm({ values, onChange }: NdaFormProps) {
  const update = <K extends keyof NdaValues>(key: K, value: NdaValues[K]) => onChange({ ...values, [key]: value });

  const updateParty = (index: 0 | 1, field: keyof PartyValues, value: string) => {
    const parties: NdaValues["parties"] = [...values.parties];
    parties[index] = { ...parties[index], [field]: value };
    update("parties", parties);
  };

  const { mndaTerm, confidentialityTerm } = values;
  const mndaYears = termYears(mndaTerm);
  const confidentialityYears = termYears(confidentialityTerm);

  return (
    <form className="space-y-8" onSubmit={(event) => event.preventDefault()}>
      <Section title="Agreement">
        <Field label="Purpose" hint="How Confidential Information may be used">
          <textarea
            rows={3}
            value={values.purpose}
            onChange={(event) => update("purpose", event.target.value)}
            className={inputClass}
          />
        </Field>

        <Field label="Effective date">
          <div className="flex gap-2">
            <input
              type="date"
              value={values.effectiveDate}
              onChange={(event) => update("effectiveDate", event.target.value)}
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => update("effectiveDate", todayIso())}
              className="rounded-md border border-zinc-300 px-3 text-sm text-zinc-700 hover:bg-zinc-100"
            >
              Today
            </button>
          </div>
        </Field>

        <OptionGroup legend="MNDA term">
          <div className={optionClass}>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="mndaTerm"
                checked={mndaTerm.type === "expires"}
                onChange={() => update("mndaTerm", { type: "expires", years: mndaYears })}
              />
              Expires after
            </label>
            <YearsInput
              label="MNDA term in years"
              value={mndaYears}
              disabled={mndaTerm.type !== "expires"}
              onChange={(years) => update("mndaTerm", { type: "expires", years })}
            />
            <span aria-hidden="true">year(s)</span>
          </div>
          <label className={optionClass}>
            <input
              type="radio"
              name="mndaTerm"
              checked={mndaTerm.type === "until-terminated"}
              onChange={() => update("mndaTerm", { type: "until-terminated" })}
            />
            Continues until terminated
          </label>
        </OptionGroup>

        <OptionGroup legend="Term of confidentiality">
          <div className={optionClass}>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="confidentialityTerm"
                checked={confidentialityTerm.type === "years"}
                onChange={() => update("confidentialityTerm", { type: "years", years: confidentialityYears })}
              />
              For
            </label>
            <YearsInput
              label="Term of confidentiality in years"
              value={confidentialityYears}
              disabled={confidentialityTerm.type !== "years"}
              onChange={(years) => update("confidentialityTerm", { type: "years", years })}
            />
            <span aria-hidden="true">year(s)</span>
          </div>
          <label className={optionClass}>
            <input
              type="radio"
              name="confidentialityTerm"
              checked={confidentialityTerm.type === "perpetual"}
              onChange={() => update("confidentialityTerm", { type: "perpetual" })}
            />
            In perpetuity
          </label>
        </OptionGroup>

        <Field label="Governing law" hint="State whose laws govern the agreement">
          <input
            value={values.governingLaw}
            onChange={(event) => update("governingLaw", event.target.value)}
            placeholder="Delaware"
            className={inputClass}
          />
        </Field>

        <Field label="Jurisdiction" hint="City or county and state of the courts">
          <input
            value={values.jurisdiction}
            onChange={(event) => update("jurisdiction", event.target.value)}
            placeholder="New Castle, DE"
            className={inputClass}
          />
        </Field>

        <Field label="MNDA modifications" hint="Optional changes to the Standard Terms">
          <textarea
            rows={3}
            value={values.modifications}
            onChange={(event) => update("modifications", event.target.value)}
            className={inputClass}
          />
        </Field>
      </Section>

      {([0, 1] as const).map((index) => (
        <Section key={index} title={`Party ${index + 1}`}>
          {PARTY_FIELDS.map(({ field, label, hint }) => (
            <Field key={field} label={label} hint={hint}>
              <input
                value={values.parties[index][field]}
                onChange={(event) => updateParty(index, field, event.target.value)}
                className={inputClass}
              />
            </Field>
          ))}
        </Section>
      ))}
    </form>
  );
}
