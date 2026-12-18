import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

/**
 * Tracks the signed-in person and asks the backend whether they are an admin.
 * This only decides what to show: the database itself refuses submissions to anyone who is not an admin.
 */
export const useAdminAuth = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setReady(true);
    });
    supabase.auth.getSession().then(({ data: current }) => {
      setSession(current.session);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  const access = useQuery({
    queryKey: ["admin-access", userId],
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("claim_admin_access");
      if (error) throw error;
      return data === true;
    },
  });

  return {
    loading: !ready || (!!userId && access.isLoading),
    session,
    email: session?.user.email ?? "",
    isAdmin: access.data === true,
    accessError: access.isError,
    retryAccess: access.refetch,
  };
};
