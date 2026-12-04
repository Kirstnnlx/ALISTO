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