export const HU_COUNTIES = [
  "Budapest",
  "Bács-Kiskun",
  "Baranya",
  "Békés",
  "Borsod-Abaúj-Zemplén",
  "Csongrád-Csanád",
  "Fejér",
  "Győr-Moson-Sopron",
  "Hajdú-Bihar",
  "Heves",
  "Jász-Nagykun-Szolnok",
  "Komárom-Esztergom",
  "Nógrád",
  "Pest",
  "Somogy",
  "Szabolcs-Szatmár-Bereg",
  "Tolna",
  "Vas",
  "Veszprém",
  "Zala",
];

export const BEAUTY_SERVICE_TYPES = [
  { value: "korom", label: "Körömépítés / manikűr", icon: "💅" },
  { value: "pedikur", label: "Pedikűr", icon: "🦶" },
  { value: "szempilla", label: "Szempillahosszabbítás", icon: "👁️" },
  { value: "szemoldok", label: "Szemöldökformázás", icon: "✨" },
  { value: "fodraszat", label: "Fodrászat", icon: "💇" },
  { value: "smink", label: "Sminkelés", icon: "💄" },
  { value: "masszazs", label: "Masszázs", icon: "💆" },
  { value: "kozmetika", label: "Kozmetika, arckezelés", icon: "🧴" },
  { value: "tetovalas", label: "Tetoválás / Micro", icon: "🖋️" },
  { value: "egyeb", label: "Egyéb szépségápolás", icon: "🌸" },
];

export const BEAUTY_SERVICE_TYPE_LABELS: Record<string, string> = Object.fromEntries(
  BEAUTY_SERVICE_TYPES.map((s) => [s.value, s.label]),
);

export const BOOKING_STATUS_LABELS: Record<string, string> = {
  PENDING: "Függőben",
  CONFIRMED: "Visszaigazolva",
  REJECTED: "Elutasítva",
  CANCELLED: "Lemondva",
  COMPLETED: "Teljesítve",
  NO_SHOW: "Nem jelent meg",
};

export const BOOKING_STATUS_COLORS: Record<string, string> = {
  PENDING: "#F59E0B",
  CONFIRMED: "#10B981",
  REJECTED: "#EF4444",
  CANCELLED: "#94A3B8",
  COMPLETED: "#3B82F6",
  NO_SHOW: "#EF4444",
};

export const DAY_LABELS = ["Vasárnap", "Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek", "Szombat"];
