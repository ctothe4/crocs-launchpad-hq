import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { notifyOwner } from "npm:@lovable.dev/email-js@0.12.0";
import { z } from "npm:zod@3.25.76";

const response = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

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

const interestSchema = base.extend({
  kind: z.literal("interest"),
  studentName: z.string().trim().min(2, "Please enter the student's name").max(120),
  entryYear: z.literal("2027"),
  gradeInterest: optionalText(120),
  message: optionalText(2000),
  consent,
  website,
});

const applicationSchema = base.extend({
  kind: z.literal("application"),
  studentName: z.string().trim().min(2, "Please enter the student's name").max(120),
  dob: z.string().date("Please enter a valid date of birth").refine((value) => new Date(`${value}T00:00:00Z`) < new Date(), "Date of birth must be in the past"),
  currentSchool: optionalText(160),
  currentGrade: optionalText(120),
  entryYear: z.literal("2027"),
  desiredGrade: requiredText(120, "Please enter the desired year or grade"),
  relationship: z.enum(["Mother", "Father", "Guardian", "Other"]),
  city: optionalText(120),
  notes: optionalText(2000),
  consent,
  declaration: z.literal(true, { errorMap: () => ({ message: "Please confirm the information is accurate" }) }),
  website,
});

const submissionSchema = z.discriminatedUnion("kind", [interestSchema, applicationSchema]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return response({ error: "Method not allowed" }, 405);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return response({ error: "Please submit valid form data." }, 400);
  }

  const parsed = submissionSchema.safeParse(body);
  if (!parsed.success) {
    return response({ error: "Please check the highlighted fields.", fieldErrors: parsed.error.flatten().fieldErrors }, 400);
  }

  const data = parsed.data;
  const id = crypto.randomUUID();
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const row = data.kind === "interest"
    ? {
        id,
        parent_name: data.parentName,
        email: data.email,
        phone: data.phone,
        student_name: data.studentName,
        entry_year: data.entryYear,
        grade_interest: data.gradeInterest || null,
        message: data.message || null,
        consent: data.consent,
        is_spam: Boolean(data.website),
      }
    : {
        id,
        student_name: data.studentName,
        date_of_birth: data.dob,
        current_school: data.currentSchool || null,
        current_grade: data.currentGrade || null,
        entry_year: data.entryYear,
        desired_grade: data.desiredGrade,
        parent_name: data.parentName,
        relationship: data.relationship,
        email: data.email,
        phone: data.phone,
        city: data.city || null,
        notes: data.notes || null,
        consent: data.consent,
        declaration: data.declaration,
        is_spam: Boolean(data.website),
      };

  const table = data.kind === "interest" ? "expression_of_interest_submissions" : "application_submissions";
  const { error } = await supabase.from(table).insert(row);
  if (error) {
    console.error("Admissions submission insert failed", error.message);
    return response({ error: "We could not save your submission. Please try again." }, 500);
  }

  if (!data.website) {
    const text = data.kind === "interest"
      ? [
          "New Crocs Academy expression of interest",
          `Reference: ${id}`,
          `Parent / guardian: ${data.parentName}`,
          `Email: ${data.email}`,
          `Telephone / WhatsApp: ${data.phone}`,
          `Student: ${data.studentName}`,
          `Entry year: ${data.entryYear}`,
          `Year / grade of interest: ${data.gradeInterest || "Not provided"}`,
          `Message: ${data.message || "None"}`,
        ].join("\n")
      : [
          "New Crocs Academy application",
          `Reference: ${id}`,
          `Student: ${data.studentName}`,
          `Date of birth: ${data.dob}`,
          `Current school: ${data.currentSchool || "Not provided"}`,
          `Current year / grade: ${data.currentGrade || "Not provided"}`,
          `Desired entry: ${data.entryYear} — ${data.desiredGrade}`,
          `Parent / guardian: ${data.parentName} (${data.relationship})`,
          `Email: ${data.email}`,
          `Telephone / WhatsApp: ${data.phone}`,
          `Town / city: ${data.city || "Not provided"}`,
          `Notes: ${data.notes || "None"}`,
        ].join("\n");

    try {
      const result = await notifyOwner(
        {
          subject: data.kind === "interest" ? "New Crocs Academy expression of interest" : "New Crocs Academy application",
          text,
          replyTo: data.email,
        },
        { apiKey: Deno.env.get("LOVABLE_API_KEY"), idempotencyKey: `${data.kind}-${id}` },
      );
      console.log("owner notification", JSON.stringify(result));
    } catch (error) {
      console.error("Owner notification failed", error instanceof Error ? error.message : "Unknown error");
    }
  }

  return response({ ok: true, id });
});
