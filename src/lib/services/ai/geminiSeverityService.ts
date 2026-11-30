export type AiSeverityLevel = "Critical" | "High" | "Moderate" | "Low";

export interface SeverityAnalysisInput {
  crops: string[];
  problemType: string;
  assistanceType: string;
  description: string;
  photos?: File[];
}

export interface SeverityAnalysisResult {
  ai_severity: AiSeverityLevel;
  ai_classification: string;
  ai_confidence: number;
  ai_rationale: string;
}

const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-4-hydrogen"] as const;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.readAsDataURL(file);
  });
}

function buildFallbackResult(
  input: SeverityAnalysisInput,
  reason: string
): SeverityAnalysisResult {
  const categoryMap: Record<string, string> = {
    pest: "Pest / Crop Disease Incident",
    weather: "Weather / Calamity Crop Damage",
    water: "Irrigation / Water Supply Issue",
    other: "General Agricultural Field Issue",
  };

  return {
    ai_severity: "Moderate",
    ai_classification:
      categoryMap[input.problemType] || "General Agricultural Field Issue",
    ai_confidence: 0,
    ai_rationale: `Preliminary fallback assessment (${reason}). Pending manual OCVAS specialist review.`,
  };
}

export async function analyzeReportSeverityWithGemini(
  input: SeverityAnalysisInput
): Promise<SeverityAnalysisResult> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return buildFallbackResult(input, "Gemini API key not configured");
  }

  try {
    const imageParts = await Promise.all(
      (input.photos ?? []).slice(0, 3).map(async (file) => ({
        inlineData: {
          mimeType: file.type || "image/jpeg",
          data: await fileToBase64(file),
        },
      }))
    );

    const promptText = [
      "You are an agricultural assessment assistant for ALIS'TO (Office of the City Veterinarian and Agricultural Services - OCVAS, Batangas City, Philippines).",
      "Analyze the farmer's field report (which may be written in Tagalog, Taglish, or English) and any attached crop photo(s).",
      "",
      `Affected Crops: ${input.crops.join(", ")}`,
      `Problem Category: ${input.problemType}`,
      `Requested Action: ${input.assistanceType}`,
      `Farmer Field Description: "${input.description}"`,
      `Attached Photos Count: ${imageParts.length}`,
      "",
      "IMPORTANT VALIDATION RULES:",
      "- If any attached photo is clearly unrelated to agriculture, crops, farmland, weather damage, irrigation, or livestock (e.g., selfies, indoor objects, screenshots, memes, vehicles), set ai_severity to 'Low', set ai_classification to 'Unrelated / Invalid Attachment', set ai_confidence to 5, and state in ai_rationale that the uploaded image does not depict agricultural crops or field conditions.",
      "- If the text description is gibberish or completely unrelated to farming, set ai_severity to 'Low', set ai_classification to 'Invalid / Non-Agricultural Report', set ai_confidence to 5, and explain why.",
      "",
      "Otherwise, classify the likely agricultural issue and assign a preliminary severity level for OCVAS review:",
      "- Critical: Rapidly spreading outbreak (e.g., Fall Armyworm, Tungro, Bacterial Leaf Blight, African Swine Fever/livestock emergency), total/near-total crop destruction, or severe typhoon/flood devastation requiring immediate emergency dispatch.",
      "- High: Significant active pest infestation, spreading fungal/viral disease, severe drought/flood stress, or major yield loss risk requiring urgent field inspection within 24–48 hours.",
      "- Moderate: Localized or early-stage pest/disease symptoms, moderate water/nutrient stress, or unclear symptoms needing routine field verification.",
      "- Low: Minor cosmetic leaf damage, isolated single-plant issue, or general agricultural inquiry with minimal yield threat.",
      "",
      "Write ai_classification as a concise specific diagnosis (e.g., 'Suspected Rice Tungro Virus', 'Fall Armyworm Infestation', 'Flood / Waterlogging Stress').",
      "Write ai_confidence as a number from 0 to 100 reflecting visual and textual evidence clarity.",
      "Write ai_rationale in 1-2 clear English sentences explaining the visual/textual symptoms that justify the severity.",
    ].join("\n");

    let lastErrorReason = "API request failed";

    for (const model of GEMINI_MODELS) {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 35000);

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          apiKey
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

      window.clearTimeout(timeoutId);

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

      const parsed = JSON.parse(rawJsonText) as Partial<SeverityAnalysisResult>;
      const validSeverities: AiSeverityLevel[] = [
        "Critical",
        "High",
        "Moderate",
        "Low",
      ];

      const normalizedSeverity =
        validSeverities.find(
          (s) => s.toLowerCase() === String(parsed.ai_severity || "").toLowerCase()
        ) ?? "Moderate";

      const clampedConfidence = Math.max(
        0,
        Math.min(100, Math.round(Number(parsed.ai_confidence) || 70))
      );

      return {
        ai_severity: normalizedSeverity,
        ai_classification:
          String(parsed.ai_classification || "").trim() ||
          "Preliminary Crop Stress Assessment",
        ai_confidence: clampedConfidence,
        ai_rationale:
          String(parsed.ai_rationale || "").trim() ||
          "Assessed from submitted farmer description and crop evidence.",
      };
    }

    return buildFallbackResult(input, lastErrorReason);
  } catch (err) {
    console.error("[ALIS'TO AI] Unexpected error:", err);
    return buildFallbackResult(input, "Network or timeout");
  }
}