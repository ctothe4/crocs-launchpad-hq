export type SubmissionKind = "interest" | "application";

export const SUBMISSION_STATUSES = ["new", "in_review", "contacted", "completed", "archived"] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export const STATUS_LABELS: Record<SubmissionStatus, string> = {
  new: "New",
  in_review: "In review",
  contacted: "Contacted",
  completed: "Completed",
  archived: "Archived",
};

export const KIND_LABELS: Record<SubmissionKind, string> = {
  interest: "Expressions of Interest",
  application: "Applications",
};

export const TABLES = {
  interest: "expression_of_interest_submissions",
  application: "application_submissions",
} as const;

export const PAGE_SIZE = 25;
export const NOTES_MAX = 5000;

export const isStatus = (value: string | null): value is SubmissionStatus =>
  !!value && (SUBMISSION_STATUSES as readonly string[]).includes(value);

export const referenceFor = (id: string) => `CA-${id.slice(0, 8).toUpperCase()}`;

/** Removes characters that have a meaning in a database filter, so a search is only ever text. */
export const sanitizeSearch = (raw: string) =>
  raw.replace(/[,()"\\%*]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);

const SEARCH_COLUMNS = ["student_name", "parent_name", "email", "phone"] as const;

/** Builds the "matches any of these columns" filter, or null when there is nothing to search for. */
export const buildSearchFilter = (raw: string) => {
  const term = sanitizeSearch(raw);
  if (!term) return null;
  return SEARCH_COLUMNS.map((column) => `${column}.ilike."%${term}%"`).join(",");
};
