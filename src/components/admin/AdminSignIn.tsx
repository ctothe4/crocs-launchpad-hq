import { useState } from "react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable/index";
import { brand } from "@/lib/site";

const providerBtn = "w-full h-11 justify-center gap-[10px] px-3 text-sm font-medium leading-5";

const AdminSignIn = () => {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const signIn = async (provider: "google" | "lovable") => {
    setError("");
    setBusy(true);
    sessionStorage.setItem("ca-admin-return", "1");
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
      ...(provider === "google" ? { extraParams: { prompt: "select_account" } } : {}),
    });
    if (result.redirected) return;
    setBusy(false);
    sessionStorage.removeItem("ca-admin-return");
    if (result.error) setError("We could not sign you in. Please try again.");
  };

  return (
    <div className="min-h-screen bg-forest text-ivory flex items-center justify-center px-5 py-16">
      <div className="w-full max-w-md">
        <img src={brand.crest} alt="Crocs Academy Official Crest" className="h-24 w-auto mx-auto" />
        <div className="mt-8 text-center label-caps text-gold">Admissions Office</div>
        <h1 className="mt-4 text-center font-serif font-light text-4xl md:text-5xl">Staff sign in</h1>
        <p className="mt-5 text-center text-ivory/70">This area is private. Only approved Crocs Academy staff can view submissions.</p>
        <div className="mt-10 bg-ivory p-6 space-y-3">
          <Button
            type="button"
            disabled={busy}
            onClick={() => signIn("google")}
            className={`${providerBtn} bg-white text-[#1F1F1F] border border-[#747775] hover:bg-[#F2F2F2]`}
          >
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="!size-[18px]"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
            Continue with Google
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => signIn("lovable")}
            className={`${providerBtn} bg-white text-[#1F1F1F] border border-[#747775] hover:bg-[#F2F2F2] hover:text-[#1F1F1F]`}
          >
            <LovableMark className="!size-[18px]" />
            Continue with Lovable
          </Button>
          {error && <p role="alert" className="pt-2 text-sm text-destructive">{error}</p>}
        </div>
      </div>
    </div>
  );
};

export default AdminSignIn;
