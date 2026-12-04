import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-4-hydrogen"] as const;

interface SummarizeRequestBody {
  bulletinId?: string;
  bulletin_id?: string;
}

interface SummarizeResponsePayload {
  summary_taglish: string;
  summary_has_outbreak: boolean;
}

function parseGeminiJson<T>(rawText: string): T | null {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/, "")
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

function shortenForBubble(text: string, maxWords = 14, maxChars = 100): string {
  const singleLine = text.replace(/\s+/g, " ").trim();
  const words = singleLine.split(" ");

  if (words.length <= maxWords && singleLine.length <= maxChars) {
    return singleLine;
  }

  let cut = words.slice(0, maxWords).join(" ");
  if (cut.length > maxChars) {
    cut = cut.slice(0, maxChars).replace(/\s+\S*$/, "").trim();
  }

  cut = cut
    .replace(/\b(at|sa|ng|na|ngunit|pero|para|o|ang|mga)$/i, "")
    .trim();

  if (!/[.!?]$/.test(cut)) {
    cut = `${cut}.`;
  }

  return cut;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return Response.json(
        { error: "Missing Authorization header" },
        { status: 401, headers: corsHeaders },
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY")?.trim();

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !user) {
      return Response.json(
        { error: "Unauthorized caller" },
        { status: 401, headers: corsHeaders },
      );
    }

    const { data: profile } = await userClient
      .from("profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "office" || profile?.is_active === false) {
      return Response.json(
        { error: "Forbidden: Active OCVAS office role required" },
        { status: 403, headers: corsHeaders },
      );
    }

    if (!geminiApiKey) {
      return Response.json(
        { error: "GEMINI_API_KEY secret is not configured" },
        { status: 500, headers: corsHeaders },
      );
    }

    let body: SummarizeRequestBody;
    try {
      body = (await req.json()) as SummarizeRequestBody;
    } catch {
      return Response.json(
        { error: "Invalid JSON request body" },
        { status: 400, headers: corsHeaders },
      );
    }

    const rawBulletinId =
      typeof body?.bulletinId === "string"
        ? body.bulletinId
        : typeof body?.bulletin_id === "string"
          ? body.bulletin_id
          : "";
    const bulletinId = rawBulletinId.trim();

    if (!bulletinId) {
      return Response.json(
        { error: "Missing required 'bulletinId'" },
        { status: 400, headers: corsHeaders },
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: bulletin, error: fetchError } = await adminClient
      .from("ocvas_bulletins")
      .select(
        "id, title, content, bulletin_type, target_barangays, cluster_key",
      )
      .eq("id", bulletinId)
      .single();

    if (fetchError || !bulletin) {
      return Response.json(
        { error: "Bulletin not found" },
        { status: 404, headers: corsHeaders },
      );
    }

    const titleText = String(bulletin.title ?? "").trim();
    const contentText = String(bulletin.content ?? "").trim();
    if (!titleText && !contentText) {
      return Response.json(
        { error: "Bulletin has no title or content to summarize" },
        { status: 400, headers: corsHeaders },
      );
    }

    const barangayLabel =
      Array.isArray(bulletin.target_barangays) &&
      bulletin.target_barangays.length > 0
        ? bulletin.target_barangays.join(", ")
        : "Lahat ng barangay sa Batangas City";

    const promptText = [
      "You are Maya, a warm, friendly mascot helping farmers in Batangas City (OCVAS).",
      "Write ONE short, natural Taglish sentence (8 to 14 words, max 100 characters) for a small speech bubble.",
      "Keep it brief so the farmer can tap 'Tingnan ang abiso' for full details.",
      "",
      "How to write it:",
      "- Mention ONLY the main issue/topic and at most ONE quick action.",
      "- Do NOT list multiple barangays, multiple crops, or multiple steps.",
      "- Sound warm and natural like everyday Taglish, never stiff or textbook-like.",
      "- Use ONLY facts stated in the bulletin below; do not invent dates, places, crops, or advice.",
      "- Set summary_has_outbreak to true ONLY if the bulletin explicitly reports an outbreak, pest/disease spread, or outbreak warning.",
      "",
      "Good example (short & natural):",
      '"May Fall Armyworm alert—magkabit agad ng pheromone traps at i-report kung may makita."',
      "",
      `Bulletin Type: ${bulletin.bulletin_type || "general"}`,
      `Target Barangays: ${barangayLabel}`,
      `Title: ${titleText || "N/A"}`,
      `Content: ${contentText || titleText}`,
    ].join("\n");

    let summaryResult: SummarizeResponsePayload | null = null;
    let lastErrorReason = "All Gemini models failed to respond";

    for (const model of GEMINI_MODELS) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 35000);

      try {
        const generationConfig: Record<string, unknown> = {
          temperature: 0.2,
          maxOutputTokens: 200,
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              summary_taglish: { type: "STRING" },
              summary_has_outbreak: { type: "BOOLEAN" },
            },
            required: ["summary_taglish", "summary_has_outbreak"],
          },
        };

        if (model === "gemini-4-hydrogen") {
          generationConfig.thinkingConfig = {
            thinkingLevel: "LOW",
          };
        }

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": geminiApiKey,
            },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: promptText }] }],
              generationConfig,
            }),
          },
        );

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errBody = await response.text().catch(() => "");
          console.error(
            `[ALIS'TO Bulletin Summary] ${model} failed (${response.status}):`,
            errBody,
          );
          lastErrorReason = `${model} (${response.status})`;
          continue;
        }

        const payload = await response.json();
        const rawJsonText =
          payload?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

        if (!rawJsonText) {
          lastErrorReason = `${model}: Empty AI response`;
          continue;
        }

        const parsed =
          parseGeminiJson<Partial<SummarizeResponsePayload>>(rawJsonText);

        if (
          typeof parsed?.summary_taglish === "string" &&
          parsed.summary_taglish.trim() &&
          typeof parsed?.summary_has_outbreak === "boolean"
        ) {
          summaryResult = {
            summary_taglish: shortenForBubble(parsed.summary_taglish),
            summary_has_outbreak: parsed.summary_has_outbreak,
          };
          break;
        }

        lastErrorReason = `${model}: Invalid JSON structure`;
      } catch (err) {
        clearTimeout(timeoutId);
        console.error(`[ALIS'TO Bulletin Summary] ${model} error:`, err);
        lastErrorReason = "Network or timeout";
      }
    }

    if (!summaryResult) {
      return Response.json(
        { error: lastErrorReason },
        { status: 502, headers: corsHeaders },
      );
    }

    const { error: updateError } = await adminClient
      .from("ocvas_bulletins")
      .update({
        summary_taglish: summaryResult.summary_taglish,
        summary_has_outbreak: summaryResult.summary_has_outbreak,
        summarized_at: new Date().toISOString(),
      })
      .eq("id", bulletin.id);

    if (updateError) {
      console.error(
        "[ALIS'TO Bulletin Summary] DB update failed:",
        updateError,
      );
      return Response.json(
        { error: "Failed to save bulletin summary" },
        { status: 500, headers: corsHeaders },
      );
    }

    return Response.json(
      {
        bulletinId: bulletin.id,
        ...summaryResult,
      },
      { headers: corsHeaders },
    );
  } catch (err) {
    console.error("[ALIS'TO Bulletin Summary] Edge function error:", err);
    return Response.json(
      {
        error:
          err instanceof Error ? err.message : "Unexpected Edge Function error",
      },
      { status: 500, headers: corsHeaders },
    );
  }
});