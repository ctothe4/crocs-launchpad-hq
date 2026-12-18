import { describe, expect, it } from "vitest";
import { buildSearchFilter, isStatus, referenceFor, sanitizeSearch } from "@/lib/adminSubmissions";

describe("admin submission search", () => {
  it("searches student, parent, email and phone for the typed text", () => {
    expect(buildSearchFilter(" Mwape ")).toBe(
      'student_name.ilike."%Mwape%",parent_name.ilike."%Mwape%",email.ilike."%Mwape%",phone.ilike."%Mwape%"',
    );
  });

  it("strips characters that could change the filter", () => {
    expect(sanitizeSearch('a,b) or (is_spam.eq.true"%*\\')).toBe("a b or is_spam.eq.true");
    expect(buildSearchFilter(' ,()"% ')).toBeNull();
  });

  it("only accepts known statuses", () => {
    expect(isStatus("contacted")).toBe(true);
    expect(isStatus("deleted")).toBe(false);
    expect(isStatus(null)).toBe(false);
  });

  it("shows the same reference families receive", () => {
    expect(referenceFor("3f9a1c2b-0000-4000-8000-000000000000")).toBe("CA-3F9A1C2B");
  });
});
