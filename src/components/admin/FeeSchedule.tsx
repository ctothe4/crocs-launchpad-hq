import { useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { FEES_BUCKET, FEES_MAX_BYTES, FEES_PATH } from "@/lib/adminSubmissions";

/** Lets staff upload, replace and open the schedule of fees PDF that is sent to families. */
const FeeSchedule = () => {
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);

  const current = useQuery({
    queryKey: ["fee-schedule"],
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(FEES_BUCKET).list("", { search: FEES_PATH });
      if (error) throw error;
      return data.find((file) => file.name === FEES_PATH) ?? null;
    },
  });

  const upload = useMutation({
    mutationFn: async (file: File) => {
      if (file.type !== "application/pdf") throw new Error("Please choose a PDF file.");
      if (file.size > FEES_MAX_BYTES) throw new Error("The PDF must be 10 MB or smaller.");
      const { error } = await supabase.storage.from(FEES_BUCKET).upload(FEES_PATH, file, { upsert: true, contentType: "application/pdf" });
      if (error) throw new Error("The PDF could not be uploaded. Please try again.");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fee-schedule"] });
      toast.success("Schedule of fees uploaded");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const open = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.storage.from(FEES_BUCKET).createSignedUrl(FEES_PATH, 300);
      if (error || !data?.signedUrl) throw new Error("The PDF could not be opened. Please try again.");
      window.open(data.signedUrl, "_blank", "noopener");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const updated = current.data?.updated_at ?? current.data?.created_at;

  return (
    <section aria-labelledby="fee-schedule-title" className="bg-white border border-forest/15 p-6">
      <h2 id="fee-schedule-title" className="label-caps text-antique">Schedule of fees document</h2>
      <p className="mt-3 text-sm text-forest/70" aria-live="polite">
        {current.isLoading ? "Checking…"
          : current.isError ? "The document could not be checked."
          : current.data ? `A PDF is uploaded${updated ? ` (last updated ${new Date(updated).toLocaleDateString("en-GB", { dateStyle: "long" })})` : ""}. Families are sent a link to this document.`
          : "No PDF has been uploaded yet. Upload the official schedule of fees so it can be sent to families."}
      </p>
      <input
        ref={input}
        type="file"
        accept="application/pdf"
        className="sr-only"
        aria-label="Schedule of fees PDF"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload.mutate(file);
          e.target.value = "";
        }}
      />
      <div className="mt-5 flex flex-wrap gap-3">
        <Button type="button" disabled={upload.isPending} onClick={() => input.current?.click()}>
          {upload.isPending ? "Uploading…" : current.data ? "Replace PDF" : "Upload PDF"}
        </Button>
        {current.data && <Button type="button" variant="outline" disabled={open.isPending} onClick={() => open.mutate()}>View current PDF</Button>}
      </div>
    </section>
  );
};

export default FeeSchedule;
