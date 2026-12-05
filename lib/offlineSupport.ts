import { SupportResource, ResourceCategory } from '@/lib/resourceTypes';
import { CaseEvidence, IncidentTimeframe, SupportCase } from '@/lib/caseTypes';

const CACHE_RESOURCES_KEY = 'kelela_cached_resources_v1';
const OFFLINE_REPORTS_KEY = 'kelela_offline_reports_v1';
const TRUSTED_CONTACTS_KEY = 'kelela_trusted_contacts_v1';
const OFFLINE_PANICS_KEY = 'kelela_offline_panic_v1';

export function isObviousOutOfTopicQuery(text: string): boolean {
  const q = text.trim();
  if (!q) return false;
  // Never block if any safety, survivor support, or Tsema keyword is present
  const safetyContextRe =
    /(tsema|kelela|sos|991|7755|safe|safety|shelter|abuse|violen|assault|rape|harass|stalk|danger|threat|help|legal|lawyer|hospital|clinic|medic|counsel|psych|trauma|emergenc|report|case|protect|rights|woman|women|girl|girlfriend|wife|husband|family|police|ፕሬዝ|አይደለም|ጥበቃ|መጠለያ|ህግ|ህክምና|እርዳታ|አደጋ|ፖሊስ|ስነልቦና|gargaarsa|seera|yaala|dahoo|nagaa|balaa|poolisii)/i;
  // Check strict safety words excluding broad politics false trigger: split clean check
  const strictSafetyRe =
    /(tsema|sos|991|7755|safe|safety|shelter|abuse|violen|assault|rape|harass|stalk|danger|threat|legal|lawyer|hospital|clinic|medic|counsel|psych|trauma|emergenc|protect|awsad|ewla|gandhi|amanuel|setaweet|ጥበቃ|መጠለያ|ህግ|ህክምና|እርዳታ|አደጋ|ፖሊስ|ስነልቦና|gargaarsa|seera|yaala|dahoo|nagaa|balaa|poolisii)/i;
  if (strictSafetyRe.test(q)) return false;

  const offTopicRe =
    /(president\s+of|prime\s+minister|capital\s+of|world\s+cup|football|soccer|basketball|movie|celebrity|actor|actress|singer|recipe|cook|weather|stock\s+price|bitcoin|crypto|javascript|python\s+code|write\s+(?:a\s+)?code|solve\s+this\s+math|algebra|calculus|chemistry|physics\s+homework|who\s+is\s+the\s+(?:president|king|queen|ceo|richest)|what\s+is\s+the\s+president|prrsdent|presdent|america|usa\s+president|united\s+states|donald\s+trump|joe\s+biden|elon\s+musk|ፕሬዝዳንት|አሜሪካ|ፕሬዝደንት|እግር\s*ኳስ|pirezidaant|ameerikaa|kubbaa)/i;
  void safetyContextRe;
  return offTopicRe.test(q);
}

export interface TrustedContact {
  id: string;
  name: string;
  phone: string;
}

export interface OfflinePanicDraft {
  id: string;
  latitude: number;
  longitude: number;
  message: string;
  createdAt: string;
}

