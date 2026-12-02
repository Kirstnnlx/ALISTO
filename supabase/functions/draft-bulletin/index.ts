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

function uniqueCleanList(items?: string[]): string[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const cleaned = String(raw ?? "").trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(cleaned);
    }
  }
  return out;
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

    const uniqueBarangays = uniqueCleanList(body.barangays);
    const uniqueNeighbors = uniqueCleanList(body.atRiskNeighbors);
    const uniqueCrops = uniqueCleanList(body.crops);

    let promptText = "";

    if (body.mode === "cluster_warning") {
      const barangayList =
        uniqueBarangays.length > 0
          ? uniqueBarangays.join(", ")
          : "Batangas City";
      const neighborList =
        uniqueNeighbors.length > 0 ? uniqueNeighbors.join(", ") : "Wala";
      const cropList =
        uniqueCrops.length > 0 ? uniqueCrops.join(", ") : "Iba't ibang pananim";

      promptText = [
        "You are a senior agricultural extension communicator for OCVAS (Office of the City Veterinarian and Agricultural Services) in Batangas City, Philippines.",
        "Your readers are local Filipino farmers reading on mobile phones. Write in natural, respectful, everyday Tagalog/Taglish (avoid stiff bureaucratic translations, awkward grammar, or unexplained English jargon).",
        "",
        "Draft an urgent, easy-to-scan Early Warning Advisory based ONLY on these verified field facts:",
        `- Confirmed Threat: ${body.threatLabel || "Peste o Sakit sa Pananim"}`,
        `- Primary Affected Barangays: ${barangayList}`,
        `- Neighboring Barangays on Watch: ${neighborList}`,
        `- Affected Crops (deduplicated): ${cropList}`,
        `- Verified/Active Cases: ${body.caseCount ?? 1}`,
        `- Severity Level: ${body.severityLevel || "elevated"}`,
        `- Field Containment Protocol: ${body.fieldProtocol || "Agarang pag-inspeksyon ng taniman at pag-aalis ng mga apektadong bahagi ng halaman."}`,
        `- Available OCVAS Support/Supplies: ${body.availableSupplies?.trim() || "Libreng field inspection at technical consultation mula sa OCVAS Batangas City"}`,
        "",
        "Formatting & Writing Rules:",
        "1. Title: Clear, urgent, natural Tagalog/Taglish headline starting with 'Early Warning:' (e.g., 'Early Warning: Babala Laban sa Fall Armyworm sa Maisan').",
        "2. Content structure (use line breaks and bullet points so it is effortless to read):",
        "   - Opening (1–2 short sentences): State clearly what pest/disease was confirmed, in which barangays, and which crops are affected. Address farmers warmly (e.g., 'Abiso mula sa OCVAS Batangas City para sa ating mga magsasaka...').",
        "   - 'Mga Dapat Gawin Agad:' followed by 3 short, practical bullet points ('• ...') giving immediate, safe field actions based on the containment protocol.",
        "   - Closing (1 short sentence): Tell farmers how to get the listed OCVAS support or report symptoms immediately via the ALIS'TO app or at the OCVAS office.",
        "3. Strict accuracy: Never invent free seeds, chemicals, or supplies that were not listed above. Never repeat crop names.",
      ].join("\n");
    } else {
      const areaLabel =
        uniqueBarangays.length > 0
          ? `mga magsasaka sa Brgy. ${uniqueBarangays.join(", ")}`
          : "lahat ng magsasaka sa Batangas City";

      promptText = [
        "You are a senior agricultural extension communicator for OCVAS (Office of the City Veterinarian and Agricultural Services) in Batangas City, Philippines.",
        "Your readers are local Filipino farmers reading on mobile phones. Write in warm, natural, everyday Tagalog/Taglish that sounds like a helpful Batangas City agriculturist speaking directly to growers.",
        "",
        "Write a practical, easy-to-follow Reference Guide ('Karagdagang Kaalaman') aligned with Department of Agriculture (DA / ATI) Integrated Pest Management (IPM) practices:",
        `- Subject / Topic: ${body.topic!.trim()}`,
        `- Target Audience: ${areaLabel}`,
        `- Available OCVAS Programs / Supplies (mention ONLY if provided): ${body.availableSupplies?.trim() || "None specified"}`,
        "",
        "Formatting & Writing Rules:",
        "1. Title: Engaging, clear Tagalog/Taglish title starting with 'Karagdagang Kaalaman:' (do NOT copy raw user input verbatim; polish it into a proper headline).",
        "2. Content structure (use clean line breaks and bullet points—no walls of text):",
        "   - Opening (1–2 short, welcoming sentences): Explain why this topic matters to farmers right now and what early signs/symptoms to watch out for in the field.",
        "   - 'Mga Hakbang sa Pag-iwas at Pagkontrol:' followed by 3 to 4 concise, actionable bullet points ('• ...') with specific, practical farming steps (e.g., sanitation, proper spacing/water management, natural enemies/traps, safe monitoring).",
        "   - Closing (1–2 short sentences): If OCVAS supplies/programs were specified above, invite farmers to claim them; otherwise invite them to consult OCVAS Batangas City or send photos via ALIS'TO for free technical guidance.",
        "3. Never paste the raw topic string awkwardly inside a sentence. Ensure smooth, grammatically natural Filipino/Taglish throughout.",
      ].join("\n");
    }

    let finalDraft: DraftResponsePayload | null = null;
    let lastErrorReason = "All Gemini models failed to respond";

    for (const model of GEMINI_MODELS) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 35000);

      try {
        const generationConfig: Record<string, unknown> = {
          temperature: 0.45,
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