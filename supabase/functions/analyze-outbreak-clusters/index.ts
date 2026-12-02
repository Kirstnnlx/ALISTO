import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type ContagionAssessment =
  | "active_spread"
  | "localized_cluster"
  | "environmental_stress";

interface SanitizedClusterInput {
  clusterId: string;
  clusterKey: string;
  centroid: { lat: number; lng: number };
  barangays: string[];
  incidentCount: number;
  verifiedOrCriticalCount: number;
  crops: string[];
  diagnoses: string[];
  sampleRationales: string[];
}

interface GeminiClusterInsight {
  clusterId: string;
  threatTitle: string;
  contagionAssessment: ContagionAssessment;
  summary: string;
  recommendedBufferMeters: number;
  atRiskNeighborBarangays: string[];
  fieldProtocol: string;
}

const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-4-hydrogen"] as const;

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

    if (!geminiApiKey) {
      return Response.json(
        { error: "Server GEMINI_API_KEY not configured" },
        { status: 500, headers: corsHeaders }
      );
    }

    // verify authenticated user session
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

    // verify OCVAS staff role and upsert shared cluster insights
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: profile } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile || (profile.role !== "office" && profile.role !== "expert")) {
      return Response.json(
        { error: "Forbidden: OCVAS staff access required" },
        { status: 403, headers: corsHeaders }
      );
    }

    const { clusters } = (await req.json()) as {
      clusters?: SanitizedClusterInput[];
    };

    if (!Array.isArray(clusters) || clusters.length === 0) {
      return Response.json({ insights: [] }, { headers: corsHeaders });
    }

    const targetClusters = clusters.slice(0, 6);

    const promptText = [
      "You are the Senior Agricultural Epidemiologist for ALIS'TO",
      "(Office of the City Veterinarian and Agricultural Services - OCVAS, Batangas City, Philippines).",
      "Analyze these pre-clustered geospatial agricultural incident zones and evaluate cross-barangay contagion risk.",
      "",
      "GUIDELINES:",
      "- clusterId must match the exact input clusterId.",
      "- threatTitle: concise 4-7 word tactical outbreak title.",
      "- contagionAssessment: 'active_spread' if pests/pathogens show cross-barangay movement or critical severity, 'localized_cluster' if contained within adjacent plots, or 'environmental_stress' if driven by weather/water conditions.",
      "- summary: 2 concise sentences explaining whether cases indicate vector/pathogen transmission or isolated stress.",
      "- recommendedBufferMeters: integer between 500 and 3000 based on pest/disease mobility.",
      "- atRiskNeighborBarangays: 1 to 3 adjacent Batangas City barangays in the likely path of spread.",
      "- fieldProtocol: 1 concrete, immediate OCVAS field intervention directive.",
      "",
      "Cluster Telemetry:",
      JSON.stringify(targetClusters),
    ].join("\n");

    let parsedInsights: GeminiClusterInsight[] | null = null;
    let lastErrorReason = "All configured Gemini models failed.";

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
                  parts: [{ text: promptText }],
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
                    insights: {
                      type: "ARRAY",
                      items: {
                        type: "OBJECT",
                        properties: {
                          clusterId: { type: "STRING" },
                          threatTitle: { type: "STRING" },
                          contagionAssessment: {
                            type: "STRING",
                            enum: [
                              "active_spread",
                              "localized_cluster",
                              "environmental_stress",
                            ],
                          },
                          summary: { type: "STRING" },
                          recommendedBufferMeters: { type: "NUMBER" },
                          atRiskNeighborBarangays: {
                            type: "ARRAY",
                            items: { type: "STRING" },
                          },
                          fieldProtocol: { type: "STRING" },
                        },
                        required: [
                          "clusterId",
                          "threatTitle",
                          "contagionAssessment",
                          "summary",
                          "recommendedBufferMeters",
                          "atRiskNeighborBarangays",
                          "fieldProtocol",
                        ],
                      },
                    },
                  },
                  required: ["insights"],
                },
              },
            }),
          }
        );

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errBody = await response.text().catch(() => "");
          console.error(
            `[ALIS'TO CLUSTER AI] ${model} failed (${response.status}):`,
            errBody
          );
          lastErrorReason = `Gemini (${model}) synthesis failed (${response.status})`;
          continue;
        }

        const payload = await response.json();
        const rawJsonText =
          payload?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

        if (!rawJsonText) {
          lastErrorReason = `Gemini (${model}) returned empty response`;
          continue;
        }

        const parsed = JSON.parse(rawJsonText) as {
          insights?: Partial<GeminiClusterInsight>[];
        };

        const validAssessments: ContagionAssessment[] = [
          "active_spread",
          "localized_cluster",
          "environmental_stress",
        ];

        const normalized: GeminiClusterInsight[] = [];
        for (const item of parsed.insights ?? []) {
          if (!item.clusterId) continue;

          const matchedAssessment =
            validAssessments.find(
              (a) =>
                a === String(item.contagionAssessment || "").toLowerCase()
            ) ?? "localized_cluster";

          normalized.push({
            clusterId: String(item.clusterId),
            threatTitle:
              String(item.threatTitle || "").trim() ||
              "Spatial Agricultural Cluster Alert",
            contagionAssessment: matchedAssessment,
            summary:
              String(item.summary || "").trim() ||
              "Clustered field reports detected requiring OCVAS perimeter verification.",
            recommendedBufferMeters: Math.min(
              3000,
              Math.max(500, Math.round(Number(item.recommendedBufferMeters) || 1000))
            ),
            atRiskNeighborBarangays: Array.isArray(item.atRiskNeighborBarangays)
              ? item.atRiskNeighborBarangays.map((b) => String(b))
              : [],
            fieldProtocol:
              String(item.fieldProtocol || "").trim() ||
              "Conduct perimeter field inspection across affected barangays.",
          });
        }

        if (normalized.length > 0) {
          parsedInsights = normalized;
          break;
        }

        lastErrorReason = `Gemini (${model}) returned no valid insights`;
      } catch (err) {
        clearTimeout(timeoutId);
        console.error(`[ALIS'TO CLUSTER AI] ${model} error:`, err);
        lastErrorReason = `Gemini (${model}) network or timeout error`;
      }
    }

    if (!parsedInsights) {
      return Response.json(
        { error: lastErrorReason },
        { status: 502, headers: corsHeaders }
      );
    }

    // persist shared insights to outbreak_cluster_insights for all OCVAS staff
    const rowsToUpsert = parsedInsights
      .map((item) => {
        const source = targetClusters.find(
          (c) => c.clusterId === item.clusterId
        );
        if (!source) return null;

        return {
          cluster_key: source.clusterKey,
          threat_title: item.threatTitle,
          contagion_assessment: item.contagionAssessment,
          summary: item.summary,
          recommended_buffer_meters: item.recommendedBufferMeters,
          at_risk_neighbor_barangays: item.atRiskNeighborBarangays,
          field_protocol: item.fieldProtocol,
          incident_count: source.incidentCount,
          generated_by: user.id,
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);

    if (rowsToUpsert.length > 0) {
      const { error: upsertError } = await adminClient
        .from("outbreak_cluster_insights")
        .upsert(rowsToUpsert, { onConflict: "cluster_key" });

      if (upsertError) {
        console.error(
          "[ALIS'TO CLUSTER AI] Failed to upsert cluster insights:",
          upsertError
        );
        return Response.json(
          { error: "Failed to save shared cluster insights" },
          { status: 500, headers: corsHeaders }
        );
      }
    }

    return Response.json({ insights: parsedInsights }, { headers: corsHeaders });
  } catch (err) {
    console.error("[ALIS'TO CLUSTER AI] Edge function error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500, headers: corsHeaders }
    );
  }
});