export type SubmissionKind = "interest" | "application";

/** Statuses an expression of interest can have. */
export const SUBMISSION_STATUSES = ["new", "in_review", "contacted", "completed", "archived"] as const;
/** Stages an application moves through on the way to enrolment. */
export const ENROLMENT_STAGES = ["waitlisted", "offer_made", "offer_accepted", "enrolled", "declined", "withdrawn"] as const;
const APPLICATION_STATUSES = ["new", "in_review", "contacted", ...ENROLMENT_STAGES, "completed", "archived"] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number] | (typeof ENROLMENT_STAGES)[number];

export const STATUS_LABELS: Record<SubmissionStatus, string> = {
  new: "New",
  in_review: "In review",
  contacted: "Contacted",
  completed: "Completed",
  waitlisted: "Waitlisted",
  offer_made: "Offer made",
  offer_accepted: "Offer accepted",
  enrolled: "Enrolled",
  declined: "Declined",
  withdrawn: "Withdrawn",
  archived: "Archived",
};

export const KIND_LABELS: Record<SubmissionKind, string> = {
  interest: "Expressions of Interest",
  application: "Applications & Enrolments",
};

export const TABLES = {
  interest: "expression_of_interest_submissions",
  application: "application_submissions",
} as const;

export const PAGE_SIZE = 25;
export const NOTES_MAX = 5000;

/** Only applications can reach enrolment stages; an expression of interest cannot be "enrolled". */
export const statusesFor = (kind: SubmissionKind): readonly SubmissionStatus[] =>
  kind === "application" ? APPLICATION_STATUSES : SUBMISSION_STATUSES;

export const isStatus = (value: string | null, kind: SubmissionKind = "application"): value is SubmissionStatus =>
  !!value && (statusesFor(kind) as readonly string[]).includes(value);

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

export const FEES_BUCKET = "admissions-documents";
export const FEES_PATH = "schedule-of-fees.pdf";
export const FEES_MAX_BYTES = 10 * 1024 * 1024;
/** How long a link sent to a family keeps working. */
export const FEES_LINK_DAYS = 30;

/** The email staff send with the schedule of fees. It carries a link to the uploaded PDF and never states a fee. */
export const buildFeesEmail = (to: string, parentName: string, reference: string, link: string) => {
  const subject = "Crocs Academy — Schedule of Fees";
  const body = [
    `Dear ${parentName.trim() || "Parent / Guardian"},`,
    "",
    "Thank you for your interest in Crocs Academy.",
    `The schedule of fees can be viewed and downloaded here (the link works for ${FEES_LINK_DAYS} days):`,
    link,
    "",
    `Your reference: ${reference}`,
    "",
    "Crocs Academy Admissions Office",
  ].join("\n");
  return `mailto:${encodeURIComponent(to.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};
