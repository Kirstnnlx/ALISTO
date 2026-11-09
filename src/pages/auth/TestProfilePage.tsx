// TEMPORARY page to prove the backend works.
// Delete when the real dashboard is wired up.

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function TestProfilePage() {
  const [out, setOut] = useState("Loading...");
  const [attack, setAttack] = useState("");

  useEffect(() => {
    async function loadProfile() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setOut("Not logged in");
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      setOut(
        JSON.stringify(
          {
            email: user.email,
            profile: data,
            error,
          },
          null,
          2
        )
      );
    }

    loadProfile();
  }, []);

  // security check: this MUST fail with
  // "Only an admin can change role..."
  async function tryAdmin() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setAttack("Not logged in");
      return;
    }

    const { error } = await supabase
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", user.id);

    setAttack(
      error
        ? `Blocked (good): ${error.message}`
        : "WORKED (bad!) - role protection is broken"
    );
  }

  return (
    <div style={{ padding: 24 }}>
      <pre>{out}</pre>

      <button onClick={tryAdmin} className="bg-blue-400">
        Try to make myself admin (should fail)
      </button>

      <p>{attack}</p>
    </div>
  );
}
