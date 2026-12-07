// source: PhilAtlas / PSA 2020 census list
const OTHERS = [
  "Alangilan", "Balagtas", "Balete", "Banaba Center", "Banaba Ibaba", "Banaba Kanluran",
  "Banaba Silangan", "Bilogo", "Bolbok", "Bukal", "Calicanto", "Catandala", "Concepcion",
  "Conde Itaas", "Conde Labak", "Cuta", "Dalig", "Dela Paz", "Dela Paz Pulot Aplaya",
  "Dela Paz Pulot Itaas", "Domoclay", "Dumantay", "Gulod Itaas", "Gulod Labak",
  "Haligue Kanluran", "Haligue Silangan", "Ilihan", "Kumba", "Kumintang Ibaba",
  "Kumintang Ilaya", "Libjo", "Liponpon, Isla Verde", "Maapas", "Mabacong",
  "Mahabang Dahilig", "Mahabang Parang", "Mahacot Kanluran", "Mahacot Silangan",
  "Malalim", "Malibayo", "Malitam", "Maruclap", "Pagkilatan", "Paharang Kanluran",
  "Paharang Silangan", "Pallocan Kanluran", "Pallocan Silangan", "Pinamucan",
  "Pinamucan Ibaba", "Pinamucan Silangan", "Sampaga", "San Agapito, Isla Verde",
  "San Agustin Kanluran, Isla Verde", "San Agustin Silangan, Isla Verde",
  "San Andres, Isla Verde", "San Antonio, Isla Verde", "San Isidro", "San Jose Sico",
  "San Miguel", "San Pedro", "Santa Clara", "Santa Rita Aplaya", "Santa Rita Karsada",
  "Santo Domingo", "Santo Niño", "Simlong", "Sirang Lupa", "Sorosoro Ibaba",
  "Sorosoro Ilaya", "Sorosoro Karsada", "Tabangao Ambulong", "Tabangao Aplaya",
  "Tabangao Dao", "Talahib Pandayan", "Talahib Payapa", "Talumpok Kanluran",
  "Talumpok Silangan", "Tinga Itaas", "Tinga Labak", "Tulo", "Wawa",
];

const POBLACION = Array.from({ length: 24 }, (_, i) => `Barangay ${i + 1}`);

export const BARANGAYS = [
  ...OTHERS.map((name) => ({ value: name, label: name })),
  ...POBLACION.map((name) => ({ value: name, label: `${name} (Pob.)` })),
];

export const BATANGAS_CITY_CENTER: [number, number] = [13.7565, 121.0583];

