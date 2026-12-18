import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import AdminDashboard from "@/components/admin/AdminDashboard";
import AdminSignIn from "@/components/admin/AdminSignIn";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { supabase } from "@/integrations/supabase/client";

const Shell = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-screen bg-forest text-ivory flex items-center justify-center px-5 py-16">
    <div className="w-full max-w-md text-center">{children}</div>
  </div>
);

const Admin = () => {
  const { loading, session, email, isAdmin, accessError, retryAccess } = useAdminAuth();

  useEffect(() => {
    document.title = "Admissions Office | Crocs Academy";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  if (loading) return <Shell><p role="status" className="text-ivory/70">Checking your access…</p></Shell>;
  if (!session) return <AdminSignIn />;
  if (accessError) {
    return (
      <Shell>
        <h1 className="font-serif font-light text-4xl">We could not check your access.</h1>
        <Button type="button" className="mt-8 bg-gold text-forest hover:bg-parchment" onClick={() => retryAccess()}>Try again</Button>
      </Shell>
    );
  }
  if (!isAdmin) {
    return (
      <Shell>
        <div className="label-caps text-gold">Admissions Office</div>
        <h1 className="mt-4 font-serif font-light text-4xl">This account does not have access.</h1>
        <p className="mt-5 text-ivory/70 break-words">You are signed in as {email}. Only approved Crocs Academy staff can view submissions.</p>
        <div className="mt-8 flex flex-col gap-3">
          <Button type="button" className="bg-gold text-forest hover:bg-parchment" onClick={() => supabase.auth.signOut()}>Sign out</Button>
          <Link to="/" className="nav-caps text-ivory/70 hover:text-gold">Return to website</Link>
        </div>
      </Shell>
    );
  }
  return <AdminDashboard email={email} />;
};

export default Admin;
