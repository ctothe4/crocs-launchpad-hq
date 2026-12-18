import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { placeholders } from "@/lib/site";
import { applicationFormSchema, interestFormSchema, type AdmissionsFormKind } from "@/lib/admissions";
import { supabase } from "@/integrations/supabase/client";
import { Field, inputCls } from "@/components/ca/EnquiryForm";

const sectionTitle = "font-serif text-forest text-3xl md:text-4xl border-t border-antique pt-8";

const AdmissionsForm = ({ kind }: { kind: AdmissionsFormKind }) => {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [reference, setReference] = useState("");
  const isApplication = kind === "application";

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const fd = new FormData(form);
    const payload: Record<string, unknown> = { ...Object.fromEntries(fd.entries()), kind };
    payload.consent = fd.get("consent") === "on";
    if (isApplication) payload.declaration = fd.get("declaration") === "on";

    const schema = isApplication ? applicationFormSchema : interestFormSchema;
    const result = schema.safeParse(payload);
    if (!result.success) {
      const nextErrors: Record<string, string> = {};
      result.error.errors.forEach((error) => {
        nextErrors[String(error.path[0])] = error.message;
      });
      setErrors(nextErrors);
      const firstField = Object.keys(nextErrors)[0];
      form.querySelector<HTMLElement>(`[name="${firstField}"]`)?.focus();
      return;
    }

    setErrors({});
    setSending(true);
    try {
      const { data, error } = await supabase.functions.invoke("submit-admissions-form", { body: result.data });
      if (error || !data?.ok || typeof data.id !== "string") {
        setErrors({ form: "We could not submit your form. Please check your connection and try again." });
      } else {
        setReference(data.id);
      }
    } catch {
      setErrors({ form: "We could not submit your form. Please check your connection and try again." });
    } finally {
      setSending(false);
    }
  };

  if (reference) {
    return (
      <div className="border-t border-antique pt-10" role="status" aria-live="polite">
        <p className="font-serif font-light text-forest text-5xl md:text-6xl">Thank you.</p>
        <p className="mt-6 text-forest/75 text-lg">
          {isApplication ? "Your application has been received. This confirms receipt, not an offer of admission." : "Your expression of interest has been received."}
        </p>
        <p className="mt-4 text-forest/75">The Admissions Team will contact you about next steps.</p>
        <div className="mt-8 border border-forest/20 bg-parchment/40 p-5">
          <div className="label-caps text-antique">Your reference</div>
          <p className="mt-2 text-forest font-medium tracking-wide">CA-{reference.slice(0, 8).toUpperCase()}</p>
        </div>
        {!isApplication && (
          <p className="mt-8 text-forest/75">Ready to complete a full application? <Link to="/apply" className="text-forest underline underline-offset-4 decoration-antique">Start your application</Link>.</p>
        )}
      </div>
    );
  }

  const input = (name: string, type = "text", autoComplete?: string, required = false) => (
    <input
      id={name}
      name={name}
      type={type}
      autoComplete={autoComplete}
      required={required}
      max={type === "date" ? new Date().toISOString().slice(0, 10) : undefined}
      aria-invalid={!!errors[name]}
      aria-describedby={errors[name] ? `${name}-err` : undefined}
      className={inputCls(errors[name])}
    />
  );

  const checkbox = (name: string, children: string) => (
    <div>
      <label className="flex items-start gap-4 cursor-pointer">
        <input type="checkbox" name={name} className="mt-1.5 h-5 w-5 shrink-0 accent-[hsl(var(--forest))]" aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `${name}-err` : undefined} />
        <span className="text-forest/80">{children}</span>
      </label>
      {errors[name] && <p id={`${name}-err`} role="alert" className="mt-2 text-sm text-destructive">{errors[name]}</p>}
    </div>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-12">
      <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="website">Leave this field empty</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {isApplication && (
        <section aria-labelledby="student-details">
          <h2 id="student-details" className={sectionTitle}>Student details</h2>
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-10">
            <Field id="studentName" label="Student's Full Name" error={errors.studentName}>{input("studentName", "text", "name", true)}</Field>
            <Field id="dob" label="Student's Date of Birth" error={errors.dob}>{input("dob", "date", undefined, true)}</Field>
            <Field id="currentSchool" label="Current School" error={errors.currentSchool}>{input("currentSchool", "text", "organization")}</Field>
            <Field id="currentGrade" label="Current Year / Grade" error={errors.currentGrade}>{input("currentGrade")}</Field>
          </div>
        </section>
      )}

      <section aria-labelledby="entry-details">
        <h2 id="entry-details" className={sectionTitle}>{isApplication ? "Requested entry" : "Student and entry details"}</h2>
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-10">
          {!isApplication && <Field id="studentName" label="Student's Full Name" error={errors.studentName}>{input("studentName", "text", "name", true)}</Field>}
          <Field id="entryYear" label="Desired Entry Year" error={errors.entryYear}>
            <select id="entryYear" name="entryYear" required className={inputCls(errors.entryYear)} aria-invalid={!!errors.entryYear}>
              {placeholders.entryYears.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
          </Field>
          {isApplication ? (
            <Field id="desiredGrade" label="Desired Year / Grade" error={errors.desiredGrade} hint="Enter the year or grade you are requesting.">
              {input("desiredGrade", "text", undefined, true)}
            </Field>
          ) : (
            <Field id="gradeInterest" label="Year / Grade of Interest" error={errors.gradeInterest} hint="Optional if you are not yet sure.">
              {input("gradeInterest")}
            </Field>
          )}
        </div>
      </section>

      <section aria-labelledby="parent-details">
        <h2 id="parent-details" className={sectionTitle}>Parent / guardian details</h2>
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-10">
          <Field id="parentName" label="Parent / Guardian Full Name" error={errors.parentName}>{input("parentName", "text", "name", true)}</Field>
          {isApplication && (
            <Field id="relationship" label="Relationship to Student" error={errors.relationship}>
              <select id="relationship" name="relationship" required defaultValue="" className={inputCls(errors.relationship)} aria-invalid={!!errors.relationship} aria-describedby={errors.relationship ? "relationship-err" : undefined}>
                <option value="" disabled>Select relationship</option>
                {["Mother", "Father", "Guardian", "Other"].map((option) => <option key={option}>{option}</option>)}
              </select>
            </Field>
          )}
          <Field id="email" label="Email" error={errors.email}>{input("email", "email", "email", true)}</Field>
          <Field id="phone" label="Telephone / WhatsApp" error={errors.phone}>{input("phone", "tel", "tel", true)}</Field>
          {isApplication && <Field id="city" label="Town / City" error={errors.city}>{input("city", "text", "address-level2")}</Field>}
        </div>
      </section>

      <Field id={isApplication ? "notes" : "message"} label={isApplication ? "Anything you would like Admissions to know?" : "Questions / Message"} error={isApplication ? errors.notes : errors.message}>
        <textarea
          id={isApplication ? "notes" : "message"}
          name={isApplication ? "notes" : "message"}
          rows={5}
          maxLength={2000}
          aria-invalid={!!(isApplication ? errors.notes : errors.message)}
          className={cn(inputCls(isApplication ? errors.notes : errors.message), "resize-y")}
        />
      </Field>

      <div className="space-y-6">
        {isApplication && checkbox("declaration", "I confirm that the information provided in this application is accurate to the best of my knowledge.")}
        {checkbox("consent", `I agree to Crocs Academy contacting me about this ${isApplication ? "application" : "expression of interest"} and storing the details provided for that purpose.`)}
      </div>

      {errors.form && <p role="alert" className="text-destructive">{errors.form}</p>}
      <button type="submit" disabled={sending} className="inline-flex items-center justify-center bg-forest text-ivory nav-caps px-10 py-5 min-h-[52px] hover:bg-croc transition-colors disabled:opacity-60">
        {sending ? "Submitting…" : isApplication ? "Submit Application" : "Submit Expression of Interest"}
      </button>
    </form>
  );
};

export default AdmissionsForm;
