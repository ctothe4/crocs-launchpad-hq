import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { KIND_LABELS, STATUS_LABELS, statusesFor, type SubmissionKind } from "@/lib/adminSubmissions";
import FeeSchedule from "./FeeSchedule";

type KindFigures = { total: number; fees_sent: number; by_status: Record<string, number> };
type Overview = {
  interest: KindFigures;
  application: KindFigures & { by_grade: { grade: string; total: number; enrolled: number }[] };
  by_month: { month: string; interest: number; application: number }[];
};

const monthLabel = (value: string) => new Date(`${value}-01T00:00:00`).toLocaleDateString("en-GB", { month: "short", year: "numeric" });

const Stat = ({ label, value, note }: { label: string; value: number; note?: string }) => (
  <div className="bg-white border border-forest/15 p-5">
    <div className="text-sm text-forest/65">{label}</div>
    <div className="mt-2 font-serif text-4xl text-forest">{value}</div>
    {note && <div className="mt-1 text-xs text-forest/55">{note}</div>}
  </div>
);

const Bars = ({ rows }: { rows: { label: string; value: number }[] }) => {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <ul className="mt-4 space-y-3">
      {rows.map((row) => (
        <li key={row.label} className="grid grid-cols-[8.5rem_1fr_2.5rem] items-center gap-3 text-sm">
          <span className="text-forest/75">{row.label}</span>
          <span className="h-2.5 bg-forest/10" aria-hidden>
            <span className="block h-full bg-forest" style={{ width: `${(row.value / max) * 100}%` }} />
          </span>
          <span className="text-right font-medium text-forest">{row.value}</span>
        </li>
      ))}
    </ul>
  );
};

const StatusPanel = ({ kind, figures }: { kind: SubmissionKind; figures: KindFigures }) => (
  <section className="bg-white border border-forest/15 p-6">
    <h2 className="label-caps text-antique">{KIND_LABELS[kind]} by status</h2>
    <Bars rows={statusesFor(kind).map((status) => ({ label: STATUS_LABELS[status], value: figures.by_status[status] ?? 0 }))} />
  </section>
);

const AdminOverview = () => {
  const overview = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admissions_overview");
      if (error) throw error;
      return data as unknown as Overview;
    },
  });

  if (overview.isLoading) return <p role="status" className="mt-8 text-sm text-forest/65">Loading overview…</p>;
  if (overview.isError || !overview.data) {
    return (
      <div role="alert" className="mt-8 border border-destructive/40 p-6">
        <p>The overview could not be loaded.</p>
        <Button type="button" variant="outline" className="mt-4" onClick={() => overview.refetch()}>Try again</Button>
      </div>
    );
  }

  const { interest, application, by_month } = overview.data;
  const count = (status: string) => application.by_status[status] ?? 0;
  const feesSent = interest.fees_sent + application.fees_sent;
  const everyone = interest.total + application.total;

  return (
    <div className="mt-8 space-y-6">
      <p className="text-sm text-forest/65">Figures exclude entries marked as spam.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Expressions of interest" value={interest.total} note={`${interest.by_status.new ?? 0} new`} />
        <Stat label="Applications" value={application.total} note={`${count("new")} new`} />
        <Stat label="Offers awaiting a reply" value={count("offer_made")} note={`${count("offer_accepted")} accepted, not yet enrolled`} />
        <Stat label="Learners enrolled" value={count("enrolled")} note={`${count("waitlisted")} waitlisted`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <StatusPanel kind="application" figures={application} />
        <StatusPanel kind="interest" figures={interest} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="bg-white border border-forest/15 p-6">
          <h2 className="label-caps text-antique">Applications by year or grade</h2>
          {application.by_grade.length === 0 ? <p className="mt-4 text-sm text-forest/60">No applications yet.</p> : (
            <table className="mt-4 w-full text-sm">
              <thead>
                <tr className="text-left text-forest/60">
                  <th scope="col" className="py-2 font-normal">Year or grade (as written by families)</th>
                  <th scope="col" className="py-2 font-normal text-right">Applicants</th>
                  <th scope="col" className="py-2 font-normal text-right">Enrolled</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/10">
                {application.by_grade.map((row) => (
                  <tr key={row.grade}>
                    <th scope="row" className="py-2 font-normal text-left break-words">{row.grade}</th>
                    <td className="py-2 text-right font-medium">{row.total}</td>
                    <td className="py-2 text-right font-medium">{row.enrolled}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="bg-white border border-forest/15 p-6">
          <h2 className="label-caps text-antique">Received each month</h2>
          {by_month.length === 0 ? <p className="mt-4 text-sm text-forest/60">Nothing received in the last 12 months.</p> : (
            <table className="mt-4 w-full text-sm">
              <thead>
                <tr className="text-left text-forest/60">
                  <th scope="col" className="py-2 font-normal">Month</th>
                  <th scope="col" className="py-2 font-normal text-right">Interest</th>
                  <th scope="col" className="py-2 font-normal text-right">Applications</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/10">
                {by_month.map((row) => (
                  <tr key={row.month}>
                    <th scope="row" className="py-2 font-normal text-left">{monthLabel(row.month)}</th>
                    <td className="py-2 text-right font-medium">{row.interest}</td>
                    <td className="py-2 text-right font-medium">{row.application}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="bg-white border border-forest/15 p-6">
          <h2 className="label-caps text-antique">Schedule of fees sent</h2>
          <Bars rows={[
            { label: "Sent", value: feesSent },
            { label: "Not yet sent", value: everyone - feesSent },
          ]} />
          <p className="mt-4 text-sm text-forest/65">
            {interest.fees_sent} of {interest.total} expressions of interest and {application.fees_sent} of {application.total} applications.
          </p>
        </section>
        <FeeSchedule />
      </div>
    </div>
  );
};

export default AdminOverview;
