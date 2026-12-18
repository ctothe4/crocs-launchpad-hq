import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

/** After a full-page sign-in lands on the home page, sends staff back to the admin area once the session exists. */
const AdminReturn = () => {
  const navigate = useNavigate();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session && sessionStorage.getItem("ca-admin-return")) {
        sessionStorage.removeItem("ca-admin-return");
        if (!window.location.pathname.startsWith("/admin")) navigate("/admin", { replace: true });
      }
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);
  return null;
};

export default AdminReturn;
