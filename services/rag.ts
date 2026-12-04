import { ResourceCategory, SupportResource } from '@/lib/resourceTypes';
import { geminiEmbedText } from '@/services/gemini';
import { AnalyzedIntent, SupportNeed } from '@/services/intentAnalyzer';
import {
  buildResourceDocumentText,
  listSupportResources,
  sanitizeResourceForPublic,
  saveResourceEmbeddings,
} from '@/services/resourceStore';

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

const CATEGORY_HINTS: Record<ResourceCategory, RegExp> = {
  psychological: /(sad|overwhelm|cry|depress|trauma|counsel|therap|mental|anxiet|stress|panic|emotional|scared|psycholog|ስጋት|ምክር|አማካሪ|ስነልቦና|ስነ-ልቦና|ጭንቀት|ፍርሃት|ድብርት|ሀዘን|መረጋጋት|ሳይኮሎጂ|gorsa|sammuu|yaaddoo|dhiphina|sodaa)/i,
  medical: /(hurt|injur|pain|bleed|hospital|clinic|doctor|nurse|medic|health|pep|pregnant|exam|72|ህክምና|ሕክምና|ሆስፒታል|ክሊኒክ|ዶክተር|ሀኪም|ሐኪም|ጤና|ጉዳት|ህመም|ደም|መድሃኒት|መድኃኒት|yaala|mana yaalaa|doktora|qoricha|fayyaa|dhukkub)/i,
  legal: /(legal|lawyer|court|police|report|right|divorce|custody|restraining|protection order|evidence|ህግ|ሕግ|ጠበቃ|ፍርድ|ፖሊስ|መብት|ክስ|ፍቺ|ጥበቃ|ምስክር|ማመልከት|seera|abukaatoo|mana murtii|poolisii|mirga|himannaa|ragaa)/i,
  shelter: /(shelter|stay|sleep|safe place|house|home|food|cloth|leave|accommodation|kicked out|መጠለያ|ማደሪያ|መኖሪያ|ቤት|ደህንነት|ምግብ|ልብስ|መሸሸጊያ|መሄጃ|mana jireenyaa|bakka nagaa|nyaata|uffata|dahannoo)/i,
  social: /(job|work|school|education|rehab|community|program|support group|training|vocational|skill|ስራ|ሥራ|ትምህርት|ስልጠና|ሥልጠና|ማህበራዊ|ማገገሚያ|ብድር|ሙያ|hojii|barnoota|leenjii|hawaasummaa)/i,
  government: /(hotline|991|7755|government|ministry|police|emergency|sos|መንግስት|መንግሥት|ነጻ መስመር|አስቸኳይ|mootummaa|bilbila|hatattamaa)/i,
};

const NEED_TO_CATEGORIES: Record<SupportNeed, ResourceCategory[]> = {
  emotional: ['psychological', 'social'],
  medical: ['medical'],
  legal: ['legal', 'government'],
  shelter: ['shelter'],
  basic_needs: ['shelter', 'social'],
  social: ['social', 'psychological'],
  education_employment: ['social'],
  protection: ['legal', 'shelter', 'government'],
  emergency: ['government', 'medical', 'shelter'],
  general: [],
};

const ADDIS_ALIASES =
  /(addis|adiss|ababa|finfinnee|finfine|አዲስ|አበባ|bole|kirkos|yeka|gulele|ketema|kolfe|nifas silk|arada)/i;

function keywordScore(query: string, r: SupportResource): number {
  const tokens = query
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length >= 2);
  const hay = buildResourceDocumentText(r).toLowerCase();
  let score = 0;
  for (const tok of tokens) {
    if (hay.includes(tok)) score += 0.08;
  }
  if (CATEGORY_HINTS[r.category]?.test(query)) {
    score += 0.25;
  }
  return score;
}

function isResourceOlderThanDays(dateStr: string, maxAgeDays: number): boolean {
  const parsed = Date.parse(dateStr);
  if (Number.isNaN(parsed)) return false;
  const ageMs = Date.now() - parsed;
  return ageMs > maxAgeDays * 24 * 60 * 60 * 1000;
}

function matchesLocation(resourceLocation: string, requestedLocation: string): boolean {
  const normReq = requestedLocation.toLowerCase().trim();
  const normRes = resourceLocation.toLowerCase();
  if (!normReq) return true;
  if (ADDIS_ALIASES.test(normReq) && ADDIS_ALIASES.test(normRes)) return true;
  if (normRes.includes('nationwide') || normRes.includes('all regions')) return true;
  return normRes.includes(normReq);
}

export interface RetrievedResourceResult {
  resource: SupportResource;
  score: number;
}

export interface IntentAwareRetrievalResult {
  resources: RetrievedResourceResult[];
  verifiedMatchFound: boolean;
  locationRequested: string | null;
  locationMatchFound: boolean;
  staleResourceNames: string[];
}

