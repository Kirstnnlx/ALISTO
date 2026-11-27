import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-developer-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  try {
    const expectedSecret = Deno.env.get("DEVELOPER_INVITE_SECRET");
    const providedSecret = req.headers.get("x-developer-secret");

    if (!expectedSecret || !providedSecret || providedSecret !== expectedSecret) {
      return jsonResponse({ error: "Unauthorized: Invalid developer secret." }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const siteUrl = Deno.env.get("SITE_URL") || req.headers.get("origin") || "http://localhost:5173";

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: "Server configuration is incomplete." }, 500);
    }

    const body = await req.json();
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const role = body.role;
    const rawSpecialization =
      typeof body.specialization === "string" ? body.specialization.trim() : "";

    const assignedBarangays =
      role === "expert" && Array.isArray(body.assignedBarangays)
        ? Array.from(
            new Set(
              body.assignedBarangays
                .filter((b: unknown): b is string => typeof b === "string")
                .map((b) => b.trim())
                .filter(Boolean)
            )
          )
        : [];

    if (fullName.length < 2) {
      return jsonResponse({ error: "Full name must be at least 2 characters." }, 400);
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ error: "Please enter a valid email address." }, 400);
    }

    if (role !== "expert" && role !== "office") {
      return jsonResponse({ error: "Role must be either 'expert' or 'office'." }, 400);
    }

    if (role === "expert" && rawSpecialization.length < 2) {
      return jsonResponse(
        { error: "Specialization is required when inviting an expert." },
        400
      );
    }

    const specialization = role === "expert" ? rawSpecialization : null;

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const redirectTo = `${siteUrl.replace(/\/$/, "")}/staff/invite`;

    const { data, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
      data: {
        full_name: fullName,
        role,
        specialization,
        assigned_barangays: assignedBarangays,
      },
      redirectTo,
    });

    if (error) {
      return jsonResponse({ error: error.message }, 400);
    }

    if (data?.user?.id) {
      await supabaseAdmin.auth.admin.updateUserById(data.user.id, {
        app_metadata: {
          role,
          specialization,
          assigned_barangays: assignedBarangays,
        },
      });

      const { error: profileError } = await supabaseAdmin
        .from("profiles")
        .upsert(
          {
            id: data.user.id,
            full_name: fullName,
            role,
            specialization,
            assigned_barangays: assignedBarangays,
            onboarding_completed: true,
            is_active: true,
          },
          { onConflict: "id" }
        );

      if (profileError) {
        return jsonResponse({ error: profileError.message }, 500);
      }
    }

    return jsonResponse({
      success: true,
      userId: data.user?.id,
      email,
      role,
      specialization,
      assignedBarangays,
    });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : "Unexpected server error." },
      500
    );
  }
});