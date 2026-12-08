export interface ResourceGroup {
  id: string;
  label: string;
  items: readonly string[];
}

export const RESOURCE_GROUPS: readonly ResourceGroup[] = [
  {
    id: "planting-materials",
    label: "Planting Materials & Seeds (Nursery / DA-HVCDP / RCEF)",
    items: [
      "Certified Resistant Vegetable Seeds / Grafted Seedlings",
      "Certified Inbred & Hybrid Palay Seeds (Buffer Stock)",
      "OPV & Hybrid Corn Seeds Allocation",
      "Disease-Free Tissue-Cultured Banana Plantlets",
      "Kapeng Barako & Fruit Tree Seedlings",
    ],
  },
  {
    id: "pest-disease",
    label: "Pest & Disease Control (DA-RCPC IV-A)",
    items: [
      "Biocontrol Agents / Trichogramma & Earwig Pack",
      "Metarhizium / Botanical Biopesticide Kit",
      "Pheromone Traps & Waxed Fruit Bags (Orchard / Mango)",
      "Copper Fungicide & Bactericide Starter Pack",
      "Community Rodent Control Baiting Allocation",
    ],
  },
  {
    id: "soil-fertilizer",
    label: "Soil Health & Fertilizer Support (BSWM)",
    items: [
      "Urea / Complete (14-14-14) Fertilizer Voucher",
      "Organic Fertilizer / Vermicompost Allocation",
      "Foliar Fertilizer & Micronutrient Recovery Kit",
      "Soil Laboratory Analysis & Agricultural Lime Allocation",
    ],
  },
  {
    id: "irrigation-equipment",
    label: "Irrigation & Farm Equipment (NIA / Engineering)",
    items: [
      "Shallow Tube Well (STW) / Water Pump & Hose Lending",
      "Irrigation Pump Fuel Subsidy Endorsement",
      "NIA / Communal Canal Clearing & Turnout Repair Endorsement",
      "Plastic Mulch & Seedling Tray Support Pack",
    ],
  },
  {
    id: "insurance-endorsements",
    label: "Insurance, Credit & Official Endorsements (PCIC / ACPC)",
    items: [
      "PCIC Crop Insurance & Calamity Damage Endorsement",
      "ACPC SURE Aid Recovery Loan Endorsement",
      "RSBSA Registry Verification & LGU Assistance Certification",
      "Technical Advisory & Surveillance Record Only",
    ],
  },
] as const;

export const DEFAULT_RESOURCE =
  RESOURCE_GROUPS[0].items[0];

export const FULFILLMENT_METHODS = [
  "Barangay Hall Drop-off",
  "Warehouse Pickup",
  "Field Delivery",
] as const;

export type FulfillmentMethod = (typeof FULFILLMENT_METHODS)[number];