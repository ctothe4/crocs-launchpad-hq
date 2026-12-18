import { FormEvent, useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import {
  KIND_LABELS, PAGE_SIZE, STATUS_LABELS, TABLES, buildSearchFilter, isStatus, referenceFor, statusesFor,
  type SubmissionKind, type SubmissionStatus,
} from "@/lib/adminSubmissions";
import { brand } from "@/lib/site";
import { cn } from "@/lib/utils";
import AdminOverview from "./AdminOverview";
import SubmissionDetail, { type SubmissionRow } from "./SubmissionDetail";

const fmt = (value: string) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const AdminDashboard = ({ email }: { email: string }) => {
  const [params, setParams] = useSearchParams();
  const overview = params.get("type") === "overview";
  const kind: SubmissionKind = params.get("type") === "application" ? "application" : "interest";
  const rawStatus = params.get("status");
  const filter: SubmissionStatus | "all" | "spam" = rawStatus === "spam" ? "spam" : isStatus(rawStatus, kind) ? rawStatus : "all";
  const q = params.get("q") ?? "";
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const [draft, setDraft] = useState(q);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => setDraft(q), [q]);

  const update = (changes: Record<string, string | null>) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete("page");
      Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
      return next;
    });

  const list = useQuery({
    queryKey: ["admin-submissions", kind, filter, q, page],
    placeholderData: keepPreviousData,
    enabled: !overview,
    queryFn: async () => {
      const from = (page - 1) * PAGE_SIZE;
      let query = supabase
        .from(TABLES[kind])
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, from + PAGE_SIZE - 1);
      query = filter === "spam" ? query.eq("is_spam", true) : query.eq("is_spam", false);
      if (filter !== "all" && filter !== "spam") query = query.eq("status", filter);
      const search = buildSearchFilter(q);
      if (search) query = query.or(search);
      const { data, error, count } = await query;
      // Asking for a page past the last one is not a failure: show an empty page and step back below.
      if (error?.code === "PGRST103") return { rows: [] as SubmissionRow[], count: 0, pastEnd: true };
      if (error) throw error;
      return { rows: (data ?? []) as unknown as SubmissionRow[], count: count ?? 0, pastEnd: false };
    },
  });

  const pastEnd = list.data?.pastEnd === true && page > 1;
  useEffect(() => {
    if (!pastEnd) return;
    setParams((prev) => { const next = new URLSearchParams(prev); next.delete("page"); return next; }, { replace: true });
  }, [pastEnd, setParams]);

  const rows = list.data?.rows ?? [];
  const total = list.data?.count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const openRow = rows.find((row) => row.id === openId) ?? null;

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    update({ q: draft.trim() || null });
  };

  return (
    <div className="min-h-screen bg-ivory text-forest">
      <header className="bg-forest text-ivory">
        <div className="container py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img src={brand.crest} alt="Crocs Academy Official Crest" className="h-12 w-auto" />
            <div>
              <div className="label-caps text-gold">Admissions Office</div>
              <div className="font-serif text-xl">Submissions</div>
            </div>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-ivory/70 break-all">{email}</span>
            <Button type="button" variant="outline" size="sm" className="bg-transparent border-ivory/40 text-ivory hover:bg-ivory hover:text-forest" onClick={() => supabase.auth.signOut()}>
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-10">
        <h1 className="sr-only">Admissions submissions</h1>
        <div role="tablist" aria-label="Submission type" className="flex flex-wrap gap-2 border-b border-forest/20">
          <button
            role="tab"
            type="button"
            aria-selected={overview}
            onClick={() => { setOpenId(null); update({ type: "overview", status: null, q: null }); }}
            className={cn("px-4 py-3 nav-caps border-b-2 -mb-px transition-colors", overview ? "border-gold text-forest" : "border-transparent text-forest/55 hover:text-forest")}
          >
            Overview
          </button>
          {(Object.keys(KIND_LABELS) as SubmissionKind[]).map((value) => (
            <button
              key={value}
              role="tab"
              type="button"
              aria-selected={!overview && kind === value}
              onClick={() => { setOpenId(null); update({ type: value === "interest" ? null : value, status: null }); }}
              className={cn("px-4 py-3 nav-caps border-b-2 -mb-px transition-colors", !overview && kind === value ? "border-gold text-forest" : "border-transparent text-forest/55 hover:text-forest")}
            >
              {KIND_LABELS[value]}
            </button>
          ))}
        </div>

        {overview ? <AdminOverview /> : (<>
        <div className="mt-6 flex flex-col md:flex-row gap-3 md:items-end">
          <form onSubmit={onSearch} role="search" className="flex flex-1 gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-forest/50" aria-hidden />
              <Input aria-label="Search submissions" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Search by student, parent, email or phone" className="pl-9 bg-white" maxLength={80} />
            </div>
            <Button type="submit">Search</Button>
            {q && <Button type="button" variant="outline" onClick={() => update({ q: null })}>Clear</Button>}
          </form>
          <div className="md:w-52">
            <Select value={filter} onValueChange={(value) => update({ status: value === "all" ? null : value })}>
              <SelectTrigger aria-label="Filter by status" className="bg-white"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {statusesFor(kind).map((value) => <SelectItem key={value} value={value}>{STATUS_LABELS[value]}</SelectItem>)}
                <SelectItem value="spam">Spam</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <p className="mt-6 text-sm text-forest/65" aria-live="polite">
          {list.isLoading ? "Loading submissions…" : list.isError ? "" : `${total} ${total === 1 ? "submission" : "submissions"}`}
        </p>

        {list.isError ? (
          <div role="alert" className="mt-4 border border-destructive/40 p-6">
            <p>Submissions could not be loaded.</p>
            <Button type="button" variant="outline" className="mt-4" onClick={() => list.refetch()}>Try again</Button>
          </div>
        ) : (
          <div className="mt-3 bg-white border border-forest/15 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Received</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Parent / guardian</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!list.isLoading && rows.length === 0 && (
                  <TableRow><TableCell colSpan={7} className="py-12 text-center text-forest/60">No submissions match this view.</TableCell></TableRow>
                )}
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="whitespace-nowrap">{fmt(row.created_at)}</TableCell>
                    <TableCell className="whitespace-nowrap font-medium">{referenceFor(row.id)}</TableCell>
                    <TableCell>{row.student_name}</TableCell>
                    <TableCell>{row.parent_name}</TableCell>
                    <TableCell><div className="break-all">{row.email}</div><div className="text-forest/60">{row.phone}</div></TableCell>
                    <TableCell>
                      <Badge variant={row.status === "new" ? "default" : "secondary"}>{STATUS_LABELS[row.status as SubmissionStatus] ?? row.status}</Badge>
                      {row.fees_sent_at && <div className="mt-1 text-xs text-forest/60 whitespace-nowrap">Fees sent</div>}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button type="button" variant="outline" size="sm" onClick={() => setOpenId(row.id)} aria-label={`Review ${row.student_name}, ${referenceFor(row.id)}`}>Review</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {pages > 1 && (
          <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-4">
            <Button type="button" variant="outline" disabled={page <= 1} onClick={() => setParams((prev) => { const next = new URLSearchParams(prev); next.set("page", String(page - 1)); return next; })}>Previous</Button>
            <span className="text-sm text-forest/65">Page {Math.min(page, pages)} of {pages}</span>
            <Button type="button" variant="outline" disabled={page >= pages} onClick={() => setParams((prev) => { const next = new URLSearchParams(prev); next.set("page", String(page + 1)); return next; })}>Next</Button>
          </nav>
        )}
        </>)}
      </main>

      <SubmissionDetail kind={kind} row={openRow} onClose={() => setOpenId(null)} />
    </div>
  );
};

export default AdminDashboard;
