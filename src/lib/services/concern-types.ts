/* Shared by the concern views and their parts/ sub-components. */
interface ConcernFact {
  label: string;
  value: string;
  /* Extra detail kept out of the big value; rendered as a footnote with a marker. */
  note?: string;
}

interface ConcernLevel {
  name: string;
  description: string;
}

/* One treatment: a list row (name + tagline) that opens a detail modal. */
export interface ConcernItem {
  name: string;
  tagline?: string;
  description: string;
  /* Kind of treatment, shown as a small label on rows of ungrouped lists and as the modal eyebrow there. */
  modality?: 'laser' | 'peel' | 'microneedling' | 'facial' | 'combo';
  /* Which heading the row sits under — must match a ConcernGroup.name when the section has groups. */
  group?: string;
  /* Modal heading when it should differ from the list name, e.g. */
  detailTitle?: string;
  /* Modal sub-heading when it should differ from the one-line list `tagline`. */
  detailTagline?: string;
  /* Short label/value facts shown in the modal, e.g. */
  facts?: ConcernFact[];
  /* Options within one treatment, e.g. */
  levels?: { title: string; rows: ConcernLevel[] };
  /* A common question, with a short answer and a link to the full FAQ item. */
  faq?: { label: string; href: string; answer?: string };
  /* Modal link to one other treatment in the section. */
  related?: { label: string; name: string };
}

/* A heading with a one-line intro that treatments are listed under. */
export interface ConcernGroup {
  name: string;
  intro?: string;
  /* Renders the group's only treatment as one large row instead of a heading + list. */
  single?: boolean;
}
