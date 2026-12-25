import { apiRequest } from "@/lib/api";
import type { Enquiry, Item, Media, Paged, Status, Usage, Values } from "@/types/cms";

const A = "/api/v1/admin";
const qs = (params: Record<string, string | number | undefined>) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => [k, String(v)])).toString();
  return s ? `?${s}` : "";
};
const data = async <T>(p: Promise<{ data: T }>) => (await p).data;
type Query = Record<string, string | number | undefined>;

export const cms = {
  dashboard: () => data(apiRequest<{ data: Record<string, never> }>(`${A}/dashboard`)),
  list: (kind: string, q: Query, signal?: AbortSignal) => apiRequest<Paged<Item>>(`${A}/${kind}${qs(q)}`, { signal }),
  get: (kind: string, id: string) => data(apiRequest<{ data: Item }>(`${A}/${kind}/${id}`)),
  create: (kind: string, json: Values) => data(apiRequest<{ data: Item }>(`${A}/${kind}`, { method: "POST", json })),
  update: (kind: string, id: string, json: Values) => data(apiRequest<{ data: Item }>(`${A}/${kind}/${id}`, { method: "PATCH", json })),
  setStatus: (kind: string, id: string, status: Status) => data(apiRequest<{ data: Item }>(`${A}/${kind}/${id}/status`, { method: "POST", json: { status } })),
  remove: (kind: string, id: string) => apiRequest(`${A}/${kind}/${id}`, { method: "DELETE" }),
  previewToken: () => data(apiRequest<{ data: { token: string } }>(`${A}/preview-token`, { method: "POST" })),

  content: (key: string) => data(apiRequest<{ data: { draft: Values; published: Values | null; publishedAt: string | null } }>(`${A}/content/${key}`)),
  saveContent: (key: string, json: Values) => data(apiRequest<{ data: { draft: Values } }>(`${A}/content/${key}`, { method: "PUT", json })),
  publishContent: (key: string) => data(apiRequest<{ data: { publishedAt: string } }>(`${A}/content/${key}/publish`, { method: "POST" })),
  unpublishContent: (key: string) => apiRequest(`${A}/content/${key}/unpublish`, { method: "POST" }),

  media: (q: Query, signal?: AbortSignal) => apiRequest<Paged<Media>>(`${A}/media${qs(q)}`, { signal }),
  mediaItem: (id: string) => data(apiRequest<{ data: Media & { usage: Usage[] } }>(`${A}/media/${id}`)),
  updateMedia: (id: string, json: Values) => data(apiRequest<{ data: Media }>(`${A}/media/${id}`, { method: "PATCH", json })),
  deleteMedia: (id: string, replaceWith?: string) => apiRequest(`${A}/media/${id}${qs({ replaceWith })}`, { method: "DELETE" }),
  upload: (file: File, folder: string, alt = "") => {
    const formData = new FormData();
    formData.append("folder", folder);
    formData.append("alt", alt);
    formData.append("file", file);
    return data(apiRequest<{ data: Media }>(`${A}/media`, { method: "POST", formData }));
  },

  enquiries: (q: Query, signal?: AbortSignal) => apiRequest<Paged<Enquiry>>(`${A}/enquiries${qs(q)}`, { signal }),
  updateEnquiry: (id: string, json: Values) => data(apiRequest<{ data: Enquiry }>(`${A}/enquiries/${id}`, { method: "PATCH", json })),
  deleteEnquiry: (id: string) => apiRequest(`${A}/enquiries/${id}`, { method: "DELETE" }),

  users: () => data(apiRequest<{ data: { id: string; email: string; firstName: string; lastName: string; role?: string; isActive: boolean; lastLoginAt?: string }[] }>(`${A}/users`)),
  createUser: (json: Values) => apiRequest(`${A}/users`, { method: "POST", json }),
  updateUser: (id: string, json: Values) => apiRequest(`${A}/users/${id}`, { method: "PATCH", json }),
  audit: (q: Query) => apiRequest<Paged<{ _id: string; actorEmail?: string; role?: string; action: string; summary?: string; createdAt: string }>>(`${A}/audit${qs(q)}`),
};
