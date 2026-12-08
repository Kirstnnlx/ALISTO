export type ReportCategory =
  | "Crop Pest / Disease"
  | "Weather Damage"
  | "Water / Irrigation Issue"
  | "Other Agricultural Issue";

export interface SpecializationOption {
  value: string;
  label: string;
  domain: string;
  /** Report categories this specialization matches in rule-based assignment */
  categories: ReportCategory[];
}

export const EXPERT_SPECIALIZATIONS: SpecializationOption[] = [
  {
    value: "Crop Protection & Entomology",
    label: "Crop Protection & Entomology",
    domain: "Insect pests & infestations (e.g., Fall Armyworm, Brown Planthopper, fruit flies)",
    categories: ["Crop Pest / Disease"],
  },
  {
    value: "Plant Pathology & Disease Management",
    label: "Plant Pathology & Disease Management",
    domain: "Crop diseases (bacterial wilt, fungal infections, viral blight)",
    categories: ["Crop Pest / Disease"],
  },
  {
    value: "Weed Science & Integrated Pest Management",
    label: "Weed Science & Integrated Pest Management",
    domain: "Weed control and safe, sustainable field pest management",
    categories: ["Crop Pest / Disease"],
  },
  {
    value: "Rice & Corn Agronomy",
    label: "Rice & Corn Agronomy",
    domain: "Staple grain production, seed varieties, and field yield recovery",
    categories: ["Crop Pest / Disease", "Weather Damage", "Other Agricultural Issue"],
  },
  {
    value: "Horticulture & High-Value Crops",
    label: "Horticulture & High-Value Crops",
    domain: "Vegetables, fruit trees, coffee, and lowland/upland crop resilience",
    categories: ["Crop Pest / Disease", "Weather Damage", "Other Agricultural Issue"],
  },
  {
    value: "Soil Science & Nutrient Management",
    label: "Soil Science & Nutrient Management",
    domain: "Soil health, pH testing, agricultural lime, and fertilizer protocols",
    categories: ["Other Agricultural Issue", "Crop Pest / Disease"],
  },
  {
    value: "Agricultural & Biosystems Engineering (Irrigation)",
    label: "Agricultural & Biosystems Engineering (Irrigation)",
    domain: "Irrigation systems, canals, drainage, solar pumps, and farm machinery",
    categories: ["Water / Irrigation Issue", "Weather Damage"],
  },
  {
    value: "Agro-Meteorology & Calamity Assessment",
    label: "Agro-Meteorology & Calamity Assessment",
    domain: "Typhoon, drought, flooding, heat stress damage, and crop insurance",
    categories: ["Weather Damage", "Water / Irrigation Issue"],
  },
  {
    value: "Post-Harvest & Seed Technology",
    label: "Post-Harvest & Seed Technology",
    domain: "Crop storage, drying, and certified seed quality assurance",
    categories: ["Other Agricultural Issue", "Weather Damage"],
  },
  {
    value: "Animal Science & Livestock Production",
    label: "Animal Science & Livestock Production",
    domain: "Swine, cattle, goat, and poultry husbandry & farm management",
    categories: ["Other Agricultural Issue"],
  },
  {
    value: "Veterinary Medicine & Animal Health (OCVAS)",
    label: "Veterinary Medicine & Animal Health (OCVAS)",
    domain: "Animal disease surveillance, biosecurity (ASF, avian flu), and vaccination",
    categories: ["Other Agricultural Issue"],
  },
  {
    value: "Fisheries & Aquaculture",
    label: "Fisheries & Aquaculture",
    domain: "Inland fishponds, coastal fisheries, tilapia, and milkfish farming",
    categories: ["Water / Irrigation Issue", "Other Agricultural Issue"],
  },
  {
    value: "Agroforestry & Upland Farming Systems",
    label: "Agroforestry & Upland Farming Systems",
    domain: "Upland crop systems, slope protection, and watershed management",
    categories: ["Weather Damage", "Other Agricultural Issue"],
  },
];