import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-4-hydrogen"] as const;

interface DraftRequestBody {
  mode: "cluster_warning" | "topic_article";
  threatLabel?: string;
  barangays?: string[];
  atRiskNeighbors?: string[];
  crops?: string[];
  caseCount?: number;
  severityLevel?: string;
  fieldProtocol?: string;
  topic?: string;
  availableSupplies?: string;
}

interface DraftResponsePayload {
  title: string;
  content: string;
  suggestedExpiryDays: number | null;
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return Response.json(
        { error: "Missing Authorization header" },
        { status: 401, headers: corsHeaders }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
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
        { status: 401, headers: corsHeaders }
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
        { status: 403, headers: corsHeaders }
      );
    }

    if (!geminiApiKey) {
      return Response.json(
        { error: "GEMINI_API_KEY secret is not configured" },
        { status: 500, headers: corsHeaders }
      );
    }

    let body: DraftRequestBody;
    try {
      body = (await req.json()) as DraftRequestBody;
    } catch {
      return Response.json(
        { error: "Invalid JSON request body" },
        { status: 400, headers: corsHeaders }
      );
    }

    if (body?.mode !== "cluster_warning" && body?.mode !== "topic_article") {
      return Response.json(
        { error: "Invalid mode: expected 'cluster_warning' or 'topic_article'" },
        { status: 400, headers: corsHeaders }
      );
    }

    if (body.mode === "topic_article" && !body.topic?.trim()) {
      return Response.json(
        { error: "Missing required 'topic' for topic_article mode" },
        { status: 400, headers: corsHeaders }
      );
    }

    let promptText = "";

    if (body.mode === "cluster_warning") {
      const barangayList = (body.barangays ?? []).join(", ") || "Batangas City";
      const neighborList = (body.atRiskNeighbors ?? []).join(", ") || "None";
      const cropList = (body.crops ?? []).join(", ") || "Mixed crops";

      promptText = [
        "You are an agricultural extension writer for OCVAS (Office of the City Veterinarian and Agricultural Services) in Batangas City, Philippines.",
        "Draft a concise, actionable Early Warning Alert in natural Tagalog/Taglish for farmers based ONLY on these verified field facts:",
        `- Threat: ${body.threatLabel || "Crop Pest/Disease Cluster"}`,
        `- Primary Affected Barangays: ${barangayList}`,
        `- At-Risk Neighboring Barangays: ${neighborList}`,
        `- Affected Crops: ${cropList}`,
        `- Verified/Active Case Count: ${body.caseCount ?? 1}`,
        `- Severity: ${body.severityLevel || "elevated"}`,
        `- Field Protocol / Containment Summary: ${body.fieldProtocol || "Immediate field inspection and sanitation of infected plants."}`,
        `- Available OCVAS Support/Supplies: ${body.availableSupplies?.trim() || "Field consultation and technical assistance at OCVAS Batangas City"}`,
        "",
        "Rules:",
        "- Start title with 'Early Warning:' or 'Outbreak Alert:'",
        "- Write content in 2 to 3 clear sentences starting with 'Abiso mula sa OCVAS Batangas City:' explaining the confirmed threat, immediate farm prevention steps, and how to request OCVAS assistance via ALIS'TO.",
        "- Do not invent supplies that were not listed above.",
      ].join("\n");
    } else {
      const areaLabel =
        (body.barangays ?? []).length > 0
          ? (body.barangays ?? []).join(", ")
          : "lahat ng barangay sa Batangas City";

      promptText = [
        "You are an agricultural extension writer for OCVAS Batangas City, Philippines.",
        "Write a practical Voluntary Reference Article ('Karagdagang Kaalaman') in clear Tagalog/Taglish for farmers based on Department of Agriculture (DA / ATI) Integrated Pest Management (IPM) best practices.",
        `- Topic / Crop Focus: ${body.topic!.trim()}`,
        `- Target Area: ${areaLabel}`,
        `- Available OCVAS Programs/Supplies (only mention if provided): ${body.availableSupplies?.trim() || "None specified"}`,
        "",
        "Rules:",
        "- Start title with 'Karagdagang Kaalaman:'",
        "- Write content in 2 to 4 clear, practical sentences starting with 'Karagdagang Kaalaman:' giving step-by-step preventive farming advice suitable for Batangas City farmers.",
      ].join("\n");
    }

    let finalDraft: DraftResponsePayload | null = null;
    let lastErrorReason = "All Gemini models failed to respond";

    for (const model of GEMINI_MODELS) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 35000);

      try {
        const generationConfig: Record<string, unknown> = {
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              title: { type: "STRING" },
              content: { type: "STRING" },
              suggestedExpiryDays: { type: "NUMBER" },
            },
            required: ["title", "content", "suggestedExpiryDays"],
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
          }
        );

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errBody = await response.text().catch(() => "");
          console.error(
            `[ALIS'TO Bulletin AI] ${model} failed (${response.status}):`,
            errBody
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
          parseGeminiJson<Partial<DraftResponsePayload>>(rawJsonText);

        if (parsed?.title?.trim() && parsed?.content?.trim()) {
          finalDraft = {
            title: parsed.title.trim(),
            content: parsed.content.trim(),
            suggestedExpiryDays:
              body.mode === "topic_article"
                ? null
                : typeof parsed.suggestedExpiryDays === "number"
                  ? Math.min(
                      30,
                      Math.max(1, Math.round(parsed.suggestedExpiryDays))
                    )
                  : 7,
          };
          break;
        }

        lastErrorReason = `${model}: Invalid JSON structure`;
      } catch (err) {
        clearTimeout(timeoutId);
        console.error(`[ALIS'TO Bulletin AI] ${model} error:`, err);
        lastErrorReason = "Network or timeout";
      }
    }

    if (!finalDraft) {
      return Response.json(
        { error: lastErrorReason },
        { status: 502, headers: corsHeaders }
      );
    }

    return Response.json(finalDraft, { headers: corsHeaders });
  } catch (err) {
    console.error("[ALIS'TO Bulletin AI] Edge function error:", err);
    return Response.json(
      {
        error:
          err instanceof Error ? err.message : "Unexpected Edge Function error",
      },
      { status: 500, headers: corsHeaders }
    );
  }
});