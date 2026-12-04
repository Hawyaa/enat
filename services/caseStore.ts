import fs from 'fs';
import path from 'path';
import {
  AIOrganizationGuidance,
  CaseEvidence,
  CaseMessage,
  CaseOffer,
  CaseStatus,
  ContactMethod,
  IncidentTimeframe,
  InterviewChannel,
  RevealLevel,
  ScheduledInterview,
  SupportCase,
  SupportRole,
  UrgencyLevel,
  VerifiedOrganization,
  WrittenInterview,
} from '@/lib/caseTypes';
import { supabase } from '@/services/supabase';
import { analyzeStoryWithAI, redactPersonalIdentifiers } from '@/services/caseAI';
import { hashOrgPassword, verifyOrgPassword } from '@/services/orgAuth';

/**
 * Initial verified Ethiopian partner organizations bootstrapped on first run
 * when no organizations exist in the database yet.
 */
export const DEFAULT_ORGANIZATIONS: VerifiedOrganization[] = [
  {
    id: 'org-awsad',
    name: 'AWSAD Safe House',
    email: 'awsad@alewlsh.org',
    roles: ['shelter', 'medical', 'counseling'],
    area: 'Bole & Addis Ababa',
    verified: true,
    escalationTier: 1,
    description:
      'Association for Women’s Sanctuary and Development — safe shelter, nurse care, and trauma counseling.',
  },
  {
    id: 'org-ewla',
    name: 'EWLA Legal Aid',
    email: 'ewla@alewlsh.org',
    roles: ['legal'],
    area: 'Kirkos & Addis Ababa',
    verified: true,
    escalationTier: 1,
    description:
      'Ethiopian Women Lawyers Association — free confidential legal counseling and protection orders.',
  },
  {
    id: 'org-gandhi',
    name: 'Gandhi One-Stop Medical Center',
    email: 'gandhi@alewlsh.org',
    roles: ['medical', 'counseling'],
    area: 'Kirkos & Bole',
    verified: true,
    escalationTier: 1,
    description:
      'Confidential 72-hour forensic medical exam, emergency care, and psychosocial support.',
  },
  {
    id: 'org-setaweet',
    name: 'Setaweet Counseling Network',
    email: 'setaweet@alewlsh.org',
    roles: ['counseling'],
    area: 'Yeka & Addis Ababa',
    verified: true,
    escalationTier: 2,
    description:
      'Tier-2 verified psychosocial counseling & 24-hour escalated response across Addis Ababa.',
  },
];

const DEFAULT_ORG_PASSWORDS: Record<string, string> = {
  'awsad@alewlsh.org': 'AwsadSafe#2026',
  'ewla@alewlsh.org': 'EwlaLegal#2026',
  'gandhi@alewlsh.org': 'GandhiMed#2026',
  'setaweet@alewlsh.org': 'Setaweet#2026',
};

const DATA_DIR = path.join(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'alewlsh-cases.json');
const CRED_FILE = path.join(DATA_DIR, 'alewlsh-org-credentials.json');

interface OrgCredentialRecord {
  orgId: string;
  email: string;
  passwordHash: string;
}

function readOrgCredentials(): OrgCredentialRecord[] {
  try {
    if (!fs.existsSync(CRED_FILE)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const seeded: OrgCredentialRecord[] = DEFAULT_ORGANIZATIONS.map((o) => ({
        orgId: o.id,
        email: (o.email || '').toLowerCase(),
        passwordHash: hashOrgPassword(DEFAULT_ORG_PASSWORDS[o.email || ''] || 'Alewlsh#2026'),
      }));
      fs.writeFileSync(CRED_FILE, JSON.stringify(seeded, null, 2), 'utf8');
      return seeded;
    }
    const raw = fs.readFileSync(CRED_FILE, 'utf8');
    const parsed = JSON.parse(raw) as OrgCredentialRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeOrgCredentials(records: OrgCredentialRecord[]): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(CRED_FILE, JSON.stringify(records, null, 2), 'utf8');
}

interface LocalStorePayload {
  organizations: VerifiedOrganization[];
  cases: SupportCase[];
}

function readLocalStore(): LocalStorePayload {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const initial: LocalStorePayload = {
        organizations: DEFAULT_ORGANIZATIONS,
        cases: [],
      };
      fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as LocalStorePayload;
    return {
      organizations: parsed.organizations?.length
        ? parsed.organizations
        : DEFAULT_ORGANIZATIONS,
      cases: Array.isArray(parsed.cases) ? parsed.cases : [],
    };
  } catch {
    return {
      organizations: DEFAULT_ORGANIZATIONS,
      cases: [],
    };
  }
}

function writeLocalStore(payload: LocalStorePayload): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(payload, null, 2), 'utf8');
}

async function hasSupabaseCaseTables(): Promise<boolean> {
  try {
    const { error } = await supabase.from('cases').select('code').limit(1);
    return !error;
  } catch {
    return false;
  }
}

