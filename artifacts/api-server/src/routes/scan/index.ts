import { Router, type IRouter } from "express";
import multer from "multer";
import sharp from "sharp";
import crypto from "crypto";
import path from "path";
import fs from "fs";
import { eq, and, desc, sql } from "drizzle-orm";
import { db, usersTable, scansTable } from "@workspace/db";
import { openai } from "@workspace/integrations-openai-ai-server";
import { authMiddleware, type AuthRequest } from "../../middlewares/auth";
import { FASHION_ANALYSIS_PROMPT } from "../../lib/ai-prompt";
import { getRandomFallback } from "../../lib/fallback-results";
import { fetchCelebrityImageUrl } from "../../lib/image-search";
import { logger } from "../../lib/logger";

const router: IRouter = Router();

const UPLOADS_DIR = path.resolve(process.cwd(), "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.post("/scan", authMiddleware, upload.single("image"), async (req: AuthRequest, res): Promise<void> => {
  if (!req.file) {
    res.status(400).json({ error: "Image file is required" });
    return;
  }

  const userId = req.userId!;
  const filename = `scan_${userId}_${Date.now()}.jpg`;
  const filepath = path.join(UPLOADS_DIR, filename);

  try {
    await sharp(req.file.buffer)
      .rotate()
      .resize(1200, 1200, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toFile(filepath);
  } catch (err) {
    logger.error({ err }, "Failed to process image");
    res.status(500).json({ error: "Failed to process image" });
    return;
  }

  const imageBuffer = await sharp(filepath).toBuffer();
  const imageHash = crypto.createHash("sha256").update(imageBuffer).digest("hex");

  const [existingDupe] = await db.select({ id: scansTable.id })
    .from(scansTable)
    .where(and(eq(scansTable.userId, userId), eq(scansTable.imageHash, imageHash)))
    .limit(1);

  if (existingDupe) {
    fs.unlinkSync(filepath);
    res.status(409).json({
      duplicate: true,
      existingScanId: existingDupe.id,
      message: "You've already scanned this outfit",
    });
    return;
  }

  const base64Image = imageBuffer.toString("base64");

  let analysis;
  try {
    const response = await Promise.race([
      openai.chat.completions.create({
        model: "gpt-5.2",
        max_completion_tokens: 4096,
        stream: false,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: FASHION_ANALYSIS_PROMPT },
          {
            role: "user",
            content: [
              { type: "image_url", image_url: { url: `data:image/jpeg;base64,${base64Image}` } },
              { type: "text", text: "Analyze this outfit." },
            ],
          },
        ],
      }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 30000)),
    ]);

    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error("Empty response");

    const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    analysis = JSON.parse(cleaned);

    if (analysis.error === "no_outfit_detected") {
      fs.unlinkSync(filepath);
      res.status(400).json({ error: analysis.message || "No outfit detected in the image" });
      return;
    }
  } catch (err) {
    logger.warn({ err }, "OpenAI analysis failed, using fallback");
    analysis = getRandomFallback();
  }

  if (
    !analysis ||
    typeof analysis.overall_score !== "number" ||
    !analysis.scores?.fit?.score ||
    !analysis.scores?.color?.score ||
    !analysis.scores?.style_coherence?.score ||
    !analysis.scores?.trend_alignment?.score ||
    !analysis.scores?.signature_factor?.score
  ) {
    logger.warn({ analysis }, "AI returned malformed response, using fallback");
    analysis = getRandomFallback();
  }

  const imagePath = `/api/uploads/${filename}`;

  let celebrityImageUrl: string | null = null;
  if (analysis.celebrity_match?.name) {
    celebrityImageUrl = await fetchCelebrityImageUrl(analysis.celebrity_match.name);
  }

  try {
    const [scan] = await db.insert(scansTable).values({
      userId,
      imageHash,
      imagePath,
      celebrityImageUrl,
      overallScore: analysis.overall_score,
      fitScore: analysis.scores.fit.score,
      colorScore: analysis.scores.color.score,
      coherenceScore: analysis.scores.style_coherence.score,
      trendScore: analysis.scores.trend_alignment.score,
      signatureScore: analysis.scores.signature_factor.score,
      styleArchetype: analysis.style_archetype,
      archetypeDescription: analysis.archetype_description,
      vibeTags: analysis.vibe_tags,
      bestElement: analysis.best_element,
      weakestElement: analysis.weakest_element,
      occasionMatch: analysis.occasion_match,
      upgrades: analysis.upgrades,
      similarQueries: analysis.similar_queries,
      colorPalette: analysis.color_palette,
      season: analysis.season,
      celebrityMatch: analysis.celebrity_match,
      gender: analysis.gender,
      fullAnalysis: analysis,
    }).returning();

    const userScans = await db.select({
      overallScore: scansTable.overallScore,
    }).from(scansTable).where(eq(scansTable.userId, userId));

    const totalScans = userScans.length;
    const highestScore = Math.max(...userScans.map(s => s.overallScore));
    const avgScore = Math.round((userScans.reduce((sum, s) => sum + s.overallScore, 0) / totalScans) * 10) / 10;

    await db.update(usersTable).set({ totalScans, highestScore, avgScore }).where(eq(usersTable.id, userId));

    res.status(201).json({
      id: scan.id,
      userId: scan.userId,
      imagePath: scan.imagePath,
      overallScore: scan.overallScore,
      scores: {
        fit: { score: scan.fitScore!, detail: analysis.scores.fit.detail },
        color: { score: scan.colorScore!, detail: analysis.scores.color.detail },
        style_coherence: { score: scan.coherenceScore!, detail: analysis.scores.style_coherence.detail },
        trend_alignment: { score: scan.trendScore!, detail: analysis.scores.trend_alignment.detail },
        signature_factor: { score: scan.signatureScore!, detail: analysis.scores.signature_factor.detail },
      },
      styleArchetype: scan.styleArchetype,
      archetypeDescription: scan.archetypeDescription,
      vibeTags: scan.vibeTags,
      bestElement: scan.bestElement,
      weakestElement: scan.weakestElement,
      occasionMatch: scan.occasionMatch,
      upgrades: scan.upgrades,
      similarQueries: scan.similarQueries,
      colorPalette: scan.colorPalette,
      season: scan.season,
      celebrityMatch: scan.celebrityMatch,
      celebrityImageUrl: scan.celebrityImageUrl,
      gender: scan.gender,
      createdAt: scan.createdAt.toISOString(),
    });
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr.code === "23505") {
      const [existing] = await db.select({ id: scansTable.id })
        .from(scansTable)
        .where(and(eq(scansTable.userId, userId), eq(scansTable.imageHash, imageHash)))
        .limit(1);
      if (existing) {
        fs.unlinkSync(filepath);
        res.status(409).json({
          duplicate: true,
          existingScanId: existing.id,
          message: "You've already scanned this outfit",
        });
        return;
      }
    }
    logger.error({ err }, "Failed to save scan result");
    res.status(500).json({ error: "Failed to save analysis results. Please try again." });
  }
});

