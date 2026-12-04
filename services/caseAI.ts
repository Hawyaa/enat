import OpenAI from 'openai';
import {
  AIOrganizationGuidance,
  IncidentTimeframe,
  SupportRole,
  UrgencyLevel,
  VerifiedOrganization,
} from '@/lib/caseTypes';
import { geminiGenerateContent } from '@/services/gemini';

const VALID_ROLES: SupportRole[] = ['medical', 'legal', 'counseling', 'shelter'];

/**
 * Strips obvious personal identifiers (Ethiopian/international phone numbers, emails,
 * and "my name is ..." patterns) as a deterministic privacy guard on top of AI redaction.
 */
export function redactPersonalIdentifiers(text: string): string {
  return text
    .replace(/\b[\w.+-]+@[\w-]+\.[\w.-]+\b/gi, '[redacted-email]')
    .replace(/(?:\+?251|0)\s?9\d[\d\s-]{7,10}/g, '[redacted-phone]')
    .replace(/\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/g, '[redacted-phone]')
    .replace(
      /\b(?:[Mm]y name is|[Ii]'m called|ስሜ)\s+[A-Za-z\u1200-\u137F]+(?:\s+[A-Za-z\u1200-\u137F]+)?/g,
      '[name removed]'
    )
    .replace(
      /\b(?:I am|I'm)\s+[A-Z\u1200-\u137F][a-z\u1200-\u137F]{2,}(?:\s+[A-Z\u1200-\u137F][a-z\u1200-\u137F]{2,})?/g,
      '[name removed]'
    );
}

function detectLanguageHeuristic(text: string): 'en' | 'am' | 'om' {
  if (/[\u1200-\u137F]/.test(text)) return 'am';
  if (/\b(akkam|nagaa|gargaarsa|mana|poolisii|ani|na|har'a|kaleessa|dhimma|soda)\b/i.test(text)) {
    return 'om';
  }
  return 'en';
}

function classifyUrgency(
  lower: string,
  timeframe: IncidentTimeframe
): { urgency: UrgencyLevel; isUnclearInput: boolean } {
  const words = lower.split(/\s+/).filter((w) => w.length >= 2);

  // High-severity immediate danger, violence, weapon, or medical trauma signals (+3 each)
  const severePatterns = [
    /\b(kill|murder|knife|gun|weapon|shoot|stab|suicide|strangle|choke|rape|raped|sexual assault|molest)\b/i,
    /\b(hit|hitting|beat|beaten|beating|slap|slapped|bruise|bruised|bleed|bleeding|injured|injury|wound|broken|kick|kicked|punch|punched|burn|attacked|assault|assaulted)\b/i,
    /\b(right now|happening now|in danger|he is here|outside my door|coming after me|locked me|trapped|can't leave|chasing me|took my phone|send help|sos)\b/i,
    /(ድብደባ|ተደበደብ|ቆሰል|ደም|ተደፈር|ጥቃት|ልገድል|ቢላዋ|ሽጉጥ|አሁን|አደጋ ላይ|ዘጋብኝ)/,
    /(rukut|dhukkub|dhiig|miidh|ajjees|doorsis|balaa)/i,
  ];

  // Moderate safety, threat, harassment, or displacement signals (+1 each)
  const moderatePatterns = [
    /\b(threat|threatened|threatening|stalk|stalking|follow|followed|following|harass|harassment|scared|afraid|fear|unsafe|kicked out|nowhere to sleep|abusive|abuse|controlling|intimidat|violence)\b/i,
    /(ስጋት|ማስፈራራት|መከታተል|ፍርሃት|አስፈራራ)/,
    /(soda|hordof|rakkina)/i,
  ];

  // De-escalation / non-urgent informational or past resolved context (-2)
  const deescalationPattern =
    /\b(i am safe|safe now|no longer in danger|asking for a friend|general question|information only|just asking|legal question|months ago|last year|years ago|long time ago)\b/i;

  let score = 0;
  for (const re of severePatterns) {
    if (re.test(lower)) score += 3;
  }

  let moderateHits = 0;
  for (const re of moderatePatterns) {
    if (re.test(lower)) moderateHits += 1;
  }
  score += moderateHits;

  // Recency increases urgency only when there is an actual safety/moderate signal
  if (score > 0 && timeframe === 'within_24h') {
    score += 2;
  } else if (score > 0 && (timeframe === 'within_72h' || timeframe === 'ongoing')) {
    score += 1;
  }

  if (deescalationPattern.test(lower)) {
    score -= 2;
  }

  const isUnclearInput = words.length < 3 && score === 0 && !/[\u1200-\u137F]/.test(lower);

  // Brief non-specific messages with no safety details stay standard (or rising if ongoing/recent distress)
  if (score >= 3) {
    return { urgency: 'urgent', isUnclearInput };
  }
  if (score >= 1) {
    return { urgency: 'rising', isUnclearInput };
  }
  return { urgency: 'standard', isUnclearInput };
}

function heuristicAnalyzeStory(
  story: string,
  area: string,
  timeframe: IncidentTimeframe,
  verifiedOrgs: VerifiedOrganization[]
): AIOrganizationGuidance {
  const redacted = redactPersonalIdentifiers(story).trim();
  const lower = redacted.toLowerCase();
  const detectedLanguage = detectLanguageHeuristic(redacted);

  const roles: SupportRole[] = [];
  if (/(bruise|injur|hurt|bleed|clinic|hospital|medical|doctor|pain|assault|rape|pregnant|check|ድብደባ|ህክምና|dhukkub|qoricha)/i.test(lower)) {
    roles.push('medical');
  }
  if (/(shelter|stay|safe place|leave|home|house|sleep|refuge|night|kicked out|መጠለያ|mana|bakka nagaa)/i.test(lower)) {
    roles.push('shelter');
  }
  if (/(legal|police|court|lawyer|threat|restraining|order|evidence|screenshot|report|divorce|rights|ፍርድ|ፖሊስ|seera|poolisii)/i.test(lower)) {
    roles.push('legal');
  }
  if (/(counsel|scared|afraid|trauma|talk|anxiety|stress|alone|fear|ስጋት|ምክር|gorsa|soda)/i.test(lower)) {
    roles.push('counseling');
  }
  if (roles.length === 0) {
    roles.push('counseling');
  }

  const isRecent = timeframe === 'within_24h' || timeframe === 'within_72h';
  const { urgency, isUnclearInput } = classifyUrgency(lower, timeframe);

  const evidenceWindow72h = isRecent && !isUnclearInput && (roles.includes('medical') || urgency !== 'standard');
  const handoverToHuman = urgency === 'urgent';

  const summaryBase =
    redacted.length > 220 ? `${redacted.slice(0, 217)}...` : redacted;

  const roleSummaries: Partial<Record<SupportRole, string>> = {};
  for (const role of roles) {
    if (role === 'medical') {
      roleSummaries.medical = evidenceWindow72h
        ? 'Medical intake requested (within 72h window)'
        : 'Medical support requested';
    } else if (role === 'shelter') {
      roleSummaries.shelter =
        urgency === 'urgent'
          ? 'Immediate safe housing requested'
          : 'Safe housing guidance requested';
    } else if (role === 'legal') {
      roleSummaries.legal = 'Legal guidance and protection options requested';
    } else if (role === 'counseling') {
      roleSummaries.counseling = isUnclearInput
        ? 'Brief request — needs gentle follow-up to clarify needs'
        : 'Trauma-informed counseling support requested';
    }
  }

  const missingDetails: string[] = [];
  if (!/(child|children|kid|kids|son|daughter|alone)/i.test(lower)) {
    missingDetails.push('Whether anyone else (such as children) needs safe placement');
  }
  if (!/(time|hour|pm|am|today|tomorrow|evening|morning)/i.test(lower)) {
    missingDetails.push('Preferred safe time for contact or arrival');
  }
  if (roles.includes('medical') && !/(allerg|medicat|pregnant|chronic)/i.test(lower)) {
    missingDetails.push('Any urgent medical or medication needs');
  }

  const suggestedQuestions = [
    'Will anyone else be coming with you?',
    'What time and contact method is safest for you?',
    'Do you need transport or immediate medical attention?',
  ];

  const nextOneStep =
    urgency === 'urgent'
      ? 'If you are in immediate danger right now, go to a safe room or trusted friend and use Emergency SOS or call 991. Otherwise, save your secret case code and wait for a verified organization offer.'
      : 'Save your secret case code somewhere safe and check My Case for responses from verified organizations.';

  const whatToExpect = roles.includes('medical')
    ? 'At a verified clinic: a female nurse or doctor can check your health privately, document injuries if you want, and give preventive care within 72 hours—you stay in control of whether anything goes to police.'
    : roles.includes('legal')
    ? 'With legal aid: a verified advisor explains protection orders and your rights confidentially without filing a court case until you decide.'
    : 'With a shelter or counselor: a trained caseworker listens privately, confirms safety, and arranges support at your pace.';

  const matchedOrgs = verifiedOrgs
    .filter((org) => org.verified && org.escalationTier === 1 && org.roles.some((r) => roles.includes(r)))
    .map((org) => org.id);

  return {
    detectedLanguage,
    redactedSummary: `Incident in ${area || 'Addis Ababa'} (${timeframe.replace('_', ' ')}): ${summaryBase}`,
    roleSummaries,
    roles,
    urgency,
    evidenceWindow72h,
    missingDetails,
    suggestedQuestions,
    nextOneStep,
    whatToExpect,
    recommendedOrgIds: matchedOrgs.length > 0 ? matchedOrgs : verifiedOrgs.filter((o) => o.verified && o.escalationTier === 1).slice(0, 2).map((o) => o.id),
    handoverToHuman,
  };
}

export async function analyzeStoryWithAI(
  story: string,
  area: string,
  timeframe: IncidentTimeframe,
  verifiedOrgs: VerifiedOrganization[]
): Promise<AIOrganizationGuidance> {
  const cleanedStory = redactPersonalIdentifiers(story);
  const geminiKey = process.env.GEMINI_API_KEY;
  const apiKey = process.env.OPENAI_API_KEY;

  if (!geminiKey && !apiKey) {
    return heuristicAnalyzeStory(cleanedStory, area, timeframe, verifiedOrgs);
  }

  const verifiedListForPrompt = verifiedOrgs
    .filter((o) => o.verified)
    .map((o) => ({
      id: o.id,
      name: o.name,
      roles: o.roles,
      area: o.area,
      tier: o.escalationTier,
    }));

  const systemPrompt = `You are Alewlsh's trauma-informed intake assistant supporting women in Ethiopia (English, Amharic, Afaan Oromo).
Rules:
- NEVER include the survivor's personal name, phone number, email, or exact street address in redactedSummary or roleSummaries.
- NEVER blame, label, or promise legal results. You suggest; humans decide.
- ONLY recommend organization IDs from this verified list (never invent IDs): ${JSON.stringify(verifiedListForPrompt)}.
- Classify urgency carefully: "urgent" ONLY for immediate danger, physical violence/injury, weapons, or threats right now; "rising" for recent harassment/distress; "standard" for brief/unclear or non-urgent guidance.
- Return strictly valid JSON with keys:
  detectedLanguage ("en" | "am" | "om"),
  redactedSummary (string, concise 2-sentence English summary safe for verified helpers),
  roleSummaries (object mapping only relevant keys from ["medical","legal","counseling","shelter"] to short 1-sentence role notes without repeating the full summary),
  roles (non-empty array from ["medical","legal","counseling","shelter"]),
  urgency ("urgent" | "rising" | "standard"),
  evidenceWindow72h (boolean, true only if within 24h/72h AND real incident details exist),
  missingDetails (array of 2-3 short items helpers still need to know),
  suggestedQuestions (array of 3 short compassionate questions an org can send in anonymous chat),
  nextOneStep (1 clear immediate next step for the survivor in the language she wrote in if Amharic/Afaan Oromo, or English),
  whatToExpect (1-2 sentences explaining gently what to expect at a clinic, police station, or court),
  recommendedOrgIds (array of matching verified org IDs from the list above),
  handoverToHuman (boolean, true for urgent/serious cases).`;

  const userPrompt = `Area: ${area || 'Addis Ababa'}\nTimeframe: ${timeframe}\nSurvivor story:\n${cleanedStory}`;

  try {
    let raw: string | undefined;
    if (geminiKey) {
      raw = await geminiGenerateContent({
        systemInstruction: systemPrompt,
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        temperature: 0.2,
        maxOutputTokens: 700,
        responseMimeType: 'application/json',
      });
    } else if (apiKey) {
      const openai = new OpenAI({ apiKey });
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      });
      raw = completion.choices[0]?.message?.content || undefined;
    }

    if (!raw) throw new Error('Empty AI response');

    const parsed = JSON.parse(raw) as Partial<AIOrganizationGuidance>;
    const allowedOrgIds = new Set(verifiedOrgs.filter((o) => o.verified).map((o) => o.id));

    const roles = (Array.isArray(parsed.roles) ? parsed.roles : []).filter((r): r is SupportRole =>
      VALID_ROLES.includes(r as SupportRole)
    );
    const safeRoles: SupportRole[] = roles.length > 0 ? roles : ['counseling'];

    const recommendedOrgIds = (Array.isArray(parsed.recommendedOrgIds) ? parsed.recommendedOrgIds : []).filter((id) =>
      allowedOrgIds.has(id)
    );

    const fallback = heuristicAnalyzeStory(cleanedStory, area, timeframe, verifiedOrgs);

    return {
      detectedLanguage:
        parsed.detectedLanguage === 'am' || parsed.detectedLanguage === 'om'
          ? parsed.detectedLanguage
          : fallback.detectedLanguage,
      redactedSummary: parsed.redactedSummary || fallback.redactedSummary,
      roleSummaries: parsed.roleSummaries && Object.keys(parsed.roleSummaries).length > 0
        ? parsed.roleSummaries
        : fallback.roleSummaries,
      roles: safeRoles,
      urgency:
        parsed.urgency === 'urgent' || parsed.urgency === 'rising' || parsed.urgency === 'standard'
          ? parsed.urgency
          : fallback.urgency,
      evidenceWindow72h:
        typeof parsed.evidenceWindow72h === 'boolean'
          ? parsed.evidenceWindow72h
          : fallback.evidenceWindow72h,
      missingDetails: Array.isArray(parsed.missingDetails) && parsed.missingDetails.length > 0
        ? parsed.missingDetails.slice(0, 4)
        : fallback.missingDetails,
      suggestedQuestions: Array.isArray(parsed.suggestedQuestions) && parsed.suggestedQuestions.length > 0
        ? parsed.suggestedQuestions.slice(0, 3)
        : fallback.suggestedQuestions,
      nextOneStep: parsed.nextOneStep || fallback.nextOneStep,
      whatToExpect: parsed.whatToExpect || fallback.whatToExpect,
      recommendedOrgIds: recommendedOrgIds.length > 0 ? recommendedOrgIds : fallback.recommendedOrgIds,
      handoverToHuman:
        typeof parsed.handoverToHuman === 'boolean'
          ? parsed.handoverToHuman
          : fallback.handoverToHuman,
    };
  } catch (err) {
    console.warn('OpenAI case analysis fallback used:', err instanceof Error ? err.message : err);
    return heuristicAnalyzeStory(cleanedStory, area, timeframe, verifiedOrgs);
  }
}
