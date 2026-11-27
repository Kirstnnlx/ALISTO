export interface EndorsedResourceRecord {
  approved_resource: string;
  fulfillment_method: string;
  release_date: string;
  endorsed_at?: string;
}

export interface OfficeReportItem {
  id: string;
  reference_code: string;
  crop_type: string;
  category: string;
  requested_action: string;
  description: string;
  barangay: string;
  latitude: number | null;
  longitude: number | null;
  status: string;
  ai_severity: string;
  severity_confirmed: boolean;
  photo_url: string | null;
  photo_filename?: string | null;
  created_at: string;
  updated_at?: string | null;
  assessment_updated_at?: string | null;
  farmer_name: string;
  farmer_phone?: string | null;
  farm_size_ha?: number | null;
  assigned_expert_id: string | null;
  expert_notes?: string | null;
  revisit_date?: string | null;
  endorsed_resources?: EndorsedResourceRecord | string[] | null;
  ai_classification?: string | null;
  ai_confidence?: number | null;
  ai_rationale?: string | null;
}
export interface OutbreakMapCluster {
  id: string;
  barangay: string;
  crop: string;
  issue: string;
  severity: "Critical" | "High" | "Moderate";
  reportCount: number;
  coords: string;
  latitude: number;
  longitude: number;
  status: string;
}

export interface OfficeDashboardStats {
  totalReports: number;
  pendingReview: number;
  verifiedApproved: number;
  weeklyNew: number;
}

export interface ActiveFieldExpert {
  id: string;
  full_name: string;
  specialization: string | null;
  barangay: string | null;
  is_active: boolean;
}