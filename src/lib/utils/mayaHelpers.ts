export type OcvasBulletinRow = {
  id: string;
  reference_code?: string | null;
  bulletin_type?: string | null;
  title?: string | null;
  target_barangays?: string[] | null;
  content?: string | null;
  cluster_key?: string | null;
  status?: string | null;
  expires_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  summary_taglish?: string | null;
  summary_has_outbreak?: boolean | null;
};

export type LatestReportItem = {
  id: string;
  reference_no?: string | null;
  problem_type?: string | null;
  status?: string | null;
  crops?: string[] | null;
  barangay?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
};

const TOPIC_MATCHERS: Array<{ label: string; terms: string[] }> = [
  { label: "fall armyworm", terms: ["fall armyworm", "armyworm", "harabas"] },
  { label: "rice blast", terms: ["rice blast", "blast"] },
  { label: "african swine fever", terms: ["african swine fever", "asf"] },
  { label: "pest infestation", terms: ["pest", "peste", "insekto", "daga"] },
  { label: "plant disease", terms: ["disease", "sakit ng halaman", "blight", "rot"] },
];

export function isOutbreakBulletin(bulletin: OcvasBulletinRow): boolean {
  const typeLower = (bulletin.bulletin_type ?? "").toLowerCase();
  const titleLower = (bulletin.title ?? "").toLowerCase();
  const contentLower = (bulletin.content ?? "").toLowerCase();

  return (
    typeLower.includes("outbreak") ||
    titleLower.includes("outbreak") ||
    contentLower.includes("outbreak") ||
    Boolean(bulletin.cluster_key && bulletin.cluster_key.trim().length > 0)
  );
}

export function extractBulletinTopic(bulletin: OcvasBulletinRow): string {
  const haystack = `${bulletin.title ?? ""} ${bulletin.content ?? ""}`.toLowerCase();

  for (const matcher of TOPIC_MATCHERS) {
    if (matcher.terms.some((term) => haystack.includes(term))) {
      return matcher.label;
    }
  }

  const cleanTitle = bulletin.title?.trim();
  if (cleanTitle) {
    return cleanTitle;
  }

  return "posibleng outbreak";
}

export function buildMayaOutbreakMessage(
  bulletin: OcvasBulletinRow,
  farmerBarangay?: string | null
): string {
  const matchedBarangay =
    farmerBarangay &&
    bulletin.target_barangays?.some(
      (b) => b.trim().toLowerCase() === farmerBarangay.trim().toLowerCase()
    )
      ? farmerBarangay.trim()
      : bulletin.target_barangays?.[0]?.trim() ||
        farmerBarangay?.trim() ||
        "inyong barangay";

  const topic = extractBulletinTopic(bulletin);

  return `Babala para sa ${matchedBarangay}: may ulat ng ${topic}. Buksan ang abiso ng OCVAS para sa buong detalye.`;
}

export function formatLatestReportStatusMessage(report: LatestReportItem): string {
  const ref = report.reference_no?.trim() || "report mo";
  const problem = report.problem_type?.trim() || "iyong sakahan";
  const statusKey = (report.status ?? "").toLowerCase();

  switch (statusKey) {
    case "pending":
      return `Naka-pending pa ang latest report mo (${ref}) tungkol sa ${problem}.`;
    case "in_review":
    case "under_review":
      return `Sinusuri na ang latest report mo (${ref}) tungkol sa ${problem}.`;
    case "assigned":
      return `May nakatalaga nang expert para sa latest report mo (${ref}) tungkol sa ${problem}.`;
    case "assessed":
      return `Na-assess na ang latest report mo (${ref}) tungkol sa ${problem}.`;
    case "resolved":
    case "closed":
      return `Tapos na ang latest report mo (${ref}) tungkol sa ${problem}.`;
    case "rejected":
      return `Na-reject ang latest report mo (${ref}) tungkol sa ${problem}. Silipin ang detalye o magsumite ng bagong report.`;
    default:
      return `Status ng latest report mo (${ref}) tungkol sa ${problem}: ${
        report.status || "updated"
      }.`;
  }
}