export function generateRandomCaseCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `ALW-${num}`;
}

function mapSupabaseOrg(row: Record<string, unknown>): VerifiedOrganization {
  return {
    id: String(row.id),
    name: String(row.name),
    roles: (Array.isArray(row.roles) ? row.roles : []) as SupportRole[],
    area: String(row.area || 'Addis Ababa'),
    verified: Boolean(row.verified),
    escalationTier: (row.escalation_tier === 2 ? 2 : 1) as 1 | 2,
    description: String(row.description || ''),
  };
}

export async function listOrganizations(): Promise<VerifiedOrganization[]> {
  if (await hasSupabaseCaseTables()) {
    const { data, error } = await supabase.from('organizations').select('*');
    if (!error && data) {
      if (data.length === 0) {
        await supabase.from('organizations').insert(
          DEFAULT_ORGANIZATIONS.map((o) => ({
            id: o.id,
            name: o.name,
            roles: o.roles,
            area: o.area,
            verified: o.verified,
            escalation_tier: o.escalationTier,
            description: o.description,
          }))
        );
        return DEFAULT_ORGANIZATIONS;
      }
      return data.map(mapSupabaseOrg);
    }
  }
  return readLocalStore().organizations;
}

export async function registerOrganization(input: {
  name: string;
  email?: string;
  password?: string;
  roles: SupportRole[];
  area: string;
  description?: string;
}): Promise<VerifiedOrganization> {
  const slug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);
  const normalizedEmail = input.email?.trim().toLowerCase();
  const newOrg: VerifiedOrganization = {
    id: `org-${slug || 'partner'}-${Date.now().toString(36).slice(-4)}`,
    name: input.name.trim(),
    email: normalizedEmail,
    roles: input.roles.length > 0 ? input.roles : ['counseling'],
    area: input.area.trim() || 'Addis Ababa',
    verified: false, // Organizations must be verified before viewing any case
    escalationTier: 1,
    description: input.description?.trim() || 'Registered support organization.',
  };

  if (normalizedEmail && input.password) {
    const creds = readOrgCredentials();
    if (creds.some((c) => c.email === normalizedEmail)) {
      throw new Error('An organization with this email is already registered.');
    }
    creds.push({
      orgId: newOrg.id,
      email: normalizedEmail,
      passwordHash: hashOrgPassword(input.password),
    });
    writeOrgCredentials(creds);
  }

  if (await hasSupabaseCaseTables()) {
    await supabase.from('organizations').insert({
      id: newOrg.id,
      name: newOrg.name,
      roles: newOrg.roles,
      area: newOrg.area,
      verified: newOrg.verified,
      escalation_tier: newOrg.escalationTier,
      description: newOrg.description,
    });
    return newOrg;
  }

  const store = readLocalStore();
  writeLocalStore({
    ...store,
    organizations: [...store.organizations, newOrg],
  });
  return newOrg;
}

export async function getOrganizationById(
  orgId: string
): Promise<VerifiedOrganization | null> {
  const orgs = await listOrganizations();
  return orgs.find((o) => o.id === orgId) || null;
}

export async function authenticateOrganization(
  email: string,
  password: string
): Promise<VerifiedOrganization | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !password) return null;

  const creds = readOrgCredentials();
  const match = creds.find((c) => c.email === normalized);
  if (!match) return null;
  if (!verifyOrgPassword(password, match.passwordHash)) return null;

  return getOrganizationById(match.orgId);
}

export async function setOrganizationVerified(
  orgId: string,
  verified: boolean
): Promise<VerifiedOrganization | null> {
  if (await hasSupabaseCaseTables()) {
    const { data, error } = await supabase
      .from('organizations')
      .update({ verified })
      .eq('id', orgId)
      .select()
      .single();
    if (!error && data) return mapSupabaseOrg(data);
    return null;
  }

  const store = readLocalStore();
  const idx = store.organizations.findIndex((o) => o.id === orgId);
  if (idx === -1) return null;
  const updated = { ...store.organizations[idx], verified };
  store.organizations[idx] = updated;
  writeLocalStore(store);
  return updated;
}

