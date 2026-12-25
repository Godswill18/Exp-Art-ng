import type { Field } from "./fields";

const seo: Field = {
  kind: "group", name: "seo", label: "Search and sharing", help: "Optional. Left empty, the site uses the title, summary and main image.",
  fields: [
    { kind: "text", name: "title", label: "Page title" },
    { kind: "textarea", name: "description", label: "Meta description", help: "Around 150 characters reads best in search results." },
    { kind: "text", name: "canonical", label: "Canonical URL", help: "Only if this content's main home is at a different address." },
    { kind: "text", name: "ogTitle", label: "Sharing title" },
    { kind: "textarea", name: "ogDescription", label: "Sharing description" },
    { kind: "media", name: "ogImage", label: "Sharing image", folder: "site" },
  ],
};
const slug: Field = { kind: "text", name: "slug", label: "Web address", help: "Lowercase words joined by hyphens. Leave empty to create it from the title." };

export interface Kind { key: string; one: string; many: string; path?: string; sorts: [string, string][]; fields: Field[] }

export const KINDS: Record<string, Kind> = {
  experiences: {
    key: "experiences", one: "Experience", many: "Experiences", path: "/experiences", sorts: [["sortOrder", "Site order"], ["updatedAt", "Last updated"], ["title", "Title"]],
    fields: [
      { kind: "text", name: "title", label: "Title", required: true }, slug,
      { kind: "textarea", name: "summary", label: "Summary", help: "Shown on cards and at the top of the page. Needed to publish." },
      { kind: "media", name: "cover", label: "Cover image", folder: "experiences", help: "Needed to publish." },
      { kind: "textarea", name: "description", label: "Full description", rows: 9, help: "Leave an empty line between paragraphs." },
      { kind: "combo", name: "category", label: "Category", options: ["Galleries", "Studio visits", "Street art", "Sculpture", "Cultural spaces"] },
      { kind: "text", name: "location", label: "Location" },
      { kind: "text", name: "duration", label: "Duration" },
      { kind: "text", name: "groupSize", label: "Group size" },
      { kind: "text", name: "availability", label: "Available dates" },
      { kind: "text", name: "priceNote", label: "Price information", help: "Shown as text. The site takes no payments." },
      { kind: "strings", name: "highlights", label: "What to expect", item: "Highlight" },
      { kind: "rows", name: "visitorInfo", label: "Visitor information", item: "Detail", fields: [
        { kind: "text", name: "label", label: "Heading", required: true }, { kind: "textarea", name: "value", label: "Details" }] },
      { kind: "mediaList", name: "images", label: "More photographs", folder: "experiences" },
      { kind: "text", name: "ctaLabel", label: "Request button text" },
      { kind: "toggle", name: "featured", label: "Feature on the homepage" },
      { kind: "number", name: "sortOrder", label: "Position", help: "Lower numbers come first." }, seo,
    ],
  },
  events: {
    key: "events", one: "Event", many: "Events", path: "/events", sorts: [["startsAt", "Event date"], ["updatedAt", "Last updated"], ["title", "Title"]],
    fields: [
      { kind: "text", name: "title", label: "Title", required: true }, slug,
      { kind: "textarea", name: "summary", label: "Summary", help: "Needed to publish." },
      { kind: "media", name: "poster", label: "Poster or cover image", folder: "events" },
      { kind: "datetime", name: "startsAt", label: "Starts (Lagos time)", help: "Leave empty if the date is not confirmed; the site will say so." },
      { kind: "datetime", name: "endsAt", label: "Ends (Lagos time)", help: "The event moves to Past once this has gone by." },
      { kind: "text", name: "venue", label: "Venue" },
      { kind: "text", name: "address", label: "Address" },
      { kind: "combo", name: "category", label: "Category", options: ["Exhibition", "Talk", "Workshop", "Opening"] },
      { kind: "textarea", name: "description", label: "Full description", rows: 9, help: "Leave an empty line between paragraphs." },
      { kind: "textarea", name: "registrationInfo", label: "How to register or enquire" },
      { kind: "mediaList", name: "photos", label: "Event photographs", folder: "events" },
      { kind: "toggle", name: "featured", label: "Feature at the top of the Events page" }, seo,
    ],
  },
  gallery: {
    key: "gallery", one: "Artwork", many: "Gallery", path: "/gallery", sorts: [["position", "Gallery order"], ["updatedAt", "Last updated"], ["title", "Title"]],
    fields: [
      { kind: "media", name: "image", label: "Image", folder: "gallery", required: true },
      { kind: "text", name: "title", label: "Title", required: true },
      { kind: "text", name: "artist", label: "Artist" },
      { kind: "combo", name: "category", label: "Category", options: ["Artworks", "Artists", "Exhibition spaces", "Cultural moments", "Lagos"] },
      { kind: "textarea", name: "description", label: "Description" },
      { kind: "text", name: "caption", label: "Caption", help: "Year, medium or place. Shown beside the artist." },
      { kind: "toggle", name: "featured", label: "Feature full width at the top of the gallery" },
      { kind: "number", name: "position", label: "Position", help: "Lower numbers come first." },
    ],
  },
};

