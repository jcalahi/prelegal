"use client";

import type { ReactNode } from "react";
import type { NdaValues, PartyValues } from "@/lib/nda/types";

interface NdaFormProps {
  values: NdaValues;
  onChange: (values: NdaValues) => void;
}

const baseInputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm " +
  "focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20";
const inputClass = `${baseInputClass} w-full`;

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

function YearsInput({ value, disabled, onChange }: { value: number; disabled: boolean; onChange: (years: number) => void }) {
  return (
    <input
      type="number"
      min={1}
      max={99}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(Math.max(1, Math.floor(Number(event.target.value)) || 1))}
      className={`${baseInputClass} w-16 shrink-0 disabled:opacity-50`}
      aria-label="Number of years"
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
  const mndaYears = mndaTerm.type === "expires" ? mndaTerm.years : 1;
  const confidentialityYears = confidentialityTerm.type === "years" ? confidentialityTerm.years : 1;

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

        <div className="space-y-2">
          <span className="text-sm font-medium text-zinc-800">MNDA term</span>
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="radio"
              name="mndaTerm"
              checked={mndaTerm.type === "expires"}
              onChange={() => update("mndaTerm", { type: "expires", years: mndaYears })}
            />
            Expires
            <YearsInput
              value={mndaYears}
              disabled={mndaTerm.type !== "expires"}
              onChange={(years) => update("mndaTerm", { type: "expires", years })}
            />
            year(s) from the effective date
          </label>
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="radio"
              name="mndaTerm"
              checked={mndaTerm.type === "until-terminated"}
              onChange={() => update("mndaTerm", { type: "until-terminated" })}
            />
            Continues until terminated
          </label>
        </div>

        <div className="space-y-2">
          <span className="text-sm font-medium text-zinc-800">Term of confidentiality</span>
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="radio"
              name="confidentialityTerm"
              checked={confidentialityTerm.type === "years"}
              onChange={() => update("confidentialityTerm", { type: "years", years: confidentialityYears })}
            />
            <YearsInput
              value={confidentialityYears}
              disabled={confidentialityTerm.type !== "years"}
              onChange={(years) => update("confidentialityTerm", { type: "years", years })}
            />
            year(s) from the effective date
          </label>
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="radio"
              name="confidentialityTerm"
              checked={confidentialityTerm.type === "perpetual"}
              onChange={() => update("confidentialityTerm", { type: "perpetual" })}
            />
            In perpetuity
          </label>
        </div>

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
          <Field label="Name">
            <input
              value={values.parties[index].name}
              onChange={(event) => updateParty(index, "name", event.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Title">
            <input
              value={values.parties[index].title}
              onChange={(event) => updateParty(index, "title", event.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Company">
            <input
              value={values.parties[index].company}
              onChange={(event) => updateParty(index, "company", event.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Notice address" hint="Email or postal address">
            <input
              value={values.parties[index].noticeAddress}
              onChange={(event) => updateParty(index, "noticeAddress", event.target.value)}
              className={inputClass}
            />
          </Field>
        </Section>
      ))}
    </form>
  );
}