function apply24hEscalation(
  c: SupportCase,
  orgs: VerifiedOrganization[]
): { updated: SupportCase; changed: boolean; addedOffers: CaseOffer[] } {
  if (c.escalatedToTier2 || c.status === 'closed') {
    return { updated: c, changed: false, addedOffers: [] };
  }
  const hasResponse = c.offers.some(
    (o) => o.status === 'offered' || o.status === 'accepted'
  );
  if (hasResponse) return { updated: c, changed: false, addedOffers: [] };

  const ageMs = Date.now() - new Date(c.createdAt).getTime();
  if (ageMs < 24 * 60 * 60 * 1000) {
    return { updated: c, changed: false, addedOffers: [] };
  }

  const tier2Matches = orgs.filter(
    (o) => o.verified && o.escalationTier === 2 && !c.assignedOrgIds.includes(o.id)
  );
  if (tier2Matches.length === 0) {
    return { updated: c, changed: false, addedOffers: [] };
  }

  const now = new Date().toISOString();
  const newOffers: CaseOffer[] = tier2Matches.map((org) => ({
    id: `offer-${c.code}-${org.id}`,
    orgId: org.id,
    orgName: org.name,
    orgRoles: org.roles,
    orgArea: org.area,
    status: 'pending_review',
    message: '',
    revealLevel: 'anonymous',
    contactMethod: 'in_app_chat',
    updatedAt: now,
  }));

  return {
    changed: true,
    addedOffers: newOffers,
    updated: {
      ...c,
      escalatedToTier2: true,
      assignedOrgIds: [...c.assignedOrgIds, ...tier2Matches.map((o) => o.id)],
      offers: [...c.offers, ...newOffers],
      updatedAt: now,
    },
  };
}

async function fetchCasesFromSupabase(): Promise<SupportCase[] | null> {
  if (!(await hasSupabaseCaseTables())) return null;

  const [casesRes, evRes, offersRes, msgsRes] = await Promise.all([
    supabase.from('cases').select('*'),
    supabase.from('case_evidence').select('*'),
    supabase.from('case_offers').select('*'),
    supabase.from('case_messages').select('*'),
  ]);

  if (casesRes.error || !casesRes.data) return null;

  const evidenceList = evRes.data || [];
  const offersList = offersRes.data || [];
  const messagesList = msgsRes.data || [];

  return casesRes.data.map((row) => {
    const code = String(row.code);
    const aiPayload = (row.ai_payload || {}) as AIOrganizationGuidance & {
      lastCheckIn?: { status: 'safe' | 'urgent_help'; at: string };
      writtenInterviews?: WrittenInterview[];
      scheduledInterviews?: ScheduledInterview[];
    };
    return {
      code,
      area: String(row.area || 'Addis Ababa'),
      timeframe: (row.timeframe || 'within_24h') as IncidentTimeframe,
      incidentTimestamp: String(row.incident_timestamp || row.created_at),
      rawStoryRedacted: String(row.raw_story_redacted || ''),
      status: (row.status || 'under_review') as CaseStatus,
      urgency: (row.urgency || 'standard') as UrgencyLevel,
      roles: (row.roles || []) as SupportRole[],
      assignedOrgIds: (row.assigned_org_ids || []) as string[],
      escalatedToTier2: Boolean(row.escalated_to_tier2),
      ai: aiPayload,
      lastCheckIn: aiPayload.lastCheckIn,
      writtenInterviews: Array.isArray(aiPayload.writtenInterviews)
        ? aiPayload.writtenInterviews
        : [],
      scheduledInterviews: Array.isArray(aiPayload.scheduledInterviews)
        ? aiPayload.scheduledInterviews
        : [],
      evidence: evidenceList
        .filter((e) => e.case_code === code)
        .map((e) => ({
          id: String(e.id),
          label: String(e.label),
          kind: e.kind as CaseEvidence['kind'],
          mimeType: String(e.mime_type),
          metadataStripped: Boolean(e.metadata_stripped),
          source: e.source as CaseEvidence['source'],
          dataUrl: e.data_url ? String(e.data_url) : undefined,
          createdAt: String(e.created_at),
        })),
      offers: offersList
        .filter((o) => o.case_code === code)
        .map((o) => ({
          id: String(o.id),
          orgId: String(o.org_id),
          orgName: String(o.org_name),
          orgRoles: (o.org_roles || []) as SupportRole[],
          orgArea: String(o.org_area),
          status: o.status as CaseOffer['status'],
          message: String(o.message || ''),
          revealLevel: (o.reveal_level || 'anonymous') as RevealLevel,
          revealedFirstName: o.revealed_first_name
            ? String(o.revealed_first_name)
            : undefined,
          revealedContact: o.revealed_contact
            ? String(o.revealed_contact)
            : undefined,
          contactMethod: (o.contact_method || 'in_app_chat') as ContactMethod,
          updatedAt: String(o.updated_at),
        })),
      messages: messagesList
        .filter((m) => m.case_code === code)
        .map((m) => ({
          id: String(m.id),
          orgId: String(m.org_id),
          senderRole: m.sender_role as CaseMessage['senderRole'],
          senderLabel: String(m.sender_label),
          body: String(m.body),
          createdAt: String(m.created_at),
        }))
        .sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        ),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  });
}

