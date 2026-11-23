import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { getMyProfile, nextPathAfterLogin } from "../../lib/services/profile";
import AuthLoadingScreen from "../../components/auth/AuthLoadingScreen";

export default function AuthCallback() {
  const navigate = useNavigate();

  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setHasSession(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) setHasSession(true);
    });
    const timeout = setTimeout(() => navigate("/login", { replace: true }), 8000);
    return () => {
      sub.subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, [navigate]);

  useEffect(() => {
    if (!hasSession) return;
    (async () => {
      const profile = await getMyProfile();
      if (profile && profile.is_active === false) {
        await supabase.auth.signOut();
        navigate("/login", { replace: true });
        return;
      }
      navigate(nextPathAfterLogin(profile), { replace: true });
    })();
  }, [hasSession, navigate]);

  return <AuthLoadingScreen message="Sandali lang, inaayos na ang iyong account..." />;
}