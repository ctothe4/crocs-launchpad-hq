// Pure helpers for the staff review aid. No imports, so the app's tests can load this file too.

export type ReviewKind = "interest" | "application";
type Row = Record<string, unknown>;

const text = (row: Row, key: string) => String(row[key] ?? "").trim();

/** The family's own free-text answer for each kind of submission. */
const FREE_TEXT: Record<ReviewKind, { key: string; label: string }> = {
  interest: { key: "message", label: "Message" },
  application: { key: "notes", label: "Additional notes from family" },
};

/** Optional answers a family may leave blank, in the words staff see on the dashboard. */
const OPTIONAL: Record<ReviewKind, [string, string][]> = {
  interest: [["grade_interest", "Year or grade of interest"], ["message", "Message"]],
  application: [
    ["current_school", "Current school"],
    ["current_grade", "Current year or grade"],
    ["city", "City"],
    ["notes", "Additional notes from family"],
  ],
};

/** Non-identifying context that helps read the free text. Names, email, phone and date of birth are never included. */
const CONTEXT: Record<ReviewKind, [string, string][]> = {
  interest: [["entry_year", "Entry year"], ["grade_interest", "Year or grade of interest"]],
  application: [
    ["entry_year", "Entry year"],
    ["desired_grade", "Desired year or grade"],
    ["current_grade", "Current year or grade"],
  ],
};

export const buildReviewInput = (kind: ReviewKind, row: Row) => ({
  freeTextLabel: FREE_TEXT[kind].label,
  freeText: text(row, FREE_TEXT[kind].key),
  context: CONTEXT[kind].filter(([key]) => text(row, key)).map(([key, label]) => `${label}: ${text(row, key)}`),
  blankFields: OPTIONAL[kind].filter(([key]) => !text(row, key)).map(([, label]) => label),
});

export type ReviewResult = { summary: string; strengths: string[]; missingDetails: string[]; usedAi: boolean };

/** Blank form answers always come first, exactly as the form names them; the model's extra flags follow without repeats. */
export const mergeMissing = (blankFields: string[], flagged: string[]) => {
  const seen = new Set(blankFields.map((item) => item.toLowerCase()));
  const extra = flagged.map((item) => item.trim()).filter((item) => item && !seen.has(item.toLowerCase()) && seen.add(item.toLowerCase()));
  return [...blankFields.map((label) => `${label} was left blank`), ...extra];
};