export async function listAllCases(): Promise<SupportCase[]> {
  const orgs = await listOrganizations();
  const sbCases = await fetchCasesFromSupabase();

  if (sbCases !== null) {
    const processed: SupportCase[] = [];
    for (const c of sbCases) {
      const res = apply24hEscalation(c, orgs);
      if (res.changed) {
        await supabase
          .from('cases')
          .update({
            escalated_to_tier2: true,
            assigned_org_ids: res.updated.assignedOrgIds,
            updated_at: res.updated.updatedAt,
          })
          .eq('code', c.code);
        if (res.addedOffers.length > 0) {
          await supabase.from('case_offers').insert(
            res.addedOffers.map((o) => ({
              id: o.id,
              case_code: c.code,
              org_id: o.orgId,
              org_name: o.orgName,
              org_roles: o.orgRoles,
              org_area: o.orgArea,
              status: o.status,
              message: o.message,
              reveal_level: o.revealLevel,
              contact_method: o.contactMethod,
              updated_at: o.updatedAt,
            }))
          );
        }
      }
      processed.push(res.updated);
    }

    const urgencyWeight = { urgent: 0, rising: 1, standard: 2 };
    return processed.sort((a, b) => {
      const diff = urgencyWeight[a.urgency] - urgencyWeight[b.urgency];
      if (diff !== 0) return diff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }

  const store = readLocalStore();
  let changed = false;
  const processed = store.cases.map((c) => {
    const res = apply24hEscalation(c, store.organizations);
    if (res.changed) changed = true;
    return res.updated;
  });
  if (changed) {
    writeLocalStore({ ...store, cases: processed });
  }

  const urgencyWeight = { urgent: 0, rising: 1, standard: 2 };
  return [...processed].sort((a, b) => {
    const diff = urgencyWeight[a.urgency] - urgencyWeight[b.urgency];
    if (diff !== 0) return diff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function projectCaseForOrganization(
  c: SupportCase,
  org: VerifiedOrganization
) {
  if (!org.verified) return null;
  const orgOffer = c.offers.find((o) => o.orgId === org.id);
  if (orgOffer?.status === 'declined') return null;

  const matchingRoles = c.roles.filter((r) => org.roles.includes(r));
  if (matchingRoles.length === 0 && !c.assignedOrgIds.includes(org.id)) {
    return null;
  }

  const roleSummaryParts = matchingRoles
    .map((r) => c.ai.roleSummaries[r])
    .filter(Boolean);

  const roleSummary =
    roleSummaryParts.length > 0
      ? `${c.ai.redactedSummary} (${roleSummaryParts.join(' · ')})`
      : c.ai.redactedSummary;

  const revealLevel: RevealLevel = orgOffer?.revealLevel || 'anonymous';
  const identityLabel =
    revealLevel === 'full_details'
      ? `Full details shared${orgOffer?.revealedFirstName ? `: ${orgOffer.revealedFirstName}` : ''}`
      : revealLevel === 'first_name'
      ? `First name shared: ${orgOffer?.revealedFirstName || 'Provided'}`
      : 'Anonymous';

  return {
    code: c.code,
    area: c.area,
    timeframe: c.timeframe,
    incidentTimestamp: c.incidentTimestamp,
    status: c.status,
    urgency: c.urgency,
    matchingRoles,
    allRoles: c.roles,
    escalatedToTier2: c.escalatedToTier2,
    roleSummary,
    evidenceCount: c.evidence.length,
    evidenceWindow72h: c.ai.evidenceWindow72h,
    missingDetails: c.ai.missingDetails,
    suggestedQuestions: c.ai.suggestedQuestions,
    recommendedOrgIds: c.ai.recommendedOrgIds,
    offer: orgOffer || null,
    revealLevel,
    identityLabel,
    revealedContact:
      revealLevel === 'full_details'
        ? orgOffer?.revealedContact || 'In-app contact shared'
        : null,
    contactMethod: orgOffer?.contactMethod || 'in_app_chat',
    messages: c.messages.filter((m) => m.orgId === org.id),
    writtenInterviews: (c.writtenInterviews || []).filter(
      (wi) => wi.orgId === org.id
    ),
    scheduledInterviews: (c.scheduledInterviews || []).filter(
      (si) => si.orgId === org.id
    ),
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

export async function getCaseByCode(code: string): Promise<SupportCase | null> {
  const normalized = code.trim().toUpperCase();
  const cases = await listAllCases();
  return cases.find((c) => c.code.toUpperCase() === normalized) || null;
}

export async function createCaseFromStory(input: {
  story: string;
  area?: string;
  timeframe?: IncidentTimeframe;
  evidence?: CaseEvidence[];
}): Promise<SupportCase> {
  const orgs = await listOrganizations();
  const existingCases = await listAllCases();
  const area = input.area?.trim() || 'Unspecified area';
  const timeframe: IncidentTimeframe = input.timeframe || 'within_24h';

  const redactedStory = redactPersonalIdentifiers(input.story.trim());
  const ai = await analyzeStoryWithAI(redactedStory, area, timeframe, orgs);

  let code = generateRandomCaseCode();
  const existingCodes = new Set(existingCases.map((c) => c.code));
  while (existingCodes.has(code)) {
    code = generateRandomCaseCode();
  }

  const now = new Date().toISOString();
  const verifiedMatchingOrgs = orgs.filter(
    (o) =>
      o.verified &&
      (ai.recommendedOrgIds.includes(o.id) ||
        (o.escalationTier === 1 && o.roles.some((r) => ai.roles.includes(r))))
  );

  const assignedOrgs =
    verifiedMatchingOrgs.length > 0
      ? verifiedMatchingOrgs
      : orgs.filter((o) => o.verified && o.escalationTier === 1).slice(0, 2);

  const initialOffers: CaseOffer[] = assignedOrgs.map((org) => ({
    id: `offer-${code}-${org.id}`,
    orgId: org.id,
    orgName: org.name,
    orgRoles: org.roles,
    orgArea: org.area,
    status: 'pending_review',
    message: '',
    revealLevel: 'anonymous',
    contactMethod: 'in_app_chat',
    updatedAt: now,
  }));

  const newCase: SupportCase = {
    code,
    area,
    timeframe,
    incidentTimestamp: now,
    rawStoryRedacted: redactedStory,
    status: 'under_review',
    urgency: ai.urgency,
    roles: ai.roles,
    assignedOrgIds: assignedOrgs.map((o) => o.id),
    escalatedToTier2: false,
    ai,
    evidence: input.evidence || [],
    offers: initialOffers,
    messages: [],
    createdAt: now,
    updatedAt: now,
  };

  if (await hasSupabaseCaseTables()) {
    await supabase.from('cases').insert({
      code: newCase.code,
      area: newCase.area,
      timeframe: newCase.timeframe,
      incident_timestamp: newCase.incidentTimestamp,
      raw_story_redacted: newCase.rawStoryRedacted,
      status: newCase.status,
      urgency: newCase.urgency,
      roles: newCase.roles,
      assigned_org_ids: newCase.assignedOrgIds,
      escalated_to_tier2: newCase.escalatedToTier2,
      ai_payload: newCase.ai,
      created_at: newCase.createdAt,
      updated_at: newCase.updatedAt,
    });
    if (newCase.evidence.length > 0) {
      await supabase.from('case_evidence').insert(
        newCase.evidence.map((e) => ({
          id: e.id,
          case_code: newCase.code,
          label: e.label,
          kind: e.kind,
          mime_type: e.mimeType,
          metadata_stripped: e.metadataStripped,
          source: e.source,
          data_url: e.dataUrl || null,
          created_at: e.createdAt,
        }))
      );
    }
    if (newCase.offers.length > 0) {
      await supabase.from('case_offers').insert(
        newCase.offers.map((o) => ({
          id: o.id,
          case_code: newCase.code,
          org_id: o.orgId,
          org_name: o.orgName,
          org_roles: o.orgRoles,
          org_area: o.orgArea,
          status: o.status,
          message: o.message,
          reveal_level: o.revealLevel,
          contact_method: o.contactMethod,
          updated_at: o.updatedAt,
        }))
      );
    }
    return newCase;
  }

  const store = readLocalStore();
  writeLocalStore({
    ...store,
    cases: [newCase, ...store.cases],
  });
  return newCase;
}

export async function addEvidenceToCase(
  code: string,
  evidenceItems: CaseEvidence[]
): Promise<SupportCase | null> {
  const found = await getCaseByCode(code);
  if (!found) return null;

  const now = new Date().toISOString();
  if (await hasSupabaseCaseTables()) {
    await supabase.from('case_evidence').insert(
      evidenceItems.map((e) => ({
        id: e.id,
        case_code: found.code,
        label: e.label,
        kind: e.kind,
        mime_type: e.mimeType,
        metadata_stripped: e.metadataStripped,
        source: e.source,
        data_url: e.dataUrl || null,
        created_at: e.createdAt,
      }))
    );
    await supabase.from('cases').update({ updated_at: now }).eq('code', found.code);
    return getCaseByCode(found.code);
  }

  const store = readLocalStore();
  const idx = store.cases.findIndex((c) => c.code === found.code);
  if (idx === -1) return null;
  store.cases[idx] = {
    ...store.cases[idx],
    evidence: [...store.cases[idx].evidence, ...evidenceItems],
    updatedAt: now,
  };
  writeLocalStore(store);
  return store.cases[idx];
}

export async function updateCaseStatus(
  code: string,
  status: CaseStatus
): Promise<SupportCase | null> {
  const found = await getCaseByCode(code);
  if (!found) return null;
  const now = new Date().toISOString();

  if (await hasSupabaseCaseTables()) {
    await supabase
      .from('cases')
      .update({ status, updated_at: now })
      .eq('code', found.code);
    return getCaseByCode(found.code);
  }

  const store = readLocalStore();
  const idx = store.cases.findIndex((c) => c.code === found.code);
  if (idx === -1) return null;
  store.cases[idx] = { ...store.cases[idx], status, updatedAt: now };
  writeLocalStore(store);
  return store.cases[idx];
}

export async function recordCaseCheckIn(
  code: string,
  checkInStatus: 'safe' | 'urgent_help'
): Promise<SupportCase | null> {
  const found = await getCaseByCode(code);
  if (!found) return null;
  const now = new Date().toISOString();
  const checkIn = { status: checkInStatus, at: now };
  const nextUrgency: UrgencyLevel =
    checkInStatus === 'urgent_help' ? 'urgent' : found.urgency;

  if (await hasSupabaseCaseTables()) {
    await supabase
      .from('cases')
      .update({
        urgency: nextUrgency,
        ai_payload: buildSupabaseAiPayload({ ...found, lastCheckIn: checkIn }),
        updated_at: now,
      })
      .eq('code', found.code);
    return getCaseByCode(found.code);
  }

  const store = readLocalStore();
  const idx = store.cases.findIndex((c) => c.code === found.code);
  if (idx === -1) return null;
  store.cases[idx] = {
    ...store.cases[idx],
    urgency: nextUrgency,
    lastCheckIn: checkIn,
    updatedAt: now,
  };
  writeLocalStore(store);
  return store.cases[idx];
}

export async function updateOrgOfferOnCase(
  code: string,
  orgId: string,
  patch: {
    action?: 'offer' | 'accept_offer' | 'decline';
    offerMessage?: string;
    revealLevel?: RevealLevel;
    revealedFirstName?: string;
    revealedContact?: string;
    contactMethod?: ContactMethod;
  }
): Promise<SupportCase | null> {
  const [found, orgs] = await Promise.all([getCaseByCode(code), listOrganizations()]);
  if (!found) return null;

  const org = orgs.find((o) => o.id === orgId);
  if (!org || !org.verified) return null;

  const now = new Date().toISOString();
  let nextStatus = found.status;
  const offers = [...found.offers];
  let offerIdx = offers.findIndex((o) => o.orgId === orgId);

  if (offerIdx === -1) {
    offers.push({
      id: `offer-${found.code}-${org.id}`,
      orgId: org.id,
      orgName: org.name,
      orgRoles: org.roles,
      orgArea: org.area,
      status: 'pending_review',
      message: '',
      revealLevel: 'anonymous',
      contactMethod: 'in_app_chat',
      updatedAt: now,
    });
    offerIdx = offers.length - 1;
  }

  const prevOffer = offers[offerIdx];
  let nextOfferStatus = prevOffer.status;
  let nextMessage = patch.offerMessage ?? prevOffer.message;

  if (patch.action === 'offer') {
    nextOfferStatus = 'offered';
    if (!nextMessage) {
      nextMessage = `${org.name} reviewed your summary and is ready to help.`;
    }
  } else if (patch.action === 'accept_offer') {
    nextOfferStatus = 'accepted';
    if (nextStatus === 'submitted' || nextStatus === 'under_review') {
      nextStatus = 'accepted';
    }
  } else if (patch.action === 'decline') {
    nextOfferStatus = 'declined';
  }

  const nextRevealLevel: RevealLevel = patch.revealLevel ?? prevOffer.revealLevel;
  const nextOffer: CaseOffer = {
    ...prevOffer,
    status: nextOfferStatus,
    message: nextMessage,
    revealLevel: nextRevealLevel,
    revealedFirstName:
      nextRevealLevel === 'anonymous'
        ? undefined
        : patch.revealedFirstName ?? prevOffer.revealedFirstName,
    revealedContact:
      nextRevealLevel === 'full_details'
        ? patch.revealedContact ?? prevOffer.revealedContact
        : undefined,
    contactMethod: patch.contactMethod ?? prevOffer.contactMethod,
    updatedAt: now,
  };
  offers[offerIdx] = nextOffer;

  if (await hasSupabaseCaseTables()) {
    await supabase.from('case_offers').upsert({
      id: nextOffer.id,
      case_code: found.code,
      org_id: nextOffer.orgId,
      org_name: nextOffer.orgName,
      org_roles: nextOffer.orgRoles,
      org_area: nextOffer.orgArea,
      status: nextOffer.status,
      message: nextOffer.message,
      reveal_level: nextOffer.revealLevel,
      revealed_first_name: nextOffer.revealedFirstName || null,
      revealed_contact: nextOffer.revealedContact || null,
      contact_method: nextOffer.contactMethod,
      updated_at: nextOffer.updatedAt,
    });
    await supabase
      .from('cases')
      .update({ status: nextStatus, updated_at: now })
      .eq('code', found.code);
    return getCaseByCode(found.code);
  }

  const store = readLocalStore();
  const idx = store.cases.findIndex((c) => c.code === found.code);
  if (idx === -1) return null;
  store.cases[idx] = {
    ...store.cases[idx],
    status: nextStatus,
    offers,
    updatedAt: now,
  };
  writeLocalStore(store);
  return store.cases[idx];
}

function buildSupabaseAiPayload(c: SupportCase) {
  return {
    ...c.ai,
    lastCheckIn: c.lastCheckIn,
    writtenInterviews: c.writtenInterviews || [],
    scheduledInterviews: c.scheduledInterviews || [],
  };
}

async function persistCaseInterviews(
  found: SupportCase,
  writtenInterviews: WrittenInterview[],
  scheduledInterviews: ScheduledInterview[],
  nextStatus?: CaseStatus
): Promise<SupportCase | null> {
  const now = new Date().toISOString();
  const statusToSave = nextStatus || found.status;
  const nextCase: SupportCase = {
    ...found,
    status: statusToSave,
    writtenInterviews,
    scheduledInterviews,
    updatedAt: now,
  };

  if (await hasSupabaseCaseTables()) {
    await supabase
      .from('cases')
      .update({
        status: statusToSave,
        ai_payload: buildSupabaseAiPayload(nextCase),
        updated_at: now,
      })
      .eq('code', found.code);
    return getCaseByCode(found.code);
  }

  const store = readLocalStore();
  const idx = store.cases.findIndex((c) => c.code === found.code);
  if (idx === -1) return null;
  store.cases[idx] = {
    ...store.cases[idx],
    status: statusToSave,
    writtenInterviews,
    scheduledInterviews,
    updatedAt: now,
  };
  writeLocalStore(store);
  return store.cases[idx];
}

export async function createWrittenInterviewRequest(
  code: string,
  orgId: string,
  input: { title?: string; introNote?: string; questions: string[] }
): Promise<SupportCase | null> {
  const [found, orgs] = await Promise.all([getCaseByCode(code), listOrganizations()]);
  if (!found) return null;
  const org = orgs.find((o) => o.id === orgId && o.verified);
  if (!org) return null;

  const cleanQuestions = input.questions
    .map((q) => q.trim())
    .filter((q) => q.length > 0)
    .slice(0, 10);
  if (cleanQuestions.length === 0) return null;

  const now = new Date().toISOString();
  const interview: WrittenInterview = {
    id: `wi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orgId: org.id,
    orgName: org.name,
    title: input.title?.trim() || 'Additional Information Request',
    introNote:
      input.introNote?.trim() ||
      'Please answer only what feels safe for you to share. Your identity stays protected under your case code.',
    status: 'awaiting_reporter',
    items: cleanQuestions.map((q, idx) => ({
      id: `q-${idx + 1}-${Date.now().toString(36)}`,
      question: q,
    })),
    createdAt: now,
  };

  const nextWritten = [...(found.writtenInterviews || []), interview];
  return persistCaseInterviews(found, nextWritten, found.scheduledInterviews || []);
}

export async function answerWrittenInterview(
  code: string,
  interviewId: string,
  answers: Array<{ itemId: string; answer: string }>
): Promise<SupportCase | null> {
  const found = await getCaseByCode(code);
  if (!found) return null;

  const list = [...(found.writtenInterviews || [])];
  const idx = list.findIndex((wi) => wi.id === interviewId);
  if (idx === -1) return null;

  const now = new Date().toISOString();
  const answerMap = new Map(
    answers.map((a) => [a.itemId, a.answer.trim()])
  );

  const prev = list[idx];
  const updatedItems = prev.items.map((item) => {
    const resp = answerMap.get(item.id);
    if (resp && resp.length > 0) {
      return { ...item, answer: resp, answeredAt: now };
    }
    return item;
  });

  list[idx] = {
    ...prev,
    status: 'answered',
    items: updatedItems,
    answeredAt: now,
  };

  return persistCaseInterviews(found, list, found.scheduledInterviews || []);
}

export async function reviewWrittenInterview(
  code: string,
  orgId: string,
  interviewId: string,
  reviewNote?: string
): Promise<SupportCase | null> {
  const found = await getCaseByCode(code);
  if (!found) return null;

  const list = [...(found.writtenInterviews || [])];
  const idx = list.findIndex((wi) => wi.id === interviewId && wi.orgId === orgId);
  if (idx === -1) return null;

  const now = new Date().toISOString();
  list[idx] = {
    ...list[idx],
    status: 'reviewed',
    reviewNote: reviewNote?.trim() || list[idx].reviewNote,
    reviewedAt: now,
  };

  return persistCaseInterviews(found, list, found.scheduledInterviews || []);
}

export async function sendScheduledInterviewInvite(
  code: string,
  orgId: string,
  input: {
    purpose: string;
    channel: InterviewChannel;
    slotLabels: string[];
  }
): Promise<SupportCase | null> {
  const [found, orgs] = await Promise.all([getCaseByCode(code), listOrganizations()]);
  if (!found) return null;
  const org = orgs.find((o) => o.id === orgId && o.verified);
  if (!org) return null;

  const cleanSlots = input.slotLabels
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .slice(0, 6);
  if (!input.purpose.trim() || cleanSlots.length === 0) return null;

  const now = new Date().toISOString();
  const invite: ScheduledInterview = {
    id: `si-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orgId: org.id,
    orgName: org.name,
    purpose: input.purpose.trim(),
    channel: input.channel,
    status: 'invited',
    offeredSlots: cleanSlots.map((label, idx) => ({
      id: `slot-${idx + 1}-${Date.now().toString(36)}`,
      label,
    })),
    createdAt: now,
  };

  const nextScheduled = [...(found.scheduledInterviews || []), invite];
  return persistCaseInterviews(found, found.writtenInterviews || [], nextScheduled);
}

export async function respondToScheduledInterview(
  code: string,
  interviewId: string,
  input: { decision: 'confirm' | 'decline'; slotId?: string; reporterNote?: string }
): Promise<SupportCase | null> {
  const found = await getCaseByCode(code);
  if (!found) return null;

  const list = [...(found.scheduledInterviews || [])];
  const idx = list.findIndex((si) => si.id === interviewId);
  if (idx === -1) return null;

  const prev = list[idx];
  const now = new Date().toISOString();

  if (input.decision === 'decline') {
    list[idx] = {
      ...prev,
      status: 'declined',
      reporterNote: input.reporterNote?.trim() || undefined,
    };
    return persistCaseInterviews(found, found.writtenInterviews || [], list);
  }

  const chosen = prev.offeredSlots.find((s) => s.id === input.slotId);
  if (!chosen) return null;

  const confCode = `APT-${found.code.replace('ALW-', '')}-${Math.floor(100 + Math.random() * 900)}`;
  list[idx] = {
    ...prev,
    status: 'confirmed',
    selectedSlot: chosen,
    confirmationCode: confCode,
    reporterNote: input.reporterNote?.trim() || undefined,
    confirmedAt: now,
  };

  const nextCaseStatus: CaseStatus =
    found.status === 'submitted' || found.status === 'under_review'
      ? 'accepted'
      : found.status;

  return persistCaseInterviews(
    found,
    found.writtenInterviews || [],
    list,
    nextCaseStatus
  );
}

export async function completeScheduledInterview(
  code: string,
  orgId: string,
  interviewId: string,
  input: { investigatorNotes: string; outcomeSummary: string }
): Promise<SupportCase | null> {
  const found = await getCaseByCode(code);
  if (!found) return null;

  const list = [...(found.scheduledInterviews || [])];
  const idx = list.findIndex((si) => si.id === interviewId && si.orgId === orgId);
  if (idx === -1) return null;

  const now = new Date().toISOString();
  list[idx] = {
    ...list[idx],
    status: 'completed',
    investigatorNotes: input.investigatorNotes.trim(),
    outcomeSummary: input.outcomeSummary.trim(),
    completedAt: now,
  };

  const nextCaseStatus: CaseStatus =
    found.status === 'submitted' ||
    found.status === 'under_review' ||
    found.status === 'accepted'
      ? 'contact_made'
      : found.status;

  return persistCaseInterviews(
    found,
    found.writtenInterviews || [],
    list,
    nextCaseStatus
  );
}

export async function addMessageToCase(
  code: string,
  input: {
    orgId: string;
    senderRole: 'survivor' | 'organization';
    body: string;
  }
): Promise<SupportCase | null> {
  const [found, orgs] = await Promise.all([getCaseByCode(code), listOrganizations()]);
  if (!found) return null;

  const org = orgs.find((o) => o.id === input.orgId);
  if (!org || !org.verified) return null;

  const orgOffer = found.offers.find((o) => o.orgId === input.orgId);
  let senderLabel = `${org.name} Caseworker`;
  if (input.senderRole === 'survivor') {
    if (orgOffer?.revealLevel === 'first_name' && orgOffer.revealedFirstName) {
      senderLabel = `You (${orgOffer.revealedFirstName})`;
    } else if (orgOffer?.revealLevel === 'full_details') {
      senderLabel = `You (${orgOffer.revealedFirstName || 'Details Shared'})`;
    } else {
      senderLabel = 'You (Anonymous)';
    }
  }

  const now = new Date().toISOString();
  const msg: CaseMessage = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orgId: input.orgId,
    senderRole: input.senderRole,
    senderLabel,
    body: input.body.trim(),
    createdAt: now,
  };

  if (await hasSupabaseCaseTables()) {
    await supabase.from('case_messages').insert({
      id: msg.id,
      case_code: found.code,
      org_id: msg.orgId,
      sender_role: msg.senderRole,
      sender_label: msg.senderLabel,
      body: msg.body,
      created_at: msg.createdAt,
    });
    await supabase.from('cases').update({ updated_at: now }).eq('code', found.code);
    return getCaseByCode(found.code);
  }

  const store = readLocalStore();
  const idx = store.cases.findIndex((c) => c.code === found.code);
  if (idx === -1) return null;
  store.cases[idx] = {
    ...store.cases[idx],
    messages: [...store.cases[idx].messages, msg],
    updatedAt: now,
  };
  writeLocalStore(store);
  return store.cases[idx];
}
