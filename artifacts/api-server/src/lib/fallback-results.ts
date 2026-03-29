interface FallbackResult {
  overall_score: number;
  scores: {
    fit: { score: number; detail: string };
    color: { score: number; detail: string };
    style_coherence: { score: number; detail: string };
    trend_alignment: { score: number; detail: string };
    signature_factor: { score: number; detail: string };
  };
  style_archetype: string;
  archetype_description: string;
  vibe_tags: string[];
  best_element: string;
  weakest_element: string;
  occasion_match: { casual: number; date: number; work: number; formal: number; street: number };
  upgrades: Array<{
    swap: string;
    with: string;
    score_increase: number;
    search_query: string;
    price_range: string;
  }>;
  similar_queries: string[];
  color_palette: string[];
  season: string;
  celebrity_match: { name: string; match_percent: number; why: string };
  gender: string;
}

const FALLBACK_RESULTS: FallbackResult[] = [
  {
    overall_score: 7.8,
    scores: {
      fit: { score: 8, detail: "The relaxed silhouette works well with your frame — the oversized blazer creates a strong shoulder line without looking sloppy" },
      color: { score: 7, detail: "Navy and cream is a timeless pairing, but the brown belt introduces a third tone that slightly disrupts the palette" },
      style_coherence: { score: 8, detail: "Classic old money aesthetic executed with confidence — every piece belongs in the same wardrobe" },
      trend_alignment: { score: 8, detail: "Quiet luxury is still dominating 2026, and this nails the understated elegance trend" },
      signature_factor: { score: 7, detail: "Well-executed but could use one distinctive piece to elevate from good to memorable" },
    },
    style_archetype: "Old Money Casual",
    archetype_description: "Understated wealth meets weekend ease — the kind of outfit that whispers rather than shouts",
    vibe_tags: ["effortless", "refined", "understated"],
    best_element: "The oversized blazer creates a strong shoulder line that anchors the entire look",
    weakest_element: "Brown belt clashes with the cool-toned palette — swap for navy or black",
    occasion_match: { casual: 9, date: 7, work: 8, formal: 5, street: 4 },
    upgrades: [
      { swap: "Brown leather belt", with: "Navy woven belt or black minimal leather", score_increase: 0.5, search_query: "navy woven belt men minimal", price_range: "$40-$80" },
      { swap: "Plain white sneakers", with: "Suede loafers in tan or grey", score_increase: 0.4, search_query: "suede loafers men minimal", price_range: "$80-$150" },
    ],
    similar_queries: ["old money casual outfit editorial", "quiet luxury menswear 2026", "blazer relaxed trousers men"],
    color_palette: ["#1B2A4A", "#F5F0E8", "#8B6914"],
    season: "fall/winter",
    celebrity_match: { name: "Jacob Elordi", match_percent: 78, why: "Shares the tall, relaxed tailoring sensibility" },
    gender: "male",
  },
  {
    overall_score: 7.2,
    scores: {
      fit: { score: 7, detail: "Oversized hoodie paired with slim joggers creates a balanced top-heavy silhouette that reads intentional" },
      color: { score: 8, detail: "Monochromatic earth tones create visual cohesion — the olive and khaki work beautifully together" },
      style_coherence: { score: 7, detail: "Modern streetwear with athleisure undertones — the pieces speak the same language" },
      trend_alignment: { score: 7, detail: "Gorpcore influence is still relevant but evolving — this leans slightly 2025" },
      signature_factor: { score: 6, detail: "Solid execution but lacks a standout piece — needs one item that catches the eye" },
    },
    style_archetype: "Urban Streetwear",
    archetype_description: "City-ready comfort with an edge — functional pieces styled with attitude",
    vibe_tags: ["bold", "urban", "comfortable"],
    best_element: "The earth-tone color palette shows real color awareness and creates a cohesive look",
    weakest_element: "Basic sneakers drag down an otherwise well-curated outfit",
    occasion_match: { casual: 9, date: 4, work: 3, formal: 1, street: 9 },
    upgrades: [
      { swap: "Basic white sneakers", with: "New Balance 2002R or Salomon XT-6 in earth tones", score_increase: 0.7, search_query: "New Balance 2002R earth tone", price_range: "$100-$180" },
      { swap: "No accessories", with: "Minimal silver chain or woven bracelet", score_increase: 0.3, search_query: "minimal silver chain necklace men", price_range: "$30-$60" },
    ],
    similar_queries: ["streetwear earth tones 2026", "gorpcore outfit men", "urban minimal streetwear"],
    color_palette: ["#4A5D23", "#C4B590", "#2C2C2C"],
    season: "spring/summer",
    celebrity_match: { name: "A$AP Rocky", match_percent: 65, why: "Shares the layered streetwear sensibility with tonal dressing" },
    gender: "male",
  },
  {
    overall_score: 8.2,
    scores: {
      fit: { score: 9, detail: "Perfectly tailored midi skirt with a slightly cropped knit — proportions are impeccable" },
      color: { score: 8, detail: "Black and camel is a power combination — the warm tone of the knit lifts the entire look" },
      style_coherence: { score: 8, detail: "Minimalist chic executed with precision — every piece earns its place" },
      trend_alignment: { score: 8, detail: "Quiet luxury minimalism is the defining trend of 2026, and this embodies it" },
      signature_factor: { score: 8, detail: "The gold jewelry adds just enough personality without disrupting the minimalist vision" },
    },
    style_archetype: "Minimalist Chic",
    archetype_description: "Less is more, elevated — clean lines, neutral tones, and impeccable tailoring",
    vibe_tags: ["polished", "minimal", "elegant"],
    best_element: "The midi skirt fit is immaculate — it skims rather than clings, creating an effortless drape",
    weakest_element: "The bag is slightly too casual for the refinement of the rest of the outfit",
    occasion_match: { casual: 6, date: 9, work: 8, formal: 7, street: 3 },
    upgrades: [
      { swap: "Canvas tote bag", with: "Structured leather top-handle bag in black or cognac", score_increase: 0.5, search_query: "structured leather top handle bag women minimal", price_range: "$120-$300" },
      { swap: "Flat sandals", with: "Pointed-toe kitten heels or leather mules", score_increase: 0.3, search_query: "pointed toe kitten heels black minimal", price_range: "$80-$160" },
    ],
    similar_queries: ["minimalist chic outfit women 2026", "quiet luxury women editorial", "camel and black outfit women"],
    color_palette: ["#000000", "#C4A35A", "#F5F0E8"],
    season: "fall/winter",
    celebrity_match: { name: "Hailey Bieber", match_percent: 82, why: "Embodies the same clean, model-off-duty minimalism with luxury undertones" },
    gender: "female",
  },
  {
    overall_score: 6.8,
    scores: {
      fit: { score: 7, detail: "Oversized denim jacket with wide-leg jeans creates an intentionally relaxed proportion" },
      color: { score: 6, detail: "Double denim works but needs more contrast between the washes — too monochromatic without variety" },
      style_coherence: { score: 7, detail: "The Canadian tuxedo is a bold choice and the confidence carries it" },
      trend_alignment: { score: 7, detail: "Double denim is having a moment in 2026, especially with wider cuts" },
      signature_factor: { score: 7, detail: "The layered necklaces add personality and break up the denim monotony effectively" },
    },
    style_archetype: "Street Denim",
    archetype_description: "Denim-on-denim with attitude — embracing the workwear roots with modern proportions",
    vibe_tags: ["bold", "confident", "casual"],
    best_element: "The layered gold necklaces add crucial contrast and personality to the all-denim base",
    weakest_element: "Both denim pieces are too similar in wash — need more contrast between top and bottom",
    occasion_match: { casual: 9, date: 5, work: 3, formal: 1, street: 8 },
    upgrades: [
      { swap: "Light wash denim jacket", with: "Dark indigo or black denim jacket for contrast", score_increase: 0.8, search_query: "dark indigo denim jacket women oversized", price_range: "$60-$120" },
      { swap: "Plain white tee underneath", with: "Graphic band tee or ribbed tank in cream", score_increase: 0.3, search_query: "vintage band tee women", price_range: "$25-$50" },
    ],
    similar_queries: ["double denim outfit women 2026", "street style denim editorial", "wide leg jeans denim jacket"],
    color_palette: ["#4A6FA5", "#6B8FC2", "#F5F0E8"],
    season: "spring/summer",
    celebrity_match: { name: "Zendaya", match_percent: 60, why: "Shares the willingness to take fashion risks and make bold choices work" },
    gender: "female",
  },
  {
    overall_score: 7.5,
    scores: {
      fit: { score: 8, detail: "Well-fitted chinos with a structured button-down — proportions are classic and clean" },
      color: { score: 7, detail: "Light blue and khaki is safe but effective — a timeless office palette" },
      style_coherence: { score: 8, detail: "Smart business casual done right — every piece communicates professionalism without stuffiness" },
      trend_alignment: { score: 7, detail: "Business casual is evolving in 2026 to be more relaxed, and this straddles the line well" },
      signature_factor: { score: 6, detail: "Clean and professional but predictable — one unexpected element would elevate this significantly" },
    },
    style_archetype: "Business Casual",
    archetype_description: "Polished professional meets relaxed confidence — the modern office uniform done right",
    vibe_tags: ["professional", "clean", "approachable"],
    best_element: "The fit of the chinos is perfect — tailored without being tight, creating a sharp silhouette",
    weakest_element: "The plain brown leather shoes are the weakest link — too predictable for 2026",
    occasion_match: { casual: 5, date: 6, work: 9, formal: 6, street: 2 },
    upgrades: [
      { swap: "Plain brown dress shoes", with: "Suede desert boots or leather Chelsea boots", score_increase: 0.6, search_query: "suede chelsea boots business casual", price_range: "$100-$200" },
      { swap: "No watch", with: "Minimal silver or black dial watch", score_increase: 0.4, search_query: "minimal watch silver dial", price_range: "$80-$200" },
    ],
    similar_queries: ["business casual men 2026", "smart casual office outfit", "modern professional menswear"],
    color_palette: ["#87CEEB", "#C4A35A", "#8B4513"],
    season: "spring/summer",
    celebrity_match: { name: "Ryan Gosling", match_percent: 70, why: "Shares the effortless professionalism that never tries too hard" },
    gender: "male",
  },
  {
    overall_score: 7.0,
    scores: {
      fit: { score: 7, detail: "The matching set fits well — cropped top with high-waisted leggings creates a balanced proportion" },
      color: { score: 7, detail: "Sage green is a flattering neutral for activewear — more elevated than basic black" },
      style_coherence: { score: 8, detail: "Head-to-toe matching set reads intentional and put-together even for athletic wear" },
      trend_alignment: { score: 7, detail: "Athleisure is mainstream now — this is well-executed but needs more personality to stand out" },
      signature_factor: { score: 5, detail: "Matching sets are everywhere — this needs a distinctive layer or accessory to own the look" },
    },
    style_archetype: "Athleisure",
    archetype_description: "Performance meets style — workout-ready pieces that transition seamlessly to everyday life",
    vibe_tags: ["active", "fresh", "put-together"],
    best_element: "The matching sage green set shows color awareness and creates a polished athletic look",
    weakest_element: "No layering or accessories — the look feels incomplete without a jacket or bag",
    occasion_match: { casual: 8, date: 3, work: 2, formal: 1, street: 7 },
    upgrades: [
      { swap: "No outer layer", with: "Oversized zip-up hoodie or cropped puffer in neutral tone", score_increase: 0.6, search_query: "oversized zip hoodie women athleisure", price_range: "$50-$100" },
      { swap: "Basic running shoes", with: "On Cloud or Nike Air Max in tonal colorway", score_increase: 0.5, search_query: "On Cloud running shoes women sage", price_range: "$120-$180" },
    ],
    similar_queries: ["athleisure outfit women 2026", "matching set workout street style", "sage green activewear outfit"],
    color_palette: ["#9CAF88", "#F5F0E8", "#333333"],
    season: "spring/summer",
    celebrity_match: { name: "Kendall Jenner", match_percent: 68, why: "Shares the elevated athleisure aesthetic — gym to brunch without changing" },
    gender: "female",
  },
];

function randomize(value: number, range: number = 0.3): number {
  const offset = (Math.random() * range * 2) - range;
  return Math.round((value + offset) * 10) / 10;
}

export function getRandomFallback(): FallbackResult {
  const base = FALLBACK_RESULTS[Math.floor(Math.random() * FALLBACK_RESULTS.length)];
  return {
    ...base,
    overall_score: randomize(base.overall_score),
    scores: {
      fit: { ...base.scores.fit, score: randomize(base.scores.fit.score) },
      color: { ...base.scores.color, score: randomize(base.scores.color.score) },
      style_coherence: { ...base.scores.style_coherence, score: randomize(base.scores.style_coherence.score) },
      trend_alignment: { ...base.scores.trend_alignment, score: randomize(base.scores.trend_alignment.score) },
      signature_factor: { ...base.scores.signature_factor, score: randomize(base.scores.signature_factor.score) },
    },
  };
}

export function getDemoFallback(): FallbackResult {
  const base = FALLBACK_RESULTS[Math.floor(Math.random() * FALLBACK_RESULTS.length)];
  return {
    ...base,
    overall_score: randomize(8.5, 0.5),
    scores: {
      fit: { ...base.scores.fit, score: randomize(8.5, 0.5) },
      color: { ...base.scores.color, score: randomize(8.2, 0.5) },
      style_coherence: { ...base.scores.style_coherence, score: randomize(8.5, 0.5) },
      trend_alignment: { ...base.scores.trend_alignment, score: randomize(8.0, 0.5) },
      signature_factor: { ...base.scores.signature_factor, score: randomize(8.0, 0.5) },
    },
  };
}
