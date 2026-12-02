import type { CitizenProfile, DataField, LinkedRegistry, Vendor } from '../types/identity';

/**
 * Known citizen directory (masked display metadata only; raw records stay
 * at authoritative registries and are never persisted by VeriGate).
 */
export const KNOWN_CITIZENS: CitizenProfile[] = [
  {
    id: 'CIT-890712-4084',
    fullName: 'John Doe',
    nationalIdMasked: '890712****084',
    emailMasked: 'j***.d**@verigate.io',
    phoneMasked: '+27 ** *** 5084',
  },
];

export const DEFAULT_VENDORS: Vendor[] = [
  { id: 'v-primehire', name: 'PrimeHire Recruiters', category: 'EMPLOYER', trustScore: 92, verified: true },
  { id: 'v-metrohosp', name: 'Metro General Hospital', category: 'HOSPITAL', trustScore: 98, verified: true },
  { id: 'v-capitalbk', name: 'Capital Trust Bank', category: 'FINANCIAL', trustScore: 95, verified: true },
  { id: 'v-securedrv', name: 'SecureDrive Insurance', category: 'OTHER', trustScore: 89, verified: false },
];

export const DEFAULT_REGISTRIES: LinkedRegistry[] = [
  { id: 'home-affairs', name: 'Department of Home Affairs', status: 'CONNECTED', lastSync: '2026-07-02 08:30', category: 'GOVERNMENT', logoType: 'gov' },
  { id: 'saps', name: 'South African Police Service', status: 'CONNECTED', lastSync: '2026-07-01 14:15', category: 'GOVERNMENT', logoType: 'shield' },
  { id: 'uct', name: 'Department of Higher Education (UCT)', status: 'CONNECTED', lastSync: '2026-06-28 10:00', category: 'EDUCATION', logoType: 'edu' },
  { id: 'fnb', name: 'Financial Bureau Registry (FNB)', status: 'CONNECTED', lastSync: '2026-07-02 11:20', category: 'FINANCE', logoType: 'bank' },
  { id: 'dmv', name: 'Road Traffic Management (DMV)', status: 'CONNECTED', lastSync: '2026-06-30 09:45', category: 'GOVERNMENT', logoType: 'car' },
];

/**
 * Non-PII attribute metadata catalog describing scopes available from each
 * authoritative registry. Masked values are placeholders for UI labels and
 * are resolved dynamically via registry adapters during active streams.
 */
export const DATA_FIELD_CATALOG: DataField[] = [
  // Government (Home Affairs)
  { id: 'fullName', label: 'Full Legal Name', category: 'PERSONAL', registryId: 'home-affairs', sensitive: false, description: 'Citizen full first names and surname', valueMasked: 'John Doe' },
  { id: 'nationalId', label: 'National ID Number', category: 'PERSONAL', registryId: 'home-affairs', sensitive: true, description: '13-digit government birth registry index', valueMasked: '890712****084' },
  { id: 'dateOfBirth', label: 'Date of Birth', category: 'PERSONAL', registryId: 'home-affairs', sensitive: false, description: 'Registered date of birth', valueMasked: '1989-07-12' },
  { id: 'citizenStatus', label: 'Citizenship Status', category: 'GOVERNMENT', registryId: 'home-affairs', sensitive: false, description: 'Legal status of residency/citizenship', valueMasked: 'Active Citizen' },

  // Education
  { id: 'degreeTitle', label: 'Degree Title', category: 'EDUCATION', registryId: 'uct', sensitive: false, description: 'Highest completed academic title', valueMasked: 'BSc in Computer Science' },
  { id: 'institution', label: 'Academic Institution', category: 'EDUCATION', registryId: 'uct', sensitive: false, description: 'University or college conferring degree', valueMasked: 'University of Cape Town (UCT)' },
  { id: 'graduationYear', label: 'Graduation Year', category: 'EDUCATION', registryId: 'uct', sensitive: false, description: 'Year degree was officially conferred', valueMasked: '2011' },
  { id: 'academicTranscript', label: 'Academic Transcript', category: 'EDUCATION', registryId: 'uct', sensitive: true, description: 'Course details, credit scores, and grades', valueMasked: 'GPA 3.8 / 4.0 - Major in Cryptography (Verified)' },

  // SAPS Background Check
  { id: 'criminalBackground', label: 'SAPS Background Check', category: 'GOVERNMENT', registryId: 'saps', sensitive: true, description: 'Official criminal record clearing status', valueMasked: 'Verified CLEAR - No Records' },
  { id: 'sapsCaseHistory', label: 'Detailed Case History', category: 'GOVERNMENT', registryId: 'saps', sensitive: true, description: 'List of all arrests, charges, and pending cases', valueMasked: 'None (No active case files)' },

  // Bank (Financial Registry)
  { id: 'creditScore', label: 'Credit Bureau Score', category: 'FINANCE', registryId: 'fnb', sensitive: true, description: 'Bureau score rating financial reliability', valueMasked: '742 (Excellent credit risk)' },
  { id: 'employmentStatus', label: 'Verified Income Status', category: 'FINANCE', registryId: 'fnb', sensitive: false, description: 'Bank verified employment and salary streams', valueMasked: 'Employed - Verified Salary Inflows' },
  { id: 'monthlySalaryRange', label: 'Exact Monthly Income', category: 'FINANCE', registryId: 'fnb', sensitive: true, description: 'Direct salary deposit totals', valueMasked: 'R45,000 - R60,000 range' },

  // DMV (Driver Registry)
  { id: 'licenseNumber', label: 'Driver License Number', category: 'GOVERNMENT', registryId: 'dmv', sensitive: true, description: 'License permission registration number', valueMasked: 'DL-9938827-A' },
  { id: 'licenseClass', label: 'License Code Class', category: 'GOVERNMENT', registryId: 'dmv', sensitive: false, description: 'Vehicle classes allowed to operate', valueMasked: 'Code EB (Light Motor Vehicle)' },
  { id: 'licenseExpiry', label: 'License Validity Status', category: 'GOVERNMENT', registryId: 'dmv', sensitive: false, description: 'Expiration date of physical card', valueMasked: 'Active (Expires 2029-10-15)' },
];