router.get("/uploads/:filename", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.filename) ? req.params.filename[0] : req.params.filename;
  const filename = path.basename(raw);
  const filepath = path.join(UPLOADS_DIR, filename);

  if (!fs.existsSync(filepath)) {
    res.status(404).json({ error: "File not found" });
    return;
  }

  res.set("Cache-Control", "public, max-age=86400");
  res.sendFile(filepath);
});

router.get("/scans", authMiddleware, async (req: AuthRequest, res): Promise<void> => {
  const userId = req.userId!;
  const sort = req.query.sort === "score" ? "score" : "recent";

  const orderBy = sort === "score"
    ? desc(scansTable.overallScore)
    : desc(scansTable.createdAt);

  const scans = await db.select({
    id: scansTable.id,
    imagePath: scansTable.imagePath,
    overallScore: scansTable.overallScore,
    styleArchetype: scansTable.styleArchetype,
    createdAt: scansTable.createdAt,
  }).from(scansTable).where(eq(scansTable.userId, userId)).orderBy(orderBy);

  res.json(scans.map(s => ({
    ...s,
    createdAt: s.createdAt.toISOString(),
  })));
});

router.get("/scans/:id", authMiddleware, async (req: AuthRequest, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid scan ID" });
    return;
  }

  const [scan] = await db.select().from(scansTable).where(eq(scansTable.id, id)).limit(1);
  if (!scan) {
    res.status(404).json({ error: "Scan not found" });
    return;
  }

  if (scan.userId !== req.userId) {
    res.status(403).json({ error: "Not authorized to view this scan" });
    return;
  }

  const fullAnalysis = scan.fullAnalysis as Record<string, unknown> | null;

  res.json({
    id: scan.id,
    userId: scan.userId,
    imagePath: scan.imagePath,
    overallScore: scan.overallScore,
    scores: {
      fit: { score: scan.fitScore!, detail: (fullAnalysis?.scores as Record<string, { detail: string }>)?.fit?.detail || "" },
      color: { score: scan.colorScore!, detail: (fullAnalysis?.scores as Record<string, { detail: string }>)?.color?.detail || "" },
      style_coherence: { score: scan.coherenceScore!, detail: (fullAnalysis?.scores as Record<string, { detail: string }>)?.style_coherence?.detail || "" },
      trend_alignment: { score: scan.trendScore!, detail: (fullAnalysis?.scores as Record<string, { detail: string }>)?.trend_alignment?.detail || "" },
      signature_factor: { score: scan.signatureScore!, detail: (fullAnalysis?.scores as Record<string, { detail: string }>)?.signature_factor?.detail || "" },
    },
    styleArchetype: scan.styleArchetype,
    archetypeDescription: scan.archetypeDescription,
    vibeTags: scan.vibeTags,
    bestElement: scan.bestElement,
    weakestElement: scan.weakestElement,
    occasionMatch: scan.occasionMatch,
    upgrades: scan.upgrades,
    similarQueries: scan.similarQueries,
    colorPalette: scan.colorPalette,
    season: scan.season,
    celebrityMatch: scan.celebrityMatch,
    celebrityImageUrl: scan.celebrityImageUrl,
    gender: scan.gender,
    createdAt: scan.createdAt.toISOString(),
  });
});