export const BARANGAY_CENTROIDS: Record<string, [number, number]> = {
  Alangilan: [13.7775, 121.0612],
  Balagtas: [13.7865, 121.0545],
  Balete: [13.8062, 121.0675],
  "Banaba Center": [13.7985, 121.0512],
  "Banaba Ibaba": [13.7955, 121.0565],
  "Banaba Kanluran": [13.7968, 121.0432],
  "Banaba Silangan": [13.8022, 121.0585],
  Bilogo: [13.7582, 121.1045],
  Bolbok: [13.7632, 121.0515],
  Bukal: [13.7495, 121.0945],
  Calicanto: [13.7685, 121.0528],
  Catandala: [13.7695, 121.1195],
  Concepcion: [13.8125, 121.0735],
  "Conde Itaas": [13.7842, 121.1421],
  "Conde Labak": [13.7768, 121.1325],
  Cuta: [13.7412, 121.0525],
  Dalig: [13.7555, 121.0852],
  "Dela Paz": [13.6625, 121.1145],
  "Dela Paz Pulot Aplaya": [13.6585, 121.1285],
  "Dela Paz Pulot Itaas": [13.6712, 121.1245],
  Domoclay: [13.7468, 121.0885],
  Dumantay: [13.7625, 121.0762],
  "Gulod Itaas": [13.7545, 121.0745],
  "Gulod Labak": [13.7512, 121.0695],
  "Haligue Kanluran": [13.7195, 121.1195],
  "Haligue Silangan": [13.7225, 121.1285],
  Ilihan: [13.6345, 121.0845],
  Kumba: [13.7295, 121.1325],
  "Kumintang Ibaba": [13.7615, 121.0635],
  "Kumintang Ilaya": [13.7685, 121.0638],
  Libjo: [13.7412, 121.0688],
  "Liponpon, Isla Verde": [13.5512, 121.0815],
  Maapas: [13.7395, 121.1145],
  Mabacong: [13.6645, 121.0545],
  "Mahabang Dahilig": [13.7745, 121.0915],
  "Mahabang Parang": [13.8045, 121.0765],
  "Mahacot Kanluran": [13.7834, 121.1065],
  "Mahacot Silangan": [13.7848, 121.1162],
  Malalim: [13.7345, 121.0985],
  Malibayo: [13.7145, 121.1125],
  Malitam: [13.7482, 121.0485],
  Maruclap: [13.7425, 121.1325],
  Pagkilatan: [13.6425, 121.0625],
  "Paharang Kanluran": [13.7695, 121.0985],
  "Paharang Silangan": [13.7712, 121.1085],
  "Pallocan Kanluran": [13.7558, 121.0662],
  "Pallocan Silangan": [13.7565, 121.0725],
  Pinamucan: [13.7025, 121.0635],
  "Pinamucan Ibaba": [13.6982, 121.0588],
  "Pinamucan Silangan": [13.7048, 121.0712],
  Sampaga: [13.7485, 121.0815],
  "San Agapito, Isla Verde": [13.5585, 121.0645],
  "San Agustin Kanluran, Isla Verde": [13.5625, 121.0485],
  "San Agustin Silangan, Isla Verde": [13.5645, 121.0725],
  "San Andres, Isla Verde": [13.5465, 121.0585],
  "San Antonio, Isla Verde": [13.5412, 121.0745],
  "San Isidro": [13.7265, 121.0685],
  "San Jose Sico": [13.7335, 121.1095],
  "San Miguel": [13.7465, 121.1245],
  "San Pedro": [13.7512, 121.1165],
  "Santa Clara": [13.7525, 121.0445],
  "Santa Rita Aplaya": [13.7685, 121.0365],
  "Santa Rita Karsada": [13.7765, 121.0445],
  "Santo Domingo": [13.7585, 121.1285],
  "Santo Niño": [13.7445, 121.1185],
  Simlong: [13.6815, 121.0585],
  "Sirang Lupa": [13.7225, 121.0955],
  "Sorosoro Ibaba": [13.7889, 121.0805],
  "Sorosoro Ilaya": [13.7972, 121.0842],
  "Sorosoro Karsada": [13.7824, 121.0768],
  "Tabangao Ambulong": [13.6885, 121.0725],
  "Tabangao Aplaya": [13.6945, 121.0665],
  "Tabangao Dao": [13.6965, 121.0785],
  "Talahib Pandayan": [13.712, 121.141],
  "Talahib Payapa": [13.6945, 121.1385],
  "Talumpok Kanluran": [13.7185, 121.1045],
  "Talumpok Silangan": [13.7145, 121.1245],
  "Tinga Itaas": [13.7885, 121.0695],
  "Tinga Labak": [13.7812, 121.0681],
  Tulo: [13.7912, 121.0945],
  Wawa: [13.7445, 121.0462],
};

export function resolveBarangayCoords(barangay?: string | null): [number, number] {
  if (!barangay) return BATANGAS_CITY_CENTER;
  const normalized = barangay
    .trim()
    .toLowerCase()
    .replace(/^brgy\.?\s+/i, "")
    .trim();

  if (!normalized) return BATANGAS_CITY_CENTER;

  // handle Poblacion Barangays 1–24 in downtown Batangas City
  if (/^barangay\s+\d+(\s*\(pob\.?\))?$/i.test(normalized)) {
    return [13.7565, 121.0583];
  }

  for (const [name, coords] of Object.entries(BARANGAY_CENTROIDS)) {
    if (name.toLowerCase() === normalized) {
      return coords;
    }
  }

  for (const [name, coords] of Object.entries(BARANGAY_CENTROIDS)) {
    const target = name.toLowerCase();
    if (normalized.includes(target) || target.includes(normalized)) {
      return coords;
    }
  }

  return BATANGAS_CITY_CENTER;
}