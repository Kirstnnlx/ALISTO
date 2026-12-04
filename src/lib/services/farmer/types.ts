export type ReportCategory = "pest" | "weather" | "water" | "other";

export type AssistanceType =
  | "help"
  | "inspection"
  | "information"
  | "unsure";

export type SubmitReportInput = {
  clientRequestId?: string;
  crops: string[];
  problem_type: ReportCategory;
  assistance_type: AssistanceType;
  description: string;
  barangay: string;
  photos?: File[];
};

export type SubmitReportResult = {
  id: string;
  reference_no: string;
  duplicate: boolean;
};

export type FarmerEndorsedResource = {
  approvedResource: string;
  fulfillmentMethod: string;
  releaseDate: string;
  endorsedAt: string | null;
};

export type FarmerAssignedExpert = {
  id: string;
  name: string;
  specialization?: string;
  affiliation: string;
};

export type FarmerExpertAssessment = {
  assignedAt: string | null;
  findings: string | null;
  findingsAt: string | null;
  recommendedAction: string | null;
  revisitDate: string | null;
  revisitStatus: string | null;
  revisitNote: string | null;
  revisitCompletedAt: string | null;
  endorsedAt: string | null;
  assessedAt: string | null;
};

export type FarmerReportItem = {
  id: string;
  referenceNo: string;
  title: string;
  crops: string[];
  date: string;
  updatedAt: string | null;
  rawStatus: string;
  stage: 0 | 1 | 2 | 3 | 4 | 5;
  description: string;
  assistance: string;
  location: string;
  photoUrls: string[];
  expert: FarmerAssignedExpert | null;
  expertAssessment: FarmerExpertAssessment | null;
  rejectionReason: string | null;
  endorsedResource: FarmerEndorsedResource | null;
};

export interface OcvasBulletinItem {
  id: string;
  referenceCode: string;
  bulletinType: string;
  title: string;
  content: string;
  targetBarangays: string[];
  clusterKey?: string | null;
  status: string;
  expiresAt: string | null;
  issuedByName: string;
  createdAt: string;
  isBarangayMatch: boolean;
  isCityWide: boolean;
  summaryTaglish?: string | null;
  summaryHasOutbreak?: boolean | null;
  summarizedAt?: string | null;
}