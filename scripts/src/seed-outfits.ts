import { db, curatedOutfitsTable } from "@workspace/db";
import { sql } from "drizzle-orm";
import seedData from "./seed-outfits.json" with { type: "json" };

async function seed() {
  await db.execute(sql`DELETE FROM curated_outfits`);

  const rows = seedData.map((item: { imageUrl: string; styleArchetype: string; tags: string[]; gender?: string }) => ({
    imageUrl: item.imageUrl,
    styleArchetype: item.styleArchetype,
    gender: item.gender || "unisex",
    season: "all",
    tags: item.tags,
  }));

  await db.insert(curatedOutfitsTable).values(rows);
  console.log(`Seeded ${rows.length} curated outfits`);
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
