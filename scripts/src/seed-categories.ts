import { db } from "@workspace/db";
import { categoriesTable, subcategoriesTable } from "@workspace/db";
import { randomUUID } from "crypto";

const CATEGORIES = [
  {
    name: "Női ruha",
    slug: "noi-ruha",
    icon: "👗",
    order: 1,
    subcategories: ["Felsők", "Nadrágok", "Szoknyák", "Ruhák", "Kabátok", "Kosztümök", "Fehérnemű"],
  },
  {
    name: "Férfi ruha",
    slug: "ferfi-ruha",
    icon: "👔",
    order: 2,
    subcategories: ["Pólók", "Nadrágok", "Ingek", "Pulóverek", "Kabátok", "Öltönyök", "Fehérnemű"],
  },
  {
    name: "Gyerekruha",
    slug: "gyerekruha",
    icon: "👶",
    order: 3,
    subcategories: ["0-12 hónap", "1-3 év", "4-6 év", "7-12 év", "13-16 év"],
  },
  {
    name: "Baba felszerelés",
    slug: "baba-felszereles",
    icon: "🍼",
    order: 4,
    subcategories: ["Babakocsik", "Kiságyak", "Etetőszékek", "Babahordozók", "Játékok"],
  },
  {
    name: "Cipő",
    slug: "cipo",
    icon: "👟",
    order: 5,
    subcategories: ["Női cipők", "Férfi cipők", "Gyerekcipők", "Sportcipők", "Csizmák"],
  },
  {
    name: "Kézitáska és táska",
    slug: "kezitaska-es-taska",
    icon: "👜",
    order: 6,
    subcategories: ["Kézitáskák", "Hátizsákok", "Válltáskák", "Bőröndök", "Edzőtáskák"],
  },
  {
    name: "Kiegészítők",
    slug: "kiegeszitok",
    icon: "💍",
    order: 7,
    subcategories: ["Ékszerek", "Övek", "Sapkák és sálak", "Napszemüvegek", "Órák"],
  },
  {
    name: "Lakberendezés",
    slug: "lakberendezes",
    icon: "🏠",
    order: 8,
    subcategories: ["Bútorok", "Ágynemű", "Függönyök", "Világítás", "Dekoráció"],
  },
  {
    name: "Háztartási gépek",
    slug: "haztartasi-gepek",
    icon: "🔧",
    order: 9,
    subcategories: ["Konyhai gépek", "Mosógépek", "Hűtők", "Porszívók", "Légkondicionálók"],
  },
  {
    name: "Sport és szabadidő",
    slug: "sport-es-szabadido",
    icon: "⚽",
    order: 10,
    subcategories: ["Kerékpárok", "Sportruházat", "Fitnesz", "Labdajátékok", "Téli sportok"],
  },
  {
    name: "Hobbi, játék és könyv",
    slug: "hobbi-jatek-es-konyv",
    icon: "🎮",
    order: 11,
    subcategories: ["Könyvek", "Társasjátékok", "Videójátékok", "Modellek", "Zenei hangszerek"],
  },
  {
    name: "Elektronika",
    slug: "elektronika",
    icon: "📱",
    order: 12,
    subcategories: ["Telefonok", "Laptopok", "Tabletek", "TV és audio", "Fényképezők"],
  },
  {
    name: "Szépségápolás",
    slug: "szepsegapolas",
    icon: "💄",
    order: 13,
    subcategories: ["Sminktermékek", "Bőrápoló", "Hajápoló", "Illatszerek", "Körömápolás"],
  },
  {
    name: "Egyéb",
    slug: "egyeb",
    icon: "📦",
    order: 14,
    subcategories: ["Autó-motor", "Állatok", "Növények", "Irodaszerek", "Egyéb termékek"],
  },
];

async function seed() {
  console.log("Seeding categories...");

  for (const cat of CATEGORIES) {
    const existing = await db.query.categoriesTable.findFirst({
      where: (c, { eq }) => eq(c.slug, cat.slug),
    });

    const catId = existing?.id ?? randomUUID();

    if (!existing) {
      await db.insert(categoriesTable).values({
        id: catId,
        name: cat.name,
        slug: cat.slug,
        icon: cat.icon,
        order: cat.order,
      });
      console.log(`  Created category: ${cat.name}`);
    } else {
      console.log(`  Skipped (exists): ${cat.name}`);
    }

    for (const subName of cat.subcategories) {
      const subSlug = subName
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "");

      const existingSub = await db.query.subcategoriesTable.findFirst({
        where: (s, { and, eq }) =>
          and(eq(s.categoryId, catId), eq(s.name, subName)),
      });

      if (!existingSub) {
        await db.insert(subcategoriesTable).values({
          id: randomUUID(),
          name: subName,
          slug: subSlug,
          categoryId: catId,
        });
      }
    }
  }

  console.log("Done seeding categories!");
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
