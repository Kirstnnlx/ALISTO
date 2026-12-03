import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type AiSeverityLevel = "Critical" | "High" | "Moderate" | "Low";

interface AnalysisPayload {
  ai_severity: AiSeverityLevel;
  ai_classification: string;
  ai_confidence: number;
  ai_rationale: string;
}

const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-4-hydrogen"] as const;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function buildFallback(problemType: string, reason: string): AnalysisPayload {
  const categoryMap: Record<string, string> = {
    pest: "Pest / Crop Disease Incident",
    weather: "Weather / Calamity Crop Damage",
    water: "Irrigation / Water Supply Issue",
    other: "General Agricultural Field Issue",
  };

  return {
    ai_severity: "Moderate",
    ai_classification:
      categoryMap[problemType] || "General Agricultural Field Issue",
    ai_confidence: 0,
    ai_rationale: `Preliminary fallback assessment (${reason}). Pending manual OCVAS specialist review.`,
  };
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
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY")?.trim();

    // verify the authenticated farmer making the request
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !user) {
      return Response.json(
        { error: "Unauthorized" },
        { status: 401, headers: corsHeaders }
      );
    }

    const { report_id } = (await req.json()) as { report_id?: string };
    if (!report_id) {
      return Response.json(
        { error: "report_id is required" },
        { status: 400, headers: corsHeaders }
      );
    }

    // admin client to fetch the report, attached storage photos, and save assessment
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: report, error: reportError } = await adminClient
      .from("incident_reports")
      .select("id, farmer_id, crops, problem_type, assistance_type, description")
      .eq("id", report_id)
      .single();

    if (reportError || !report) {
      return Response.json(
        { error: "Report not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    if (report.farmer_id !== user.id) {
      return Response.json(
        { error: "Forbidden" },
        { status: 403, headers: corsHeaders }
      );
    }

    // skip if already confirmed by OCVAS
    const { data: existing } = await adminClient
      .from("report_assessments")
      .select("severity_confirmed")
      .eq("report_id", report_id)
      .maybeSingle();

    if (existing?.severity_confirmed) {
      return Response.json(
        { ok: true, skipped: "already_confirmed" },
        { headers: corsHeaders }
      );
    }

    if (!geminiApiKey) {
      const fallback = buildFallback(
        report.problem_type,
        "Server GEMINI_API_KEY not configured"
      );
      await adminClient.from("report_assessments").upsert({
        report_id: report.id,
        ...fallback,
      });
      return Response.json(
        { ok: true, assessment: fallback },
        { headers: corsHeaders }
      );
    }

    // fetch up to 3 attached photos directly from report-media storage
    const { data: mediaRows } = await adminClient
      .from("report_media")
      .select("storage_path, mime_type")
      .eq("report_id", report.id)
      .limit(3);

    const imageParts: Array<{
      inlineData: { mimeType: string; data: string };
    }> = [];

    for (const item of mediaRows ?? []) {
      const { data: fileBlob, error: downloadError } = await adminClient.storage
        .from("report-media")
        .download(item.storage_path);

      if (!downloadError && fileBlob) {
        const buffer = await fileBlob.arrayBuffer();
        imageParts.push({
          inlineData: {
            mimeType: item.mime_type || "image/jpeg",
            data: arrayBufferToBase64(buffer),
          },
        });
      }
    }

    const promptText = [
      "You are an agricultural assessment assistant for ALIS'TO",
      "(Office of the City Veterinarian and Agricultural Services - OCVAS, Batangas City, Philippines).",
      "Analyze the farmer's field report (written in Tagalog, Taglish, or English)",
      "and any attached crop photo(s).",
      "",
      `Affected Crops: ${(report.crops ?? []).join(", ")}`,
      `Problem Category: ${report.problem_type}`,
      `Requested Action: ${report.assistance_type}`,
      `Farmer Field Description: "${report.description ?? ""}"`,
      `Attached Photos Count: ${imageParts.length}`,
      "",
      "IMPORTANT VALIDATION RULES:",
      "- If any attached photo is clearly unrelated to agriculture, crops, farmland,",
      "  weather damage, irrigation, or livestock (e.g., selfies, indoor objects,",
      "  screenshots, memes, vehicles), set ai_severity to 'Low',",
      "  set ai_classification to 'Unrelated / Invalid Attachment',",
      "  set ai_confidence to 5, and state in ai_rationale that the uploaded image",
      "  does not depict agricultural crops or field conditions.",
      "- If the text description is gibberish or completely unrelated to farming,",
      "  set ai_severity to 'Low', set ai_classification to 'Invalid / Non-Agricultural Report',",
      "  set ai_confidence to 5, and explain why.",
      "",
      "Otherwise, classify the likely agricultural issue and assign a preliminary severity level:",
      "- Critical: Rapidly spreading outbreak (e.g., Fall Armyworm, Tungro, Bacterial Leaf Blight,",
      "  African Swine Fever/livestock emergency), total/near-total crop destruction,",
      "  or severe typhoon/flood devastation requiring immediate emergency dispatch.",
      "- High: Significant active pest infestation, spreading fungal/viral disease,",
      "  severe drought/flood stress, or major yield loss risk requiring urgent field inspection",
      "  within 24-48 hours.",
      "- Moderate: Localized or early-stage pest/disease symptoms, moderate water/nutrient stress,",
      "  or unclear symptoms needing routine field verification.",
      "- Low: Minor cosmetic leaf damage, isolated single-plant issue,",
      "  or general agricultural inquiry with minimal yield threat.",
      "",
      "Write ai_classification as a concise specific diagnosis",
      "(e.g., 'Suspected Rice Tungro Virus', 'Fall Armyworm Infestation', 'Flood / Waterlogging Stress').",
      "Write ai_confidence as a number from 0 to 100 reflecting visual and textual evidence clarity.",
      "Write ai_rationale in 1-2 clear English sentences explaining the visual/textual symptoms",
      "that justify the severity.",
    ].join("\n");

    let finalAssessment: AnalysisPayload | null = null;
    let lastErrorReason = "API request failed";

    for (const model of GEMINI_MODELS) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 35000);

      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
            geminiApiKey
          )}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [
                {
                  role: "user",
                  parts: [{ text: promptText }, ...imageParts],
                },
              ],
              generationConfig: {
                thinkingConfig: {
                  thinkingLevel: "LOW",
                },
                responseMimeType: "application/json",
                responseSchema: {
                  type: "OBJECT",
                  properties: {
                    ai_severity: {
                      type: "STRING",
                      enum: ["Critical", "High", "Moderate", "Low"],
                    },
                    ai_classification: {
                      type: "STRING",
                    },
                    ai_confidence: {
                      type: "NUMBER",
                    },
                    ai_rationale: {
                      type: "STRING",
                    },
                  },
                  required: [
                    "ai_severity",
                    "ai_classification",
                    "ai_confidence",
                    "ai_rationale",
                  ],
                },
              },
            }),
          }
        );

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errBody = await response.text().catch(() => "");
          console.error(`[ALIS'TO AI] ${model} failed (${response.status}):`, errBody);
          lastErrorReason = `API status ${response.status}`;
          continue;
        }

        const payload = await response.json();
        const rawJsonText =
          payload?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

        if (!rawJsonText) {
          lastErrorReason = "Empty AI response";
          continue;
        }

        const parsed = JSON.parse(rawJsonText) as Partial<AnalysisPayload>;
        const validSeverities: AiSeverityLevel[] = [
          "Critical",
          "High",
          "Moderate",
          "Low",
        ];

        const normalizedSeverity =
          validSeverities.find(
            (s) =>
              s.toLowerCase() === String(parsed.ai_severity || "").toLowerCase()
          ) ?? "Moderate";

        const clampedConfidence = Math.max(
          0,
          Math.min(100, Math.round(Number(parsed.ai_confidence) || 70))
        );

        finalAssessment = {
          ai_severity: normalizedSeverity,
          ai_classification:
            String(parsed.ai_classification || "").trim() ||
            "Preliminary Crop Stress Assessment",
          ai_confidence: clampedConfidence,
          ai_rationale:
            String(parsed.ai_rationale || "").trim() ||
            "Assessed from submitted farmer description and crop evidence.",
        };
        break;
      } catch (err) {
        clearTimeout(timeoutId);
        console.error(`[ALIS'TO AI] ${model} error:`, err);
        lastErrorReason = "Network or timeout";
      }
    }

    const assessmentToSave =
      finalAssessment ?? buildFallback(report.problem_type, lastErrorReason);

    const { error: upsertError } = await adminClient
      .from("report_assessments")
      .upsert(
        {
          report_id: report.id,
          ai_severity: assessmentToSave.ai_severity,
          ai_classification: assessmentToSave.ai_classification,
          ai_confidence: assessmentToSave.ai_confidence,
          ai_rationale: assessmentToSave.ai_rationale,
        },
        { onConflict: "report_id" }
      );

    if (upsertError) {
      console.error("[ALIS'TO AI] Failed to upsert assessment:", upsertError);
      return Response.json(
        { error: "Failed to save AI assessment" },
        { status: 500, headers: corsHeaders }
      );
    }

    return Response.json(
      { ok: true, assessment: assessmentToSave },
      { headers: corsHeaders }
    );
  } catch (err) {
    console.error("[ALIS'TO AI] Edge function error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500, headers: corsHeaders }
    );
  }
});