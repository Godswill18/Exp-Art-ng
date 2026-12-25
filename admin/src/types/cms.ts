export type Status = "draft" | "review" | "published" | "archived";

export interface Media {
  id: string; src: string | null; thumb: string | null; alt: string; caption: string; title: string;
  folder: string; width: number; height: number; bytes: number; mime: string; originalName?: string; createdAt: string;
}
export interface Usage { type: string; id: string; title: string; status: string }
export interface Meta { page: number; limit: number; total: number; pages: number }
export interface Paged<T> { data: T[]; meta: Meta }

export type Values = Record<string, unknown>;
export interface Item extends Values { _id: string; title: string; slug?: string; status: Status; updatedAt: string }

export interface Enquiry {
  _id: string; name: string; email: string; phone: string; experience: string; preferredDate: string; flexibleDates: boolean;
  guests?: number; message: string; source: string; status: string; internalNote: string; createdAt: string;
}
