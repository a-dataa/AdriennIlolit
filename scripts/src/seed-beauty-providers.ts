import { db } from "@workspace/db";
import {
  usersTable,
  beautyProvidersTable,
  beautyServiceOfferingsTable,
  beautyTimeSlotsTable,
} from "@workspace/db";
import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";

const PROVIDERS = [
  {
    username: "kata_hajstudio",
    email: "kata.hajstudio@example.com",
    fullName: "Kata Hajstúdió",
    displayName: "Kata Hajstúdió",
    bio: "Hajvágás, festés és balayage 8 éves tapasztalattal.",
    region: "Pest",
    county: "Vác",
    phone: "+36301112233",
    services: [
      { serviceType: "haj", name: "Hajvágás + szárítás", price: 6000, durationMinutes: 45 },
      { serviceType: "haj", name: "Balayage festés", price: 22000, durationMinutes: 150 },
    ],
  },
  {
    username: "peter_barber",
    email: "peter.barber@example.com",
    fullName: "Péter Barber Shop",
    displayName: "Péter Barber Shop",
    bio: "Klasszikus és modern férfi hajvágás, szakállformázás.",
    region: "Csongrád-Csanád",
    county: "Szeged",
    phone: "+36302223344",
    services: [
      { serviceType: "haj", name: "Férfi hajvágás", price: 4500, durationMinutes: 30 },
      { serviceType: "szakall", name: "Szakállformázás", price: 3500, durationMinutes: 20 },
    ],
  },
  {
    username: "eszter_szempilla",
    email: "eszter.szempilla@example.com",
    fullName: "Eszter Beauty",
    displayName: "Eszter Szempilla & Smink",
    bio: "Szempillahosszabbítás, sminktetoválás, alkalmi smink.",
    region: "Baranya",
    county: "Pécs",
    phone: "+36303334455",
    services: [
      { serviceType: "szempilla", name: "Szempillahosszabbítás", price: 12000, durationMinutes: 90 },
      { serviceType: "smink", name: "Alkalmi smink", price: 9000, durationMinutes: 60 },
    ],
  },
];

async function main() {
  for (const p of PROVIDERS) {
    let [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.username, p.username));

    if (!user) {
      const userId = randomUUID();
      [user] = await db
        .insert(usersTable)
        .values({
          id: userId,
          email: p.email,
          username: p.username,
          fullName: p.fullName,
          isVerified: true,
        })
        .returning();
      console.log(`Created user ${p.username}`);
    }

    let [provider] = await db
      .select()
      .from(beautyProvidersTable)
      .where(eq(beautyProvidersTable.userId, user.id));

    if (!provider) {
      const providerId = randomUUID();
      [provider] = await db
        .insert(beautyProvidersTable)
        .values({
          id: providerId,
          userId: user.id,
          displayName: p.displayName,
          bio: p.bio,
          region: p.region,
          county: p.county,
          phone: p.phone,
          isVerified: true,
        })
        .returning();
      console.log(`Created beauty provider ${p.displayName}`);

      for (const s of p.services) {
        await db.insert(beautyServiceOfferingsTable).values({
          id: randomUUID(),
          providerId: provider.id,
          serviceType: s.serviceType,
          name: s.name,
          price: s.price,
          durationMinutes: s.durationMinutes,
        });
      }

      for (let day = 1; day <= 5; day++) {
        await db.insert(beautyTimeSlotsTable).values({
          id: randomUUID(),
          providerId: provider.id,
          dayOfWeek: day,
          startTime: "09:00",
          endTime: "17:00",
        });
      }
      console.log(`Seeded services + time slots for ${p.displayName}`);
    } else {
      console.log(`Provider ${p.displayName} already exists, skipping.`);
    }
  }

  console.log("Done.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
