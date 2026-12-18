import { describe, expect, it } from "vitest";
import { buildFeesEmail, buildSearchFilter, isStatus, referenceFor, sanitizeSearch, statusesFor } from "@/lib/adminSubmissions";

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

  it("lets only applications reach enrolment stages", () => {
    expect(statusesFor("application")).toEqual(expect.arrayContaining(["offer_made", "offer_accepted", "enrolled", "waitlisted", "declined", "withdrawn"]));
    expect(statusesFor("interest")).not.toContain("enrolled");
    expect(isStatus("enrolled", "application")).toBe(true);
    expect(isStatus("enrolled", "interest")).toBe(false);
  });

  it("addresses the fee schedule email to the family with the document link and reference", () => {
    const href = buildFeesEmail("parent@example.com", "Mrs Banda", "CA-3F9A1C2B", "https://files.example/fees.pdf?token=abc");
    expect(href.startsWith("mailto:parent%40example.com?subject=")).toBe(true);
    const body = decodeURIComponent(href.split("&body=")[1]);
    expect(body).toContain("Dear Mrs Banda,");
    expect(body).toContain("https://files.example/fees.pdf?token=abc");
    expect(body).toContain("CA-3F9A1C2B");
  });
});
