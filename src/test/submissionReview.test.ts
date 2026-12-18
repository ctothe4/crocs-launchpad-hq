import { describe, expect, it } from "vitest";
import { buildReviewInput, mergeMissing } from "../../supabase/functions/summarise-submission/review";

const application = {
  student_name: "Test Student", parent_name: "Test Parent", email: "parent@example.com", phone: "+260 000 000",
  date_of_birth: "2015-01-01", entry_year: "2027", desired_grade: "Grade 8", current_grade: "", current_school: null,
  city: "Lusaka", notes: "She enjoys chess and swimming.",
};

describe("submission review aid", () => {
  it("never passes names, contact details or date of birth to the model", () => {
    const input = buildReviewInput("application", application);
    const sent = JSON.stringify(input);
    for (const secret of ["Test Student", "Test Parent", "parent@example.com", "+260 000 000", "2015-01-01"]) {
      expect(sent).not.toContain(secret);
    }
    expect(input.freeText).toBe("She enjoys chess and swimming.");
  });

  it("flags the optional answers a family left blank", () => {
    expect(buildReviewInput("application", application).blankFields).toEqual(["Current school", "Current year or grade"]);
    expect(buildReviewInput("interest", { entry_year: "2027", message: "  " }).blankFields).toEqual(["Year or grade of interest", "Message"]);
  });

  it("lists blank answers first and drops repeats from the model", () => {
    expect(mergeMissing(["City"], ["city", "Sporting background is not mentioned", " "])).toEqual([
      "City was left blank",
      "Sporting background is not mentioned",
    ]);
  });
});
