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
  /** Identifier of the authoritative LinkedRegistry that serves this field. */
  registryId: string;
  sensitive: boolean;
  description: string;
  valueMasked: string; // Display-friendly, secure masked value (never the raw data)
}

export interface StreamedAttributeValue {
  fieldId: string;
  label: string;
  category: DataField['category'];
  valueMasked: string;
  registryId: string;
  signature: string;
  verifiedAt: string;
}

export interface ActiveDataStream {
  requestId: string;
  vendorId?: string;
  vendorName: string;
  fields: string[];
  expiresAt: string;
  streamToken?: string;
}

export interface WalletActionResult {
  ok: boolean;
  error?: string;
  streamToken?: string;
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
  prevHash?: string;
  hash: string; // Real SHA-256 hash chaining each audit ledger block
  ipAddress?: string;
}

export interface ConsentReceipt {
  id: string;
  requestId: string;
  decision: 'APPROVED' | 'DENIED';
  txHash: string;
  respondedAt: string;
  assertionType?: string;
}

export interface LinkedRegistry {
  id: string;
  name: string;
  status: 'CONNECTED' | 'DISCONNECTED';
  lastSync: string;
  category: 'HEALTH' | 'EDUCATION' | 'FINANCE' | 'GOVERNMENT';
  logoType: string;
}
