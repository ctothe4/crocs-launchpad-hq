import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import {
  KIND_LABELS, NOTES_MAX, STATUS_LABELS, SUBMISSION_STATUSES, TABLES, referenceFor,
  type SubmissionKind, type SubmissionStatus,
} from "@/lib/adminSubmissions";

export type SubmissionRow = Record<string, unknown> & {
  id: string; created_at: string; updated_at: string; status: string; admin_notes: string; is_spam: boolean;
  student_name: string; parent_name: string; email: string; phone: string;
};

type Review = { summary: string; strengths: string[]; missingDetails: string[]; usedAi: boolean };

const ReviewList = ({ title, items, empty }: { title: string; items: string[]; empty: string }) => (
  <div>
    <h4 className="text-sm font-semibold text-forest">{title}</h4>
    {items.length ? (
      <ul className="mt-2 list-disc pl-5 space-y-1 text-forest">{items.map((item) => <li key={item} className="break-words">{item}</li>)}</ul>
    ) : <p className="mt-2 text-forest/60">{empty}</p>}
  </div>
);

const fmtDateTime = (value: string) => new Date(value).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
const fmtDate = (value: string) => new Date(`${value}T00:00:00`).toLocaleDateString("en-GB", { dateStyle: "long" });

const fieldsFor = (kind: SubmissionKind, row: SubmissionRow): [string, string][] => {
  const text = (key: string) => String(row[key] ?? "").trim();
  const common: [string, string][] = [
    ["Student", text("student_name")],
    ["Parent / guardian", text("parent_name")],
    ["Email", text("email")],
    ["Telephone / WhatsApp", text("phone")],
    ["Entry year", text("entry_year")],
  ];
  if (kind === "interest") return [...common, ["Year or grade of interest", text("grade_interest")], ["Message", text("message")]];
  return [
    ...common,
    ["Date of birth", text("date_of_birth") ? fmtDate(text("date_of_birth")) : ""],
    ["Desired year or grade", text("desired_grade")],
    ["Current school", text("current_school")],
    ["Current year or grade", text("current_grade")],
    ["Relationship to student", text("relationship")],
    ["City", text("city")],
    ["Additional notes from family", text("notes")],
  ];
};

const SubmissionDetail = ({ kind, row, onClose }: { kind: SubmissionKind; row: SubmissionRow | null; onClose: () => void }) => {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<SubmissionStatus>("new");
  const [notes, setNotes] = useState("");
  const [spam, setSpam] = useState(false);

  const review = useMutation({
    mutationFn: async (target: { kind: SubmissionKind; id: string }) => {
      const { data, error } = await supabase.functions.invoke("summarise-submission", { body: target });
      if (error) {
        const detail = error instanceof FunctionsHttpError ? await error.context.json().catch(() => null) : null;
        throw new Error(typeof detail?.error === "string" ? detail.error : "The summary could not be created. Please try again.");
      }
      return data as Review;
    },
  });
  const resetReview = review.reset;
  const rowId = row?.id;
  useEffect(() => resetReview(), [rowId, resetReview]);

  useEffect(() => {
    if (!row) return;
    setStatus(row.status as SubmissionStatus);
    setNotes(row.admin_notes ?? "");
    setSpam(row.is_spam);
  }, [row]);

  const save = useMutation({
    mutationFn: async () => {
      if (!row) return;
      const { data, error } = await supabase
        .from(TABLES[kind])
        .update({ status, admin_notes: notes.trim(), is_spam: spam })
        .eq("id", row.id)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Not saved");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-submissions"] });
      toast.success("Changes saved");
      onClose();
    },
    onError: () => toast.error("Your changes could not be saved. Please try again."),
  });

  const dirty = !!row && (status !== row.status || notes.trim() !== (row.admin_notes ?? "") || spam !== row.is_spam);

  return (
    <Sheet open={!!row} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto bg-ivory">
        {row && (
          <>
            <SheetHeader className="text-left">
              <div className="label-caps text-antique">{KIND_LABELS[kind]} · {referenceFor(row.id)}</div>
              <SheetTitle className="font-serif font-normal text-3xl text-forest">{row.student_name}</SheetTitle>
              <SheetDescription className="text-forest/65">
                Received {fmtDateTime(row.created_at)} · Last updated {fmtDateTime(row.updated_at)}
              </SheetDescription>
            </SheetHeader>

            <dl className="mt-8 divide-y divide-forest/15 border-y border-forest/15">
              {fieldsFor(kind, row).map(([label, value]) => (
                <div key={label} className="py-3 grid grid-cols-1 sm:grid-cols-[11rem_1fr] gap-1 sm:gap-4">
                  <dt className="text-sm text-forest/60">{label}</dt>
                  <dd className="text-forest whitespace-pre-wrap break-words">
                    {label === "Email" && value ? <a className="underline underline-offset-4" href={`mailto:${value}`}>{value}</a>
                      : value || <span className="text-forest/40">Not provided</span>}
                  </dd>
                </div>
              ))}
            </dl>

            <section aria-labelledby="review-aid-title" className="mt-8 border border-forest/15 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 id="review-aid-title" className="label-caps text-antique">AI review aid</h3>
                <Button type="button" variant="outline" size="sm" disabled={review.isPending} onClick={() => review.mutate({ kind, id: row.id })}>
                  <Sparkles className="h-4 w-4" aria-hidden />
                  {review.isPending ? "Summarising…" : review.data ? "Summarise again" : "Summarise responses"}
                </Button>
              </div>
              <div aria-live="polite" className="text-sm">
                {!review.data && !review.isError && !review.isPending && (
                  <p className="mt-3 text-forest/65">Summarises what the family wrote, lists the strengths they mention and flags details still missing. Names, contact details and date of birth are not sent.</p>
                )}
                {review.isPending && <p className="mt-3 text-forest/65">Reading the family's response. This can take up to a minute.</p>}
                {review.isError && <p role="alert" className="mt-3 text-destructive">{review.error.message}</p>}
                {review.data && !review.isPending && (
                  <div className="mt-4 space-y-4">
                    <p className="text-forest break-words">{review.data.summary}</p>
                    {review.data.usedAi && <ReviewList title="Key strengths mentioned" items={review.data.strengths} empty="The family's response does not state any." />}
                    <ReviewList title="Missing details to follow up" items={review.data.missingDetails} empty="Nothing flagged." />
                    {review.data.usedAi && <p className="text-xs text-forest/55">Written by AI from the family's own words. It is an aid for staff, not a decision — check it against the response above.</p>}
                  </div>
                )}
              </div>
            </section>

            <form className="mt-8 space-y-6" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
              <div className="space-y-2">
                <Label htmlFor="submission-status">Status</Label>
                <Select value={status} onValueChange={(value) => setStatus(value as SubmissionStatus)}>
                  <SelectTrigger id="submission-status"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SUBMISSION_STATUSES.map((value) => <SelectItem key={value} value={value}>{STATUS_LABELS[value]}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="submission-notes">Private staff notes</Label>
                <Textarea id="submission-notes" rows={5} maxLength={NOTES_MAX} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Only staff can see these notes." />
              </div>
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="submission-spam">Mark as spam</Label>
                <Switch id="submission-spam" checked={spam} onCheckedChange={setSpam} />
              </div>
              <div className="flex gap-3">
                <Button type="submit" disabled={!dirty || save.isPending}>{save.isPending ? "Saving…" : "Save changes"}</Button>
                <Button type="button" variant="outline" onClick={onClose}>Close</Button>
              </div>
            </form>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default SubmissionDetail;
