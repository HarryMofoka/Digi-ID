export type ConsentStatus = 'PENDING' | 'APPROVED' | 'DENIED' | 'EXPIRED';

export type VendorCategory = 'EMPLOYER' | 'HOSPITAL' | 'FINANCIAL' | 'GOVERNMENT' | 'OTHER';

export type SecurityAction = 
  | 'AUTHENTICATED' 
  | 'REQUEST_RECEIVED' 
  | 'CONSENT_GRANTED' 
  | 'CONSENT_DENIED' 
  | 'DATA_STREAMED' 
  | 'SESSION_TIMEOUT';

export interface CitizenProfile {
  id: string;
  fullName: string;
  nationalIdMasked: string;
  emailMasked: string;
  phoneMasked: string;
}

export interface Vendor {
  id: string;
  name: string;
  logoUrl?: string;
  category: VendorCategory;
  trustScore: number; // 0 to 100 representing safety/integrity rating
  verified: boolean;
}

export interface DataField {
  id: string;
  label: string;
  category: 'PERSONAL' | 'HEALTH' | 'FINANCE' | 'EDUCATION' | 'GOVERNMENT';
  sensitive: boolean;
  description: string;
  valueMasked: string; // Display-friendly, secure masked value (never the raw data)
}

export interface ConsentScope {
  reason: string;
  durationMinutes: number;
  fields: string[]; // List of DataField IDs
}

export interface AiPrivacyAnalysis {
  riskScore: number; // 0 to 100 rating of request data footprint
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  warnings: string[]; // Specific overreach alerts
  recommendations: string[]; // Rationale for minimizing fields
  minimizedFields: string[]; // Recommended field IDs to exclude/mask
}

export interface ConsentRequest {
  id: string;
  citizenId: string;
  vendor: Vendor;
  scope: ConsentScope;
  status: ConsentStatus;
  requestedAt: string;
  expiresAt: string;
  respondedAt?: string;
  aiAnalysis: AiPrivacyAnalysis;
  txHash?: string; // Immutable receipt verification hash
}

export interface SecurityLog {
  id: string;
  timestamp: string;
  action: SecurityAction;
  details: string;
  hash: string; // Cryptographic hash simulating a secure audit ledger block
  ipAddress?: string;
}

export interface LinkedRegistry {
  id: string;
  name: string;
  status: 'CONNECTED' | 'DISCONNECTED';
  lastSync: string;
  category: 'HEALTH' | 'EDUCATION' | 'FINANCE' | 'GOVERNMENT';
  logoType: string;
}
