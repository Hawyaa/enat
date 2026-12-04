export type ResourceCategory =
  | 'psychological'
  | 'medical'
  | 'legal'
  | 'shelter'
  | 'social'
  | 'government';

export interface SupportResource {
  id: string;
  organizationName: string;
  category: ResourceCategory;
  contactInfo: string;
  location: string;
  confidentialLocation: boolean;
  eligibility: string;
  services: string[];
  sourceOfInfo: string;
  lastVerifiedDate: string;
  verified: boolean;
  embedding?: number[];
  updatedAt: string;
}

export const RESOURCE_CATEGORY_LABELS: Record<ResourceCategory, string> = {
  psychological: 'Psychological & Counseling',
  medical: 'Medical & Healthcare',
  legal: 'Legal Aid & Protection',
  shelter: 'Shelter & Basic Needs',
  social: 'Social, Community & Rehab',
  government: 'Government & Hotlines',
};