router.delete("/scans/:id", authMiddleware, async (req: AuthRequest, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const scanId = parseInt(raw, 10);
  if (isNaN(scanId)) {
    res.status(400).json({ error: "Invalid scan ID" });
    return;
  }

  const [scan] = await db.select({ id: scansTable.id, userId: scansTable.userId, imagePath: scansTable.imagePath })
    .from(scansTable)
    .where(eq(scansTable.id, scanId))
    .limit(1);

  if (!scan) {
    res.status(404).json({ error: "Scan not found" });
    return;
  }

  if (scan.userId !== req.userId) {
    res.status(403).json({ error: "Not authorized" });
    return;
  }

  await db.delete(scansTable).where(eq(scansTable.id, scanId));

  if (scan.imagePath) {
    const filePath = path.resolve(UPLOADS_DIR, scan.imagePath);
    fs.unlink(filePath, () => {});
  }

  const userScans = await db.select({
    overallScore: scansTable.overallScore,
  }).from(scansTable).where(eq(scansTable.userId, req.userId!));

  const totalScans = userScans.length;
  const highestScore = totalScans > 0 ? Math.max(...userScans.map(s => s.overallScore)) : 0;
  const avgScore = totalScans > 0 ? Math.round((userScans.reduce((sum, s) => sum + s.overallScore, 0) / totalScans) * 10) / 10 : 0;

  await db.update(usersTable).set({ totalScans, highestScore, avgScore }).where(eq(usersTable.id, req.userId!));

  res.json({ success: true });
});

export default router;
