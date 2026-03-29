import { db, curatedOutfitsTable } from "@workspace/db";
import { sql } from "drizzle-orm";

const CURATED_OUTFITS = [
  { imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400", styleArchetype: "Old Money Casual", gender: "male", season: "fall/winter", tags: ["blazer", "tailored", "preppy"] },
  { imageUrl: "https://images.unsplash.com/photo-1617137968427-85924c800a22?w=400", styleArchetype: "Old Money Casual", gender: "male", season: "spring/summer", tags: ["polo", "chinos", "loafers"] },
  { imageUrl: "https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?w=400", styleArchetype: "Old Money Casual", gender: "male", season: "fall/winter", tags: ["sweater", "oxford", "classic"] },
  { imageUrl: "https://images.unsplash.com/photo-1516826957135-700dedea698c?w=400", styleArchetype: "Old Money Casual", gender: "male", season: "spring/summer", tags: ["linen", "neutral", "refined"] },
  { imageUrl: "https://images.unsplash.com/photo-1611601322175-ef8e15a28e63?w=400", styleArchetype: "Old Money Casual", gender: "female", season: "fall/winter", tags: ["cashmere", "tailored", "elegant"] },
  { imageUrl: "https://images.unsplash.com/photo-1509631179647-0177331693ae?w=400", styleArchetype: "Old Money Casual", gender: "female", season: "spring/summer", tags: ["dress", "refined", "classic"] },

  { imageUrl: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=400", styleArchetype: "Urban Streetwear", gender: "male", season: "fall/winter", tags: ["hoodie", "sneakers", "layered"] },
  { imageUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400", styleArchetype: "Urban Streetwear", gender: "male", season: "spring/summer", tags: ["graphic", "oversized", "bold"] },
  { imageUrl: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400", styleArchetype: "Urban Streetwear", gender: "female", season: "spring/summer", tags: ["streetwear", "sneakers", "casual"] },
  { imageUrl: "https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=400", styleArchetype: "Urban Streetwear", gender: "female", season: "fall/winter", tags: ["oversized", "layers", "urban"] },
  { imageUrl: "https://images.unsplash.com/photo-1523398002811-999ca8dec234?w=400", styleArchetype: "Urban Streetwear", gender: "male", season: "spring/summer", tags: ["tee", "denim", "street"] },
  { imageUrl: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400", styleArchetype: "Urban Streetwear", gender: "male", season: "fall/winter", tags: ["jacket", "dark", "edgy"] },

  { imageUrl: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=400", styleArchetype: "Minimalist Chic", gender: "female", season: "fall/winter", tags: ["monochrome", "clean", "structured"] },
  { imageUrl: "https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=400", styleArchetype: "Minimalist Chic", gender: "female", season: "spring/summer", tags: ["minimal", "neutral", "elegant"] },
  { imageUrl: "https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=400", styleArchetype: "Minimalist Chic", gender: "female", season: "fall/winter", tags: ["black", "sleek", "refined"] },
  { imageUrl: "https://images.unsplash.com/photo-1434389677669-e08b4cda3a78?w=400", styleArchetype: "Minimalist Chic", gender: "male", season: "spring/summer", tags: ["minimal", "clean", "modern"] },
  { imageUrl: "https://images.unsplash.com/photo-1581044777550-4cfa60707998?w=400", styleArchetype: "Minimalist Chic", gender: "male", season: "fall/winter", tags: ["monochrome", "tailored", "simple"] },

  { imageUrl: "https://images.unsplash.com/photo-1518459031867-a89b944bffe4?w=400", styleArchetype: "Athleisure", gender: "female", season: "spring/summer", tags: ["activewear", "matching", "sporty"] },
  { imageUrl: "https://images.unsplash.com/photo-1483721310020-03333e577078?w=400", styleArchetype: "Athleisure", gender: "male", season: "spring/summer", tags: ["joggers", "sneakers", "sporty"] },
  { imageUrl: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400", styleArchetype: "Athleisure", gender: "female", season: "fall/winter", tags: ["leggings", "hoodie", "workout"] },
  { imageUrl: "https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=400", styleArchetype: "Athleisure", gender: "male", season: "fall/winter", tags: ["tracksuit", "sneakers", "cozy"] },

  { imageUrl: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=400", styleArchetype: "Business Casual", gender: "male", season: "fall/winter", tags: ["suit", "professional", "sharp"] },
  { imageUrl: "https://images.unsplash.com/photo-1560243563-062bfc001d68?w=400", styleArchetype: "Business Casual", gender: "female", season: "spring/summer", tags: ["blouse", "tailored", "office"] },
  { imageUrl: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=400", styleArchetype: "Business Casual", gender: "male", season: "spring/summer", tags: ["chinos", "button-down", "smart"] },
  { imageUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400", styleArchetype: "Business Casual", gender: "female", season: "fall/winter", tags: ["blazer", "professional", "polished"] },

  { imageUrl: "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=400", styleArchetype: "Street Denim", gender: "female", season: "spring/summer", tags: ["denim", "casual", "bold"] },
  { imageUrl: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=400", styleArchetype: "Street Denim", gender: "male", season: "fall/winter", tags: ["denim", "jacket", "classic"] },
  { imageUrl: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=400", styleArchetype: "Street Denim", gender: "male", season: "spring/summer", tags: ["jeans", "tee", "relaxed"] },
  { imageUrl: "https://images.unsplash.com/photo-1475180098004-ca77a66827be?w=400", styleArchetype: "Street Denim", gender: "female", season: "fall/winter", tags: ["denim", "layered", "edgy"] },

  { imageUrl: "https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400", styleArchetype: "Formal", gender: "male", season: "fall/winter", tags: ["tuxedo", "black-tie", "elegant"] },
  { imageUrl: "https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=400", styleArchetype: "Formal", gender: "female", season: "fall/winter", tags: ["gown", "evening", "glamorous"] },
  { imageUrl: "https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?w=400", styleArchetype: "Formal", gender: "male", season: "spring/summer", tags: ["suit", "light", "polished"] },
  { imageUrl: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=400", styleArchetype: "Formal", gender: "female", season: "spring/summer", tags: ["cocktail", "chic", "refined"] },
];

async function seed() {
  const existing = await db.select({ count: sql<number>`count(*)` }).from(curatedOutfitsTable);
  const count = Number(existing[0]?.count ?? 0);

  if (count > 0) {
    console.log(`Curated outfits table already has ${count} entries, skipping seed.`);
    process.exit(0);
  }

  await db.insert(curatedOutfitsTable).values(CURATED_OUTFITS);
  console.log(`Seeded ${CURATED_OUTFITS.length} curated outfits.`);
  process.exit(0);
}

seed().catch(err => {
  console.error("Seed failed:", err);
  process.exit(1);
});