export const OFFLINE_VERIFIED_RESOURCES: SupportResource[] = [
  {
    id: 'res-awsad-shelter',
    organizationName: 'AWSAD (Association for Women’s Sanctuary and Development)',
    category: 'shelter',
    contactInfo: 'Intake via Women & Children Helpline 7755',
    location: 'Confidential safe location (shared privately only after verified intake)',
    confidentialLocation: true,
    eligibility: 'Women and girls escaping violence, including mothers with children.',
    services: [
      'Temporary safe shelter',
      'Food, clothing, and basic necessities',
      'Psychosocial counseling',
    ],
    sourceOfInfo: 'AWSAD Official Program Directory & Tsema Partner Registry',
    lastVerifiedDate: '2026-11-15',
    verified: true,
    updatedAt: '2026-11-15T00:00:00.000Z',
  },
  {
    id: 'res-ewla-legal',
    organizationName: 'EWLA (Ethiopian Women Lawyers Association)',
    category: 'legal',
    contactInfo: 'Addis Ababa Main Office intake (verified legal aid desk)',
    location: 'Kirkos Sub-city, Addis Ababa (and regional branches)',
    confidentialLocation: false,
    eligibility: 'Women seeking free legal guidance, protection orders, or court accompaniment.',
    services: [
      'Free legal counseling and rights information',
      'Protection order and family law assistance',
    ],
    sourceOfInfo: 'EWLA Public Legal Aid Directory',
    lastVerifiedDate: '2026-11-15',
    verified: true,
    updatedAt: '2026-11-15T00:00:00.000Z',
  },
  {
    id: 'res-gandhi-medical',
    organizationName: 'Gandhi Memorial Hospital — One-Stop Center',
    category: 'medical',
    contactInfo: '24/7 One-Stop Medical & Forensic Care Desk (Addis Ababa)',
    location: 'Kirkos Sub-city, Addis Ababa',
    confidentialLocation: false,
    eligibility: 'Survivors needing urgent medical, reproductive, or 72-hour forensic care.',
    services: [
      'Emergency medical examination & treatment',
      '72-hour post-exposure prophylaxis (PEP)',
      'Confidential medical documentation',
    ],
    sourceOfInfo: 'Ministry of Health & Addis Ababa Health Bureau One-Stop Center List',
    lastVerifiedDate: '2026-11-15',
    verified: true,
    updatedAt: '2026-11-15T00:00:00.000Z',
  },
  {
    id: 'res-amanuel-psych',
    organizationName: 'Amanuel Mental Specialized Hospital & St. Paul’s Psychosocial Clinic',
    category: 'psychological',
    contactInfo: 'Outpatient Mental Health & Trauma Counseling Desk (Addis Ababa)',
    location: 'Addis Ketema & Gulele, Addis Ababa',
    confidentialLocation: false,
    eligibility: 'Open to survivors experiencing trauma, severe anxiety, or emotional distress.',
    services: [
      'Licensed clinical psychologists & psychiatrists',
      'Trauma-informed counseling',
    ],
    sourceOfInfo: 'Ethiopian Federal Ministry of Health Facility Registry',
    lastVerifiedDate: '2026-11-15',
    verified: true,
    updatedAt: '2026-11-15T00:00:00.000Z',
  },
  {
    id: 'res-setaweet-social',
    organizationName: 'Setaweet & Community Recovery Network',
    category: 'social',
    contactInfo: 'Verified counseling & community support intake via Tsema',
    location: 'Yeka & Bole, Addis Ababa',
    confidentialLocation: false,
    eligibility: 'Women and young women seeking peer support, education, or job referrals.',
    services: [
      'Trauma-informed peer & individual counseling',
      'Education & employment referrals',
    ],
    sourceOfInfo: 'Kelela Verified Partner Network',
    lastVerifiedDate: '2026-11-15',
    verified: true,
    updatedAt: '2026-11-15T00:00:00.000Z',
  },
  {
    id: 'res-mowsa-gov',
    organizationName: 'Ministry of Women and Social Affairs & Ethiopian Federal Police',
    category: 'government',
    contactInfo: 'Emergency Police: 991 · Women & Children Helpline: 7755 (Toll-Free)',
    location: 'Nationwide, Ethiopia',
    confidentialLocation: false,
    eligibility: 'All survivors nationwide needing immediate police protection or referrals.',
    services: [
      '24/7 Emergency Police Dispatch (991)',
      'Toll-Free Women & Children Protection Helpline (7755)',
    ],
    sourceOfInfo: 'Government of Ethiopia Official Emergency Numbers',
    lastVerifiedDate: '2026-11-15',
    verified: true,
    updatedAt: '2026-11-15T00:00:00.000Z',
  },
];

export function cacheResourcesLocally(resources: SupportResource[]): void {
  if (typeof window === 'undefined') return;
  try {
    const verifiedOnly = resources.filter((r) => r.verified);
    if (verifiedOnly.length > 0) {
      localStorage.setItem(CACHE_RESOURCES_KEY, JSON.stringify(verifiedOnly));
    }
  } catch {
    // Ignore storage quota issues
  }
}

