const dateTime = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" });
export const formatDate = (v?: string | null) => (v ? dateTime.format(new Date(v)) : "—");
export const formatBytes = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
/** Event times are entered and shown in Lagos time (UTC+1 all year), whatever the computer's own time zone. */
export const toLagosInput = (iso: unknown) => (typeof iso === "string" && iso ? new Date(new Date(iso).getTime() + 3600_000).toISOString().slice(0, 16) : "");
export const fromLagosInput = (v: unknown) => (typeof v === "string" && v ? new Date(`${v}:00+01:00`).toISOString() : null);
