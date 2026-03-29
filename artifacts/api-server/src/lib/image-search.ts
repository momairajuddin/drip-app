import { logger } from "./logger";

export async function fetchCelebrityImageUrl(celebrityName: string): Promise<string | null> {
  try {
    const formattedName = celebrityName.trim().replace(/\s+/g, "_");
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(formattedName)}`;

    const response = await fetch(url, {
      headers: { "User-Agent": "DRIP-App/1.0 (fashion-rating-app)" },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) return null;

    const data = await response.json() as {
      thumbnail?: { source?: string };
      originalimage?: { source?: string };
    };

    const imageUrl = data.originalimage?.source || data.thumbnail?.source;
    if (!imageUrl) return null;

    return imageUrl;
  } catch (err) {
    logger.warn({ err, celebrityName }, "Failed to fetch celebrity image from Wikipedia");
    return null;
  }
}