export function getOfflineResources(): SupportResource[] {
  if (typeof window === 'undefined') return OFFLINE_VERIFIED_RESOURCES;
  try {
    const raw = localStorage.getItem(CACHE_RESOURCES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SupportResource[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore parse failure
  }
  return OFFLINE_VERIFIED_RESOURCES;
}

export interface OfflineReportDraft {
  id: string;
  story: string;
  area: string;
  timeframe: IncidentTimeframe;
  evidence: CaseEvidence[];
  createdAt: string;
}

export function listOfflineReports(): OfflineReportDraft[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(OFFLINE_REPORTS_KEY);
    const parsed = raw ? (JSON.parse(raw) as OfflineReportDraft[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function queueOfflineReport(input: {
  story: string;
  area: string;
  timeframe: IncidentTimeframe;
  evidence: CaseEvidence[];
}): OfflineReportDraft {
  const draft: OfflineReportDraft = {
    id: `off-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    story: input.story,
    area: input.area,
    timeframe: input.timeframe,
    evidence: input.evidence,
    createdAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    const existing = listOfflineReports();
    localStorage.setItem(OFFLINE_REPORTS_KEY, JSON.stringify([...existing, draft]));
    window.dispatchEvent(new Event('kelela-offline-queue-changed'));
  }
  return draft;
}

export function removeOfflineReport(draftId: string): void {
  if (typeof window === 'undefined') return;
  const remaining = listOfflineReports().filter((d) => d.id !== draftId);
  localStorage.setItem(OFFLINE_REPORTS_KEY, JSON.stringify(remaining));
  window.dispatchEvent(new Event('kelela-offline-queue-changed'));
}

export async function syncQueuedOfflineReports(): Promise<SupportCase[]> {
  if (typeof window === 'undefined' || !navigator.onLine) return [];
  const drafts = listOfflineReports();
  if (drafts.length === 0) return [];

  const created: SupportCase[] = [];
  for (const draft of drafts) {
    try {
      const res = await fetch('/api/cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          story: draft.story,
          area: draft.area,
          timeframe: draft.timeframe,
          evidence: draft.evidence,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.case) created.push(data.case);
        removeOfflineReport(draft.id);
      }
    } catch {
      // Stop on network failure; retry on next online event
      break;
    }
  }
  return created;
}

const OFFLINE_CATEGORY_MATCHERS: Record<ResourceCategory, RegExp> = {
  psychological: /(sad|overwhelm|cry|stress|counsel|psych|mental|anxiet|scared|ጭንቀት|ምክር|ስነልቦና|gorsa|yaaddoo)/i,
  medical: /(hurt|injur|pain|bleed|hospital|clinic|doctor|medic|72|ህክምና|ሆስፒታል|yaala|fayyaa)/i,
  legal: /(legal|lawyer|court|police|right|protection|ህግ|ጠበቃ|ፍርድ|seera|abukaatoo)/i,
  shelter: /(shelter|stay|sleep|safe place|house|home|food|መጠለያ|ማደሪያ|ቤት|mana|bakka nagaa)/i,
  social: /(job|work|school|education|rehab|community|training|ስራ|ትምህርት|hojii|barnoota)/i,
  government: /(991|7755|emergency|danger|help|sos|አስቸኳይ|ፖሊስ|hatattamaa)/i,
};

const IMMEDIATE_DANGER_RE =
  /(knife|weapon|gun|hit|beat|bleed|kill|attack|right now|immediate|danger|አደጋ|መሳሪያ|ደም|አሁን)/i;

export function listTrustedContacts(): TrustedContact[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(TRUSTED_CONTACTS_KEY);
    const parsed = raw ? (JSON.parse(raw) as TrustedContact[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTrustedContact(input: {
  name: string;
  phone: string;
}): TrustedContact[] {
  const cleanName = input.name.trim();
  const cleanPhone = input.phone.trim();
  if (!cleanName || !cleanPhone) return listTrustedContacts();

  const nextItem: TrustedContact = {
    id: `tc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    phone: cleanPhone,
  };
  const updated = [...listTrustedContacts(), nextItem];
  if (typeof window !== 'undefined') {
    localStorage.setItem(TRUSTED_CONTACTS_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function removeTrustedContact(id: string): TrustedContact[] {
  const updated = listTrustedContacts().filter((c) => c.id !== id);
  if (typeof window !== 'undefined') {
    localStorage.setItem(TRUSTED_CONTACTS_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function listOfflinePanics(): OfflinePanicDraft[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(OFFLINE_PANICS_KEY);
    const parsed = raw ? (JSON.parse(raw) as OfflinePanicDraft[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function queueOfflinePanic(input: {
  latitude: number;
  longitude: number;
  message: string;
}): OfflinePanicDraft {
  const draft: OfflinePanicDraft = {
    id: `sos-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    latitude: input.latitude,
    longitude: input.longitude,
    message: input.message,
    createdAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    localStorage.setItem(
      OFFLINE_PANICS_KEY,
      JSON.stringify([...listOfflinePanics(), draft])
    );
    window.dispatchEvent(new Event('kelela-offline-queue-changed'));
  }
  return draft;
}

export async function syncQueuedOfflinePanics(): Promise<number> {
  if (typeof window === 'undefined' || !navigator.onLine) return 0;
  const queued = listOfflinePanics();
  if (queued.length === 0) return 0;

  let sentCount = 0;
  const remaining: OfflinePanicDraft[] = [];
  for (const item of queued) {
    try {
      const form = new FormData();
      form.append('userId', 'e4838f25-4d3c-4fa7-9703-68a37b06163d');
      form.append('latitude', item.latitude.toString());
      form.append('longitude', item.longitude.toString());
      if (item.message) form.append('message', item.message);
      const res = await fetch('/api/panic', { method: 'POST', body: form });
      if (res.ok) {
        sentCount += 1;
      } else {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
      break;
    }
  }
  localStorage.setItem(OFFLINE_PANICS_KEY, JSON.stringify(remaining));
  window.dispatchEvent(new Event('kelela-offline-queue-changed'));
  return sentCount;
}

export function buildEmergencySmsText(
  coords: { lat: number; lng: number },
  message?: string
): string {
  const link = `https://maps.google.com/?q=${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}`;
  const extra = message?.trim() ? ` | Msg: ${message.trim().slice(0, 120)}` : '';
  return `TSEMA ALERT: I need urgent help. Location: ${link}${extra}`;
}

export function buildEmergencySmsUri(
  contacts: TrustedContact[],
  coords: { lat: number; lng: number },
  message?: string
): string {
  const recipients = contacts
    .map((c) => c.phone.replace(/[^\d+]/g, ''))
    .filter(Boolean)
    .join(',');
  const encodedBody = encodeURIComponent(buildEmergencySmsText(coords, message));
  return `sms:${recipients}?body=${encodedBody}`;
}

export function buildOfflineAssistantReply(
  query: string,
  lang: 'en' | 'am' | 'om'
): {
  reply: string;
  crisisLevel: 'none' | 'elevated' | 'immediate';
  recommendedResources: SupportResource[];
  groundingNote: string;
} {
  if (isObviousOutOfTopicQuery(query)) {
    const refusal =
      lang === 'am'
        ? 'እኔ የትሰማ (ድምጿ ይሰማ) የድጋፍ ረዳት ነኝ፤ መመለስ የምችለው ስለ ግል ደህንነት፣ የአደጋ ጊዜ እርዳታ፣ መጠለያ፣ ህክምና እና የህግ ድጋፍ ብቻ ነው።'
        : lang === 'om'
        ? "Ani gargaaraa Tsema (Sagaleen Ishee Haa Dhaga'amu) ti; waan waa'ee nageenya dhuunfaa, balaa hatattamaa, dahoo, yaala fi gargaarsa seeraa qofa irratti deebisa."
        : "I'm Tsema's support assistant (Let Her Be Heard). I only help with personal safety, emergency SOS, safe shelter, medical care, legal aid, and survivor support — not unrelated general topics.";
    return {
      reply: refusal,
      crisisLevel: 'none',
      recommendedResources: [],
      groundingNote: 'Tsema AI stays strictly on survivor safety & protection topics.',
    };
  }

  const all = getOfflineResources();
  const isImmediate = IMMEDIATE_DANGER_RE.test(query);

  const matchedCats = (Object.keys(OFFLINE_CATEGORY_MATCHERS) as ResourceCategory[]).filter(
    (cat) => OFFLINE_CATEGORY_MATCHERS[cat].test(query)
  );

  const recommended =
    matchedCats.length > 0
      ? all.filter((r) => matchedCats.includes(r.category)).slice(0, 3)
      : all.filter((r) => r.category === 'government' || r.category === 'shelter').slice(0, 2);

  let reply: string;
  if (lang === 'am') {
    reply = isImmediate
      ? 'ኢንተርኔት የለም፣ ነገር ግን አሁኑኑ ነጻውን 991 (ፖሊስ) ወይም 7755 (የሴቶች የድጋፍ መስመር) በስልክ መደወል ይችላሉ። ከታች የተረጋገጡ አድራሻዎች በመሣሪያዎ ላይ ተቀምጠዋል።'
      : 'አሁን ኢንተርኔት የለም፤ ስለዚህ ከመስመር ውጭ በመሣሪያዎ የተቀመጡ የተረጋገጡ አገልግሎቶችን ከዚህ በታች አሳይቼዎታለሁ። በአስቸኳይ ጊዜ 991 ወይም 7755 በነጻ ይደውሉ።';
  } else if (lang === 'om') {
    reply = isImmediate
      ? "Interneetiin hin jiru, garuu amma bilbila bilisaa 991 (Poolisii) yookaan 7755 (Sarara Gargaarsaa Dubartootaa) bilbiluu dandeessu. Odeeffannoon mirkanaa'an armaan gadiitti kuufamaniiru."
      : "Yeroo ammaa interneetiin waan hin jirreef, dhaabbilee gargaarsaa mirkanaa'an moobaayila keessan irratti kuufaman armaan gadiitti argattu. Hatattamaaf 991 ykn 7755 bilbilaa.";
  } else {
    reply = isImmediate
      ? 'You are offline, but your phone can still place free emergency calls right now: dial 991 (Police) or 7755 (Women & Children Helpline). Verified support contacts saved on your device are shown below.'
      : 'You are currently offline, so full AI chat is paused. Here are verified support centers and free phone lines (991 / 7755) saved on your device.';
  }

  return {
    reply,
    crisisLevel: isImmediate ? 'immediate' : matchedCats.length > 0 ? 'elevated' : 'none',
    recommendedResources: recommended,
    groundingNote:
      'Offline Mode · Showing verified resources cached on this device.',
  };
}
