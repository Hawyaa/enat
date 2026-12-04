export type SupportRole = 'medical' | 'legal' | 'counseling' | 'shelter';

export type UrgencyLevel = 'urgent' | 'rising' | 'standard';

export type CaseStatus =
  | 'submitted'
  | 'under_review'
  | 'accepted'
  | 'contact_made'
  | 'service_given'
  | 'closed';

export type RevealLevel = 'anonymous' | 'first_name' | 'full_details';

export type ContactMethod = 'in_app_chat' | 'safe_call' | 'clinic_visit';

export type IncidentTimeframe =
  | 'within_24h'
  | 'within_72h'
  | 'earlier_week'
  | 'ongoing';

export interface VerifiedOrganization {
  id: string;
  name: string;
  email?: string;
  roles: SupportRole[];
  area: string;
  verified: boolean;
  escalationTier: 1 | 2;
  description: string;
}

export interface CaseEvidence {
  id: string;
  label: string;
  kind: 'audio' | 'image' | 'document';
  mimeType: string;
  metadataStripped: boolean;
  source: 'report' | 'sos' | 'followup';
  dataUrl?: string;
  createdAt: string;
}

export interface CaseOffer {
  id: string;
  orgId: string;
  orgName: string;
  orgRoles: SupportRole[];
  orgArea: string;
  status: 'pending_review' | 'offered' | 'accepted' | 'declined';
  message: string;
  revealLevel: RevealLevel;
  revealedFirstName?: string;
  revealedContact?: string;
  contactMethod: ContactMethod;
  updatedAt: string;
}

export interface CaseMessage {
  id: string;
  orgId: string;
  senderRole: 'survivor' | 'organization';
  senderLabel: string;
  body: string;
  createdAt: string;
}

export interface AIOrganizationGuidance {
  detectedLanguage: 'en' | 'am' | 'om';
  redactedSummary: string;
  roleSummaries: Partial<Record<SupportRole, string>>;
  roles: SupportRole[];
  urgency: UrgencyLevel;
  evidenceWindow72h: boolean;
  missingDetails: string[];
  suggestedQuestions: string[];
  nextOneStep: string;
  whatToExpect: string;
  recommendedOrgIds: string[];
  handoverToHuman: boolean;
}

export interface SupportCase {
  code: string;
  area: string;
  timeframe: IncidentTimeframe;
  incidentTimestamp: string;
  rawStoryRedacted: string;
  status: CaseStatus;
  urgency: UrgencyLevel;
  roles: SupportRole[];
  assignedOrgIds: string[];
  escalatedToTier2: boolean;
  ai: AIOrganizationGuidance;
  evidence: CaseEvidence[];
  offers: CaseOffer[];
  messages: CaseMessage[];
  lastCheckIn?: {
    status: 'safe' | 'urgent_help';
    at: string;
  };
  createdAt: string;
  updatedAt: string;
}
