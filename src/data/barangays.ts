// Source: PhilAtlas / PSA 2020 census list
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