import { Router, type IRouter } from "express";
import { eq, and, desc, sql } from "drizzle-orm";
import { db, scansTable, curatedOutfitsTable } from "@workspace/db";
import { authMiddleware, type AuthRequest } from "../../middlewares/auth";

const router: IRouter = Router();

router.get("/style-dna", authMiddleware, async (req: AuthRequest, res): Promise<void> => {
  const userId = req.userId!;

  const scans = await db.select().from(scansTable)
    .where(eq(scansTable.userId, userId))
    .orderBy(desc(scansTable.createdAt));

  const totalScans = scans.length;

  if (totalScans < 5) {
    res.status(403).json({
      unlocked: false,
      totalScans,
      scansNeeded: 5 - totalScans,
    });
    return;
  }

  const archetypeCounts: Record<string, number> = {};
  const colorCounts: Record<string, number> = {};
  let fitSum = 0, colorSum = 0, coherenceSum = 0, trendSum = 0, signatureSum = 0;

  for (const scan of scans) {
    if (scan.styleArchetype) {
      archetypeCounts[scan.styleArchetype] = (archetypeCounts[scan.styleArchetype] || 0) + 1;
    }
    if (scan.colorPalette && Array.isArray(scan.colorPalette)) {
      for (const color of scan.colorPalette) {
        colorCounts[color] = (colorCounts[color] || 0) + 1;
      }
    }
    fitSum += scan.fitScore || 0;
    colorSum += scan.colorScore || 0;
    coherenceSum += scan.coherenceScore || 0;
    trendSum += scan.trendScore || 0;
    signatureSum += scan.signatureScore || 0;
  }

  const dominantArchetype = Object.entries(archetypeCounts)
    .sort((a, b) => b[1] - a[1])[0];

  const topColors = Object.entries(colorCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([color]) => color);

  const bestScan = scans.reduce((best, scan) =>
    scan.overallScore > best.overallScore ? scan : best, scans[0]);

  const scoreTrend = scans.slice(0, 20).reverse().map(s => ({
    scanId: s.id,
    score: s.overallScore,
    date: s.createdAt.toISOString(),
  }));

  res.json({
    unlocked: true,
    totalScans,
    dominantArchetype: dominantArchetype ? dominantArchetype[0] : "Unknown",
    dominantArchetypePercent: dominantArchetype
      ? Math.round((dominantArchetype[1] / totalScans) * 100)
      : 0,
    avgScores: {
      fit: Math.round((fitSum / totalScans) * 10) / 10,
      color: Math.round((colorSum / totalScans) * 10) / 10,
      coherence: Math.round((coherenceSum / totalScans) * 10) / 10,
      trend: Math.round((trendSum / totalScans) * 10) / 10,
      signature: Math.round((signatureSum / totalScans) * 10) / 10,
    },
    colorPalette: topColors,
    scoreTrend,
    bestScan: {
      id: bestScan.id,
      imagePath: bestScan.imagePath,
      overallScore: bestScan.overallScore,
      styleArchetype: bestScan.styleArchetype,
      createdAt: bestScan.createdAt.toISOString(),
    },
  });
});

router.get("/similar/:scanId", authMiddleware, async (req: AuthRequest, res): Promise<void> => {
  const raw = Array.isArray(req.params.scanId) ? req.params.scanId[0] : req.params.scanId;
  const scanId = parseInt(raw, 10);
  if (isNaN(scanId)) {
    res.status(400).json({ error: "Invalid scan ID" });
    return;
  }

  const [scan] = await db.select().from(scansTable).where(eq(scansTable.id, scanId)).limit(1);
  if (!scan) {
    res.status(404).json({ error: "Scan not found" });
    return;
  }

  if (scan.userId !== req.userId) {
    res.status(403).json({ error: "Not authorized" });
    return;
  }

  const allOutfits = await db.select().from(curatedOutfitsTable);

  const rawKeywords: string[] = [];
  if (scan.similarQueries && Array.isArray(scan.similarQueries)) {
    for (const q of scan.similarQueries) {
      rawKeywords.push(...q.toLowerCase().split(/\s+/));
    }
  }
  if (scan.styleArchetype) {
    rawKeywords.push(...scan.styleArchetype.toLowerCase().split(/\s+/));
  }
  const queryKeywords = [...new Set(rawKeywords.filter((k) => k.length > 0))];

  const scanGender = (scan.gender || "").toLowerCase();

  const scored = allOutfits.map((outfit) => {
    let score = 0;
    const outfitTags = (outfit.tags || []).map((t: string) => t.toLowerCase());

    for (const kw of queryKeywords) {
      for (const tag of outfitTags) {
        if (tag.includes(kw) || kw.includes(tag)) {
          score += 1;
        }
      }
    }

    if (scan.styleArchetype && outfit.styleArchetype.toLowerCase() === scan.styleArchetype.toLowerCase()) {
      score += 3;
    }

    const outfitGender = (outfit.gender || "unisex").toLowerCase();
    const genderMatch = outfitGender === "unisex" || !scanGender || outfitGender === scanGender;
    if (genderMatch) {
      score += 2;
    } else {
      score -= 10;
    }

    return { outfit, score };
  });

  const matched = scored.filter((s) => s.score > 0);
  matched.sort((a, b) => b.score - a.score);

  let topOutfits = matched.slice(0, 4).map((s) => s.outfit);

  if (topOutfits.length === 0) {
    const genderFilter = scanGender === "male" || scanGender === "female" ? scanGender : null;
    let fallback;
    if (genderFilter) {
      fallback = await db.select().from(curatedOutfitsTable)
        .where(sql`${curatedOutfitsTable.gender} = ${genderFilter} OR ${curatedOutfitsTable.gender} = 'unisex'`)
        .orderBy(sql`RANDOM()`)
        .limit(4);
    } else {
      fallback = await db.select().from(curatedOutfitsTable)
        .orderBy(sql`RANDOM()`)
        .limit(4);
    }
    res.json(fallback);
    return;
  }

  res.json(topOutfits);
});

export default router;
