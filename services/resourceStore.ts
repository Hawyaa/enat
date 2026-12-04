import fs from 'fs';
import path from 'path';
import { ResourceCategory, SupportResource } from '@/lib/resourceTypes';
import { supabase } from '@/services/supabase';
import { geminiEmbedText } from '@/services/gemini';

export const SEEDED_SUPPORT_RESOURCES: SupportResource[] = [
  {
    id: 'res-awsad-shelter',
    organizationName: 'AWSAD (Association for Women’s Sanctuary and Development)',
    category: 'shelter',
    contactInfo: 'Intake via verified Alewlsh case portal or Women & Children Helpline 7755',
    location: 'Addis Ababa (Confidential shelter location protected for survivor safety)',
    confidentialLocation: true,
    eligibility: 'Women and girls escaping violence, including mothers with children.',
    services: [
      'Temporary safe shelter',
      'Food, clothing, and basic necessities',
      'Psychosocial counseling',
      'Vocational & life-skills rehabilitation',
    ],
    sourceOfInfo: 'AWSAD Official Program Directory & Alewlsh Partner Registry',
    lastVerifiedDate: '2026-11-15',
    verified: true,
    updatedAt: '2026-11-15T00:00:00.000Z',
  },
  {
    id: 'res-ewla-legal',
    organizationName: 'EWLA (Ethiopian Women Lawyers Association)',
    category: 'legal',
    contactInfo: 'Hotline / Addis Ababa Main Office intake (verified legal aid desk)',
    location: 'Kirkos Sub-city, Addis Ababa (and regional branches)',
    confidentialLocation: false,
    eligibility: 'Women seeking free legal guidance, protection orders, or court accompaniment.',
    services: [
      'Free legal counseling and rights information',
      'Protection order and family law assistance',
      'Legal representation referrals',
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
    eligibility: 'Survivors needing urgent or follow-up medical, reproductive, or 72-hour forensic care.',
    services: [
      'Emergency medical examination & treatment',
      '72-hour post-exposure prophylaxis (PEP) & emergency contraception',
      'Confidential medical documentation',
      'Integrated social worker & psychological first aid',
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
    eligibility: 'Open to any survivor experiencing trauma, severe anxiety, or emotional crisis.',
    services: [
      'Licensed clinical psychologists & psychiatrists',
      'Trauma-informed counseling',
      'Crisis psychiatric intervention',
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
    contactInfo: 'Verified counseling & community support intake via Alewlsh',
    location: 'Yeka & Bole, Addis Ababa',
    confidentialLocation: false,
    eligibility: 'Women and young women seeking peer support, recovery workshops, or referrals.',
    services: [
      'Trauma-informed peer & individual counseling',
      'Community reintegration & educational referrals',
      'Employment & skills linkage',
    ],
    sourceOfInfo: 'Alewlsh Verified Partner Network',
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
    eligibility: 'All residents in Ethiopia needing emergency police dispatch or government social protection.',
    services: [
      '24/7 Emergency Police Dispatch (991)',
      'Toll-Free Women & Children Protection Helpline (7755)',
      'Government social assistance & One-Stop referral',
    ],
    sourceOfInfo: 'Federal Democratic Republic of Ethiopia Public Emergency Directory',
    lastVerifiedDate: '2026-11-15',
    verified: true,
    updatedAt: '2026-11-15T00:00:00.000Z',
  },
];

const DATA_DIR = path.join(process.cwd(), '.data');
const RES_FILE = path.join(DATA_DIR, 'alewlsh-resources.json');

function readLocalResources(): SupportResource[] {
  try {
    if (!fs.existsSync(RES_FILE)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(
        RES_FILE,
        JSON.stringify(SEEDED_SUPPORT_RESOURCES, null, 2),
        'utf8'
      );
      return SEEDED_SUPPORT_RESOURCES;
    }
    const parsed = JSON.parse(fs.readFileSync(RES_FILE, 'utf8'));
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : SEEDED_SUPPORT_RESOURCES;
  } catch {
    return SEEDED_SUPPORT_RESOURCES;
  }
}

function writeLocalResources(items: SupportResource[]): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(RES_FILE, JSON.stringify(items, null, 2), 'utf8');
}

async function hasSupabaseResourceTable(): Promise<boolean> {
  try {
    const { error } = await supabase.from('support_resources').select('id').limit(1);
    return !error;
  } catch {
    return false;
  }
}

export function buildResourceDocumentText(r: SupportResource): string {
  return [
    r.organizationName,
    r.category,
    r.services.join(', '),
    r.eligibility,
    r.confidentialLocation ? 'Confidential safe location' : r.location,
  ].join(' | ');
}

export function sanitizeResourceForPublic(r: SupportResource): SupportResource {
  const { embedding: _emb, ...rest } = r;
  void _emb;
  if (rest.confidentialLocation) {
    return {
      ...rest,
      location: 'Confidential safe location (shared privately only after verified intake)',
    };
  }
  return rest;
}

export async function listSupportResources(options?: {
  includeUnverified?: boolean;
}): Promise<SupportResource[]> {
  let items: SupportResource[];

  if (await hasSupabaseResourceTable()) {
    const { data, error } = await supabase.from('support_resources').select('*');
    if (!error && data) {
      if (data.length === 0) {
        await supabase.from('support_resources').insert(
          SEEDED_SUPPORT_RESOURCES.map((r) => ({
            id: r.id,
            organization_name: r.organizationName,
            category: r.category,
            contact_info: r.contactInfo,
            location: r.location,
            confidential_location: r.confidentialLocation,
            eligibility: r.eligibility,
            services: r.services,
            source_of_info: r.sourceOfInfo,
            last_verified_date: r.lastVerifiedDate,
            verified: r.verified,
            updated_at: r.updatedAt,
          }))
        );
        items = SEEDED_SUPPORT_RESOURCES;
      } else {
        items = data.map((row) => ({
          id: String(row.id),
          organizationName: String(row.organization_name),
          category: row.category as ResourceCategory,
          contactInfo: String(row.contact_info),
          location: String(row.location),
          confidentialLocation: Boolean(row.confidential_location),
          eligibility: String(row.eligibility || ''),
          services: Array.isArray(row.services) ? row.services : [],
          sourceOfInfo: String(row.source_of_info),
          lastVerifiedDate: String(row.last_verified_date),
          verified: Boolean(row.verified),
          embedding: Array.isArray(row.embedding) ? row.embedding : undefined,
          updatedAt: String(row.updated_at),
        }));
      }
    } else {
      items = readLocalResources();
    }
  } else {
    items = readLocalResources();
  }

  return options?.includeUnverified ? items : items.filter((r) => r.verified);
}

export async function createSupportResource(input: {
  organizationName: string;
  category: ResourceCategory;
  contactInfo: string;
  location: string;
  confidentialLocation?: boolean;
  eligibility: string;
  services: string[];
  sourceOfInfo: string;
  verified?: boolean;
}): Promise<SupportResource> {
  const now = new Date().toISOString();
  const resource: SupportResource = {
    id: `res-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    organizationName: input.organizationName.trim(),
    category: input.category,
    contactInfo: input.contactInfo.trim(),
    location: input.location.trim(),
    confidentialLocation:
      input.confidentialLocation ?? input.category === 'shelter',
    eligibility: input.eligibility.trim(),
    services: input.services.map((s) => s.trim()).filter(Boolean),
    sourceOfInfo: input.sourceOfInfo.trim(),
    lastVerifiedDate: now.slice(0, 10),
    verified: Boolean(input.verified),
    updatedAt: now,
  };

  const embedding = await geminiEmbedText(buildResourceDocumentText(resource));
  if (embedding) {
    resource.embedding = embedding;
  }

  if (await hasSupabaseResourceTable()) {
    await supabase.from('support_resources').insert({
      id: resource.id,
      organization_name: resource.organizationName,
      category: resource.category,
      contact_info: resource.contactInfo,
      location: resource.location,
      confidential_location: resource.confidentialLocation,
      eligibility: resource.eligibility,
      services: resource.services,
      source_of_info: resource.sourceOfInfo,
      last_verified_date: resource.lastVerifiedDate,
      verified: resource.verified,
      embedding: resource.embedding || null,
      updated_at: resource.updatedAt,
    });
    return resource;
  }

  const all = readLocalResources();
  writeLocalResources([resource, ...all]);
  return resource;
}

export async function updateSupportResource(
  id: string,
  patch: Partial<Omit<SupportResource, 'id' | 'updatedAt'>>
): Promise<SupportResource | null> {
  const all = await listSupportResources({ includeUnverified: true });
  const existing = all.find((r) => r.id === id);
  if (!existing) return null;

  const now = new Date().toISOString();
  const updated: SupportResource = {
    ...existing,
    ...patch,
    lastVerifiedDate:
      patch.verified === true
        ? now.slice(0, 10)
        : patch.lastVerifiedDate ?? existing.lastVerifiedDate,
    updatedAt: now,
  };

  const embedding = await geminiEmbedText(buildResourceDocumentText(updated));
  if (embedding) {
    updated.embedding = embedding;
  }

  if (await hasSupabaseResourceTable()) {
    await supabase
      .from('support_resources')
      .update({
        organization_name: updated.organizationName,
        category: updated.category,
        contact_info: updated.contactInfo,
        location: updated.location,
        confidential_location: updated.confidentialLocation,
        eligibility: updated.eligibility,
        services: updated.services,
        source_of_info: updated.sourceOfInfo,
        last_verified_date: updated.lastVerifiedDate,
        verified: updated.verified,
        embedding: updated.embedding || null,
        updated_at: updated.updatedAt,
      })
      .eq('id', id);
    return updated;
  }

  const local = readLocalResources();
  const idx = local.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  local[idx] = updated;
  writeLocalResources(local);
  return updated;
}

export async function deleteSupportResource(id: string): Promise<boolean> {
  if (await hasSupabaseResourceTable()) {
    const { error } = await supabase.from('support_resources').delete().eq('id', id);
    return !error;
  }

  const local = readLocalResources();
  const next = local.filter((r) => r.id !== id);
  if (next.length === local.length) return false;
  writeLocalResources(next);
  return true;
}

export async function saveResourceEmbeddings(
  updates: Array<{ id: string; embedding: number[] }>
): Promise<void> {
  if (updates.length === 0) return;

  if (await hasSupabaseResourceTable()) {
    for (const u of updates) {
      await supabase
        .from('support_resources')
        .update({ embedding: u.embedding })
        .eq('id', u.id);
    }
    return;
  }

  const local = readLocalResources();
  const map = new Map(updates.map((u) => [u.id, u.embedding]));
  const next = local.map((r) => (map.has(r.id) ? { ...r, embedding: map.get(r.id) } : r));
  writeLocalResources(next);
}
