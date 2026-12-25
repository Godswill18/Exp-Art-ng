import { describe, expect, it } from "vitest";
import { CONTENT, KINDS } from "../definitions";
import { toForm, toPayload } from "../fields";

describe("forms", () => {
  it("shows event times in Lagos and sends them back unchanged", () => {
    const form = toForm(KINDS.events.fields, { title: "A", startsAt: "2099-03-04T17:30:00.000Z" });
    expect(form.startsAt).toBe("2099-03-04T18:30");
    expect(new Date(toPayload(KINDS.events.fields, form).startsAt as string).toISOString()).toBe("2099-03-04T17:30:00.000Z");
  });
  it("leaves an empty web address for the API to create", () => {
    expect(toPayload(KINDS.experiences.fields, toForm(KINDS.experiences.fields, { title: "A" }))).not.toHaveProperty("slug");
  });
  it("keeps the section order, adds any missing section, and drops unknown ones", () => {
    const form = toForm(CONTENT.home.fields, { order: ["cta", "unknown", "intro"], hidden: ["cta", "unknown"] });
    expect((form.order as string[]).slice(0, 2)).toEqual(["cta", "intro"]);
    expect(form.order).toHaveLength(8);
    expect(form.hidden).toEqual(["cta"]);
  });
  it("stores page images as references", () => {
    const form = toForm(CONTENT.about.fields, { heroImage: { mediaId: "m1" } });
    expect(form.heroImage).toBe("m1");
    expect(toPayload(CONTENT.about.fields, form)).toMatchObject({ heroImage: { mediaId: "m1" }, whyImage: null });
  });
});