const heading = (name: string, label: string): Field => ({ kind: "group", name, label, fields: [{ kind: "text", name: "eyebrow", label: "Small heading" }, { kind: "text", name: "title", label: "Heading" }] });
const img = (name: string, label: string): Field => ({ kind: "media", name, label, folder: "site", wrap: true });
const HOME = [["intro", "Introduction"], ["featured", "Featured experiences"], ["categories", "Lagos through art"], ["day", "A day with us"], ["events", "Upcoming events"], ["gallery", "Gallery preview"], ["statement", "Brand statement"], ["cta", "Closing call to action"]] as const;
const links = (name: string, label: string): Field => ({ kind: "rows", name, label, item: "Link", fields: [{ kind: "text", name: "label", label: "Text", required: true }, { kind: "text", name: "href", label: "Link", required: true, help: "A page such as /about, or a full https:// address." }] });

export const CONTENT: Record<string, { title: string; path: string; fields: Field[]; intro?: string }> = {
  home: { title: "Homepage", path: "/", fields: [
    { kind: "sections", name: "order", label: "Sections below the hero", options: HOME, help: "Sections with nothing to show, such as events when none are published, stay hidden by themselves." },
    { kind: "group", name: "hero", label: "Hero", fields: [
      { kind: "text", name: "eyebrow", label: "Small heading" }, { kind: "text", name: "heading", label: "Heading" }, { kind: "textarea", name: "description", label: "Description" },
      { kind: "link", name: "primaryCta", label: "Main button" }, { kind: "link", name: "secondaryCta", label: "Second button" },
      { kind: "select", name: "visual", label: "Hero visual", options: [["sculpture", "3D sculpture"], ["image", "Image"]] }, { ...img("image", "Hero image"), help: "Used when the visual is set to Image." } ] },
    { kind: "group", name: "intro", label: "Introduction", fields: [
      { kind: "text", name: "eyebrow", label: "Small heading" }, { kind: "text", name: "heading", label: "Heading", help: "Put *stars* around words to colour them." }, { kind: "textarea", name: "lead", label: "Lead paragraph" },
      { kind: "textarea", name: "body", label: "Second paragraph" }, { kind: "text", name: "linkLabel", label: "Link text" }, { kind: "text", name: "linkHref", label: "Link" }, img("image", "Image") ] },
    heading("featured", "Featured experiences"),
    { kind: "group", name: "categories", label: "Lagos through art", fields: [{ kind: "text", name: "eyebrow", label: "Small heading" }, { kind: "text", name: "title", label: "Heading" }, { kind: "strings", name: "items", label: "List", item: "Line" }, img("image1", "Large image"), img("image2", "Arched image"), img("image3", "Wide image")] },
    { kind: "group", name: "day", label: "A day with us", fields: [{ kind: "text", name: "eyebrow", label: "Small heading" }, { kind: "text", name: "title", label: "Heading" },
      { kind: "rows", name: "steps", label: "Moments", item: "Moment", fields: [{ kind: "text", name: "title", label: "Title", required: true }, { kind: "textarea", name: "text", label: "Text" }, img("image", "Image")] }] },
    heading("events", "Upcoming events"), heading("gallery", "Gallery preview"),
    { kind: "group", name: "statement", label: "Brand statement", fields: [{ kind: "text", name: "line1", label: "First line" }, { kind: "text", name: "highlight1", label: "First highlighted word" }, { kind: "text", name: "line2", label: "Second line" }, { kind: "text", name: "highlight2", label: "Second highlighted word" }] },
    { kind: "group", name: "closingCta", label: "Closing call to action", fields: [{ kind: "text", name: "heading", label: "Heading" }, { kind: "link", name: "primaryCta", label: "Main button" }, { kind: "link", name: "secondaryCta", label: "Second button" }] },
  ] },
  about: { title: "About page", path: "/about", fields: [
    { kind: "textarea", name: "heading", label: "Heading", rows: 2, help: "Start a new line where you want a break." }, { kind: "textarea", name: "intro", label: "Brand description" }, img("heroImage", "Main image"),
    { kind: "text", name: "storyTitle", label: "Story heading" }, { kind: "strings", name: "story", label: "Company story", item: "Paragraph", long: true },
    { kind: "text", name: "missionTitle", label: "Mission heading" }, { kind: "textarea", name: "mission", label: "Mission" },
    { kind: "text", name: "visionTitle", label: "Vision heading" }, { kind: "textarea", name: "vision", label: "Vision" },
    { kind: "text", name: "whyTitle", label: "“Why art” heading" }, img("whyImage", "“Why art” image"),
    { kind: "rows", name: "reasons", label: "“Why art” reasons", item: "Reason", fields: [{ kind: "text", name: "title", label: "Title", required: true }, { kind: "textarea", name: "text", label: "Text" }] },
    { kind: "text", name: "teamTitle", label: "Team heading" },
    { kind: "rows", name: "team", label: "Team and partners", item: "Person", fields: [{ kind: "text", name: "name", label: "Name", required: true }, { kind: "text", name: "role", label: "Role" }, img("image", "Portrait")] },
  ] },
  navigation: { title: "Navigation", path: "/", fields: [links("items", "Menu links"), { kind: "link", name: "cta", label: "Button" }] },
  footer: { title: "Footer", path: "/", fields: [{ kind: "textarea", name: "description", label: "Description" }, links("links", "Links"), { kind: "text", name: "copyright", label: "Copyright text", help: "The © symbol and current year are added for you." }] },
  settings: { title: "Contact details", path: "/contact", intro: "Shown in the footer and on the Contact page. Anything left empty is not shown.", fields: [
    { kind: "text", name: "email", label: "Email" }, { kind: "text", name: "phone", label: "Phone" }, { kind: "textarea", name: "address", label: "Address" },
    { kind: "text", name: "whatsappNumber", label: "WhatsApp number", help: "With country code. The WhatsApp buttons appear once this is set." },
    { kind: "rows", name: "socials", label: "Social media", item: "Profile", fields: [{ kind: "text", name: "label", label: "Text", required: true }, { kind: "text", name: "url", label: "Full link", required: true }] },
  ] },
};
const PAGES: [string, string, string][] = [["home", "Homepage", "/"], ["about", "About", "/about"], ["experiences", "Experiences", "/experiences"], ["events", "Events", "/events"], ["gallery", "Gallery", "/gallery"], ["contact", "Contact", "/contact"], ["enquiry", "Request a tour", "/enquiry"]];
export const SEO_PAGES = PAGES;
for (const [key, title, path] of PAGES) {
  CONTENT[`seo:${key}`] = { title: `SEO: ${title}`, path, fields: (seo as { fields: Field[] }).fields.map((f) => (f.kind === "media" ? { ...f, wrap: true } : f)) };
}