async function ensureEmbeddings(verified: SupportResource[]): Promise<void> {
  const missingEmb = verified.filter((r) => !r.embedding || r.embedding.length === 0);
  if (missingEmb.length === 0) return;
  const newEmbeddings: Array<{ id: string; embedding: number[] }> = [];
  for (const item of missingEmb.slice(0, 6)) {
    const emb = await geminiEmbedText(buildResourceDocumentText(item));
    if (emb) {
      item.embedding = emb;
      newEmbeddings.push({ id: item.id, embedding: emb });
    }
  }
  if (newEmbeddings.length > 0) {
    await saveResourceEmbeddings(newEmbeddings);
  }
}

/**
 * Vector + category RAG retrieval strictly over verified resources.
 */
export async function retrieveVerifiedResources(
  query: string,
  topK = 4
): Promise<RetrievedResourceResult[]> {
  const verified = await listSupportResources({ includeUnverified: false });
  if (verified.length === 0) return [];

  await ensureEmbeddings(verified);
  const queryEmbedding = await geminiEmbedText(query);

  const scored = verified.map((r) => {
    const vecScore =
      queryEmbedding && r.embedding ? cosineSimilarity(queryEmbedding, r.embedding) : 0;
    const kwScore = keywordScore(query, r);
    const hasCategoryHint = CATEGORY_HINTS[r.category]?.test(query) ?? false;
    return {
      resource: sanitizeResourceForPublic(r),
      score: vecScore + kwScore,
      relevant: hasCategoryHint || vecScore >= 0.48 || kwScore >= 0.16,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored
    .filter((item) => item.relevant)
    .slice(0, topK)
    .map(({ resource, score }) => ({ resource, score }));
}

/**
 * Intent-grounded RAG retrieval that aligns verified resources with resolved conversation needs,
 * detects explicit location mismatches, and flags stale records.
 */
export async function retrieveVerifiedResourcesForIntent(
  intent: AnalyzedIntent,
  topK = 4
): Promise<IntentAwareRetrievalResult> {
  const locationRequested = intent.mentionedLocation;
  if (intent.needsClarification) {
    return {
      resources: [],
      verifiedMatchFound: false,
      locationRequested,
      locationMatchFound: !locationRequested,
      staleResourceNames: [],
    };
  }

  const verified = await listSupportResources({ includeUnverified: false });
  if (verified.length === 0) {
    return {
      resources: [],
      verifiedMatchFound: false,
      locationRequested,
      locationMatchFound: false,
      staleResourceNames: [],
    };
  }

  await ensureEmbeddings(verified);
  const queryEmbedding = await geminiEmbedText(intent.ragQuery);

  const targetCategories = new Set<ResourceCategory>();
  for (const need of intent.supportNeeds) {
    for (const cat of NEED_TO_CATEGORIES[need] || []) {
      targetCategories.add(cat);
    }
  }
  if (intent.crisisLevel === 'immediate') {
    targetCategories.add('government');
  }

  const scored = verified.map((r) => {
    const vecScore =
      queryEmbedding && r.embedding ? cosineSimilarity(queryEmbedding, r.embedding) : 0;
    const kwScore = keywordScore(intent.ragQuery, r);
    const catMatch = targetCategories.has(r.category);
    const locMatch = locationRequested
      ? matchesLocation(r.location, locationRequested)
      : true;
    const isNationwide =
      r.location.toLowerCase().includes('nationwide') ||
      r.location.toLowerCase().includes('all regions');

    const bonus = (catMatch ? 0.35 : 0) + (locationRequested && locMatch ? 0.1 : 0);
    const relevant =
      catMatch ||
      CATEGORY_HINTS[r.category]?.test(intent.ragQuery) ||
      vecScore >= 0.5 ||
      kwScore >= 0.2;

    return {
      resource: sanitizeResourceForPublic(r),
      score: vecScore + kwScore + bonus,
      relevant,
      locMatch,
      isNationwide,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  let selected = scored.filter((item) => item.relevant);
  let locationMatchFound = true;

  if (locationRequested) {
    const localCityMatches = selected.filter(
      (item) => item.locMatch && !item.isNationwide
    );
    if (localCityMatches.length === 0) {
      locationMatchFound = false;
      // Only retain nationwide emergency/government helplines; do not pass Addis-only addresses as local city matches
      selected = selected.filter((item) => item.isNationwide);
    } else {
      selected = selected.filter((item) => item.locMatch);
    }
  }

  const finalResults = selected
    .slice(0, topK)
    .map(({ resource, score }) => ({ resource, score }));

  const staleResourceNames = finalResults
    .filter((item) => isResourceOlderThanDays(item.resource.lastVerifiedDate, 180))
    .map((item) => item.resource.organizationName);

  return {
    resources: finalResults,
    verifiedMatchFound: finalResults.length > 0,
    locationRequested,
    locationMatchFound,
    staleResourceNames,
  };
}
