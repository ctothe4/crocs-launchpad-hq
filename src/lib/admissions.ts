import { z } from "zod";

const requiredText = (max: number, message: string) => z.string().trim().min(1, message).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional().default("");
const phone = z.string().trim().min(6, "Please enter a telephone or WhatsApp number").max(40).regex(/^[+0-9()\-\s.]+$/, "Please enter a valid telephone or WhatsApp number");
const consent = z.literal(true, { errorMap: () => ({ message: "Please confirm consent to be contacted" }) });
const website = z.string().max(200).optional().default("");

const base = z.object({
  parentName: z.string().trim().min(2, "Please enter your full name").max(120),
  email: z.string().trim().email("Please enter a valid email address").max(255),
  phone,
});

export const interestFormSchema = base.extend({
  kind: z.literal("interest"),
  studentName: z.string().trim().min(2, "Please enter the student's name").max(120),
  entryYear: z.literal("2027"),
  gradeInterest: optionalText(120),
  message: optionalText(2000),
  consent,
  website,
});

export const applicationFormSchema = base.extend({
  kind: z.literal("application"),
  studentName: z.string().trim().min(2, "Please enter the student's name").max(120),
  dob: z.string().date("Please enter a valid date of birth").refine((value) => new Date(`${value}T00:00:00Z`) < new Date(), "Date of birth must be in the past"),
  currentSchool: optionalText(160),
  currentGrade: optionalText(120),
  entryYear: z.literal("2027"),
  desiredGrade: requiredText(120, "Please enter the desired year or grade"),
  relationship: z.enum(["Mother", "Father", "Guardian", "Other"], { errorMap: () => ({ message: "Please select your relationship to the student" }) }),
  city: optionalText(120),
  notes: optionalText(2000),
  consent,
  declaration: z.literal(true, { errorMap: () => ({ message: "Please confirm the information is accurate" }) }),
  website,
});

export type AdmissionsFormKind = "interest" | "application";
