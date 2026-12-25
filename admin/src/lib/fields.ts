import type { Values } from "@/types/cms";
import { fromLagosInput, toLagosInput } from "./format";

type Base = { name: string; label: string; help?: string; required?: boolean };
export type Field =
  | (Base & { kind: "text" | "textarea" | "datetime" | "toggle"; rows?: number })
  | (Base & { kind: "number" })
  | (Base & { kind: "select"; options: readonly (readonly [string, string])[] })
  | (Base & { kind: "combo"; options: readonly string[] })
  /** `wrap` stores {mediaId}, as site content does; otherwise a plain id. */
  | (Base & { kind: "media"; folder: string; wrap?: boolean })
  | (Base & { kind: "mediaList"; folder: string })
  | (Base & { kind: "link" })
  | (Base & { kind: "strings"; item: string; long?: boolean })
  | (Base & { kind: "rows"; item: string; fields: Field[] })
  | (Base & { kind: "sections"; options: readonly (readonly [string, string])[] })
  | (Base & { kind: "group"; fields: Field[] });

const idOf = (v: unknown) => (v && typeof v === "object" ? ((v as Values).mediaId ?? (v as Values).id ?? null) : (v ?? null));

/** API document → editable form values. */
export function toForm(fields: Field[], source: Values = {}): Values {
  const out: Values = {};
  for (const f of fields) {
    const v = source?.[f.name];
    switch (f.kind) {
      case "group": out[f.name] = toForm(f.fields, (v as Values) ?? {}); break;
      case "rows": out[f.name] = ((v as Values[]) ?? []).map((r) => toForm(f.fields, r)); break;
      case "strings": out[f.name] = [...((v as string[]) ?? [])]; break;
      case "media": out[f.name] = idOf(v); break;
      case "mediaList": out[f.name] = ((v as unknown[]) ?? []).map(idOf).filter(Boolean); break;
      case "datetime": out[f.name] = toLagosInput(v); break;
      case "toggle": out[f.name] = Boolean(v); break;
      case "link": out[f.name] = { label: "", href: "", ...((v as Values) ?? {}) }; break;
      case "sections": {
        const all = f.options.map(([k]) => k);
        const order = ((source.order as string[]) ?? []).filter((k) => all.includes(k));
        out.order = [...order, ...all.filter((k) => !order.includes(k))];
        out.hidden = ((source.hidden as string[]) ?? []).filter((k) => all.includes(k));
        break;
      }
      case "select": out[f.name] = v ?? f.options[0][0]; break;
      default: out[f.name] = v ?? "";
    }
  }
  return out;
}

/** Form values → what the API expects. */
export function toPayload(fields: Field[], values: Values): Values {
  const out: Values = {};
  for (const f of fields) {
    const v = values[f.name];
    switch (f.kind) {
      case "group": out[f.name] = toPayload(f.fields, v as Values); break;
      case "rows": out[f.name] = (v as Values[]).map((r) => toPayload(f.fields, r)); break;
      case "strings": out[f.name] = (v as string[]).map((s) => s.trim()).filter(Boolean); break;
      case "media": out[f.name] = f.wrap ? (v ? { mediaId: v } : null) : (v ?? null); break;
      case "datetime": out[f.name] = fromLagosInput(v); break;
      case "number": out[f.name] = v === "" || v == null ? 0 : Number(v); break;
      case "sections": out.order = values.order; out.hidden = values.hidden; break;
      default: out[f.name] = v;
    }
  }
  // An empty web address means "generate it from the title".
  if ("slug" in out && !out.slug) delete out.slug;
  return out;
}
