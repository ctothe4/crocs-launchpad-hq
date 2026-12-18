import { describe, expect, it } from "vitest";
import { applicationFormSchema, interestFormSchema } from "@/lib/admissions";

const validInterest = {
  kind: "interest" as const,
  parentName: "Chanda Mwape",
  email: "parent@example.com",
  phone: "+260 971 234 567",
  studentName: "Mutale Mwape",
  entryYear: "2027" as const,
  gradeInterest: "Grade 4",
  message: "Please share admissions information.",
  consent: true as const,
  website: "",
};

const validApplication = {
  ...validInterest,
  kind: "application" as const,
  dob: "2015-06-15",
  currentSchool: "Example Primary School",
  currentGrade: "Grade 5",
  desiredGrade: "Grade 6",
  relationship: "Mother" as const,
  city: "Lusaka",
  notes: "No additional notes.",
  declaration: true as const,
};

describe("admissions form validation", () => {
  it("requires consent before registering interest", () => {
    const result = interestFormSchema.safeParse({ ...validInterest, consent: false });
    expect(result.success).toBe(false);
    expect(result.error?.flatten().fieldErrors.consent?.[0]).toBe("Please confirm consent to be contacted");
  });

  it("rejects a future student date of birth", () => {
    const result = applicationFormSchema.safeParse({ ...validApplication, dob: "2999-01-01" });
    expect(result.success).toBe(false);
    expect(result.error?.flatten().fieldErrors.dob?.[0]).toBe("Date of birth must be in the past");
  });

  it("accepts a complete application with consent and an accuracy declaration", () => {
    expect(applicationFormSchema.safeParse(validApplication).success).toBe(true);
  });
});
