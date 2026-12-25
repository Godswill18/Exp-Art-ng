import { useId, type ReactNode } from "react";
import type { Field } from "@/lib/fields";
import { toForm } from "@/lib/fields";
import type { Values } from "@/types/cms";
import { MediaField, MediaListField } from "./MediaPicker";

type Props = { fields: Field[]; values: Values; onChange: (v: Values) => void; errors?: Record<string, string>; path?: string; disabled?: boolean };

/** Renders any form in the admin from its field definitions. */
export function Fields({ fields, values, onChange, errors = {}, path = "" }: Props) {
  return (
    <div className="space-y-5">
      {fields.map((f) => (
        <One key={f.name} field={f} values={values} errors={errors} path={path ? `${path}.${f.name}` : f.name}
          set={(patch) => onChange({ ...values, ...patch })} />
      ))}
    </div>
  );
}

function Movable({ index, count, label, onMove, onRemove, children }: { index: number; count: number; label: string; onMove: (by: number) => void; onRemove?: () => void; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2 rounded-md border border-line p-3">
      <div className="min-w-0 flex-1">{children}</div>
      <div className="flex shrink-0">
        <button type="button" className="btn-quiet" aria-label={`Move ${label} up`} disabled={index === 0} onClick={() => onMove(-1)}>↑</button>
        <button type="button" className="btn-quiet" aria-label={`Move ${label} down`} disabled={index === count - 1} onClick={() => onMove(1)}>↓</button>
        {onRemove && <button type="button" className="btn-quiet" aria-label={`Remove ${label}`} onClick={onRemove}>Remove</button>}
      </div>
    </li>
  );
}
function moved<T>(list: T[], i: number, by: number) { const next = [...list]; [next[i], next[i + by]] = [next[i + by], next[i]]; return next; }

function One({ field: f, values, set, errors, path }: { field: Field; values: Values; set: (patch: Values) => void; errors: Record<string, string>; path: string }) {
  const id = useId();
  const value = values[f.name];
  const error = errors[path];
  const describedBy = [f.help && `${id}-h`, error && `${id}-e`].filter(Boolean).join(" ") || undefined;
  const common = { id, "aria-invalid": Boolean(error), "aria-describedby": describedBy, required: f.required, className: "input" };
  const text = String(value ?? "");
  const put = (v: unknown) => set({ [f.name]: v });
  const notes = (
    <>
      {f.help && <p id={`${id}-h`} className="help">{f.help}</p>}
      {error && <p id={`${id}-e`} className="error">{error}</p>}
    </>
  );

  if (f.kind === "group") {
    return (
      <fieldset className="card p-5">
        <legend className="px-1 font-display text-lg font-extrabold">{f.label}</legend>
        {f.help && <p className="mb-4 text-sm text-mute">{f.help}</p>}
        <Fields fields={f.fields} values={(value as Values) ?? {}} errors={errors} path={path} onChange={put} />
      </fieldset>
    );
  }
  if (f.kind === "toggle") {
    return (
      <div>
        <label className="flex min-h-10 cursor-pointer items-center gap-3 font-semibold">
          <input type="checkbox" id={id} checked={Boolean(value)} aria-describedby={describedBy} onChange={(e) => put(e.target.checked)} className="size-5 accent-teal" />
          {f.label}
        </label>
        {notes}
      </div>
    );
  }
  if (f.kind === "link") {
    const link = (value as { label: string; href: string }) ?? { label: "", href: "" };
    return (
      <fieldset>
        <legend className="label">{f.label}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="input" aria-label={`${f.label}: text`} placeholder="Button text" value={link.label} onChange={(e) => put({ ...link, label: e.target.value })} />
          <input className="input" aria-label={`${f.label}: link`} placeholder="/experiences" value={link.href} aria-invalid={Boolean(errors[`${path}.href`])} onChange={(e) => put({ ...link, href: e.target.value })} />
        </div>
        {errors[`${path}.href`] && <p className="error">{errors[`${path}.href`]}</p>}
        {notes}
      </fieldset>
    );
  }
  if (f.kind === "sections") {
    const order = values.order as string[], hidden = values.hidden as string[];
    const names = Object.fromEntries(f.options);
    return (
      <fieldset>
        <legend className="label">{f.label}</legend>
        <ol className="space-y-2">
          {order.map((key, i) => (
            <Movable key={key} index={i} count={order.length} label={names[key]} onMove={(by) => set({ order: moved(order, i, by) })}>
              <label className="flex min-h-10 cursor-pointer items-center gap-3">
                <input type="checkbox" className="size-5 accent-teal" checked={!hidden.includes(key)} onChange={(e) => set({ hidden: e.target.checked ? hidden.filter((h) => h !== key) : [...hidden, key] })} />
                Show “{names[key]}”
              </label>
            </Movable>
          ))}
        </ol>
        {notes}
      </fieldset>
    );
  }
  if (f.kind === "strings" || f.kind === "rows") {
    const list = (value as unknown[]) ?? [];
    return (
      <fieldset>
        <legend className="label">{f.label}</legend>
        <ol className="space-y-2">
          {list.map((entry, i) => {
            const label = `${f.item} ${i + 1}`;
            const update = (v: unknown) => put(list.map((x, n) => (n === i ? v : x)));
            const problem = errors[`${path}.${i}`];
            return (
              <Movable key={i} index={i} count={list.length} label={label} onMove={(by) => put(moved(list, i, by))} onRemove={() => put(list.filter((_, n) => n !== i))}>
                {f.kind === "rows" ? (
                  <Fields fields={f.fields} values={entry as Values} errors={errors} path={`${path}.${i}`} onChange={update} />
                ) : f.long ? (
                  <textarea className="input" rows={4} aria-label={label} value={String(entry)} onChange={(e) => update(e.target.value)} />
                ) : (
                  <input className="input" aria-label={label} value={String(entry)} onChange={(e) => update(e.target.value)} />
                )}
                {problem && <p className="error">{problem}</p>}
              </Movable>
            );
          })}
        </ol>
        <button type="button" className="btn-secondary mt-2" onClick={() => put([...list, f.kind === "rows" ? toForm(f.fields) : ""])}>Add {f.item.toLowerCase()}</button>
        {notes}
      </fieldset>
    );
  }

  return (
    <div>
      <label htmlFor={id} className="label">{f.label}{f.required && <span className="text-coral-deep"> *</span>}</label>
      {f.kind === "textarea" ? <textarea {...common} rows={f.rows ?? 3} value={text} onChange={(e) => put(e.target.value)} />
        : f.kind === "select" ? (
          <select {...common} value={text} onChange={(e) => put(e.target.value)}>{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        ) : f.kind === "media" ? <MediaField id={id} label={f.label} value={value as string | null} folder={f.folder} onChange={put} />
        : f.kind === "mediaList" ? <MediaListField id={id} label={f.label} value={(value as string[]) ?? []} folder={f.folder} onChange={put} />
        : f.kind === "combo" ? (
          <>
            <input {...common} list={`${id}-l`} value={text} onChange={(e) => put(e.target.value)} />
            <datalist id={`${id}-l`}>{f.options.map((o) => <option key={o} value={o} />)}</datalist>
          </>
        ) : <input {...common} type={f.kind === "datetime" ? "datetime-local" : f.kind === "number" ? "number" : "text"} min={f.kind === "number" ? 0 : undefined} value={text} onChange={(e) => put(e.target.value)} />}
      {notes}
    </div>
  );
}
