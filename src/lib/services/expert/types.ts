import type { EndorsedResourceRecord } from "../office/types";
import type { ReportTimelineStatus } from "../office";

export type ExpertQueueFilter = "ACTIVE" | "ALL";
export type ExpertCaseTab = "verification" | "farmer";

export type FollowUpStatus =
  | "Not Required"
  | "Scheduled (+10 Days)"
  | "Follow-Up Completed";

export interface ExpertAssignedCase {
  id: string;
  reference_code: string;
  crop_type: string;
  category: string;
  requested_action: string;
  description: string;
  barangay: string;
  latitude: number | null;
  longitude: number | null;
  status: ReportTimelineStatus | string;
  ai_severity: string;
  severity_confirmed: boolean;
  ai_classification: string | null;
  ai_confidence: number | null;
  ai_rationale: string | null;
  photo_url: string | null;
  photo_filename: string | null;
  created_at: string;
  updated_at?: string | null;
  assessment_updated_at?: string | null;
  farmer_name: string;
  farmer_phone: string | null;
  farm_size_ha: number | null;
  assigned_expert_id: string;
  expert_notes: string;
  revisit_date: string | null;
  endorsed_resources: EndorsedResourceRecord | string[] | null;
}

export interface SaveExpertVerificationPayload {
  status: ReportTimelineStatus;
  expertNotes: string;
  revisitDate: string | null;
  endorseForResources: boolean;
  expectedUpdatedAt?: string | null;
}

export interface ParsedExpertNotes {
  findings: string;
  recommendedAction: string;
  followUpNotes: string;
  followUpStatus: FollowUpStatus;
  rejectionReason?: string;
  assignedAt?: string;
  unassignedNote?: string;
  findingsLoggedAt?: string;
  revisitCompletedAt?: string;
  endorsedAt?: string;
}

export interface ExpertChecklistStep {
  step: number;
  title: string;
  description: string;
  completed: boolean;
}
