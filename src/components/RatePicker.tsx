"use client";

type Props = {
  label: string; quick: string[]; value: string; onChange: (next: string) => void; max: number;
  disabled?: boolean; hint?: string; testId: string; onMakeDefault?: () => void; defaultLabel?: string;
};

/** Percentage control: quick-pick chips plus a custom numeric field (up to 2 decimals). Value is a plain string. */
export default function RatePicker({ label, quick, value, onChange, max, disabled, hint, testId, onMakeDefault, defaultLabel }: Props) {
  const current = value.trim() === "" ? "0" : String(Number(value));
  return (
    <fieldset className="space-y-2" data-testid={testId} disabled={disabled}>
      <legend className="text-sm font-semibold text-slate-700">{label}</legend>
      <div className="flex flex-wrap items-center gap-2">
        {quick.map(q => {
          const active = !disabled && current === String(Number(q));
          return <button key={q} type="button" aria-pressed={active} onClick={() => onChange(q)}
            className={"rounded-full border px-3 py-1.5 text-sm font-semibold disabled:opacity-50 " + (active ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white text-slate-700")}>{q}%</button>;
        })}
        <label className="flex items-center gap-1 text-sm">
          <span>নিজে লিখুন</span>
          <input className="field w-24 !py-1.5" type="number" inputMode="decimal" min="0" max={max} step="0.01" aria-label={`${label} — নিজে লিখুন`}
            value={value} onChange={e => onChange(e.target.value)} />
          <span>%</span>
        </label>
      </div>
      {hint && <p className="text-xs text-slate-600">{hint}</p>}
      {onMakeDefault && !disabled && <button type="button" className="text-xs underline" onClick={onMakeDefault}>{defaultLabel}</button>}
    </fieldset>
  );
}
