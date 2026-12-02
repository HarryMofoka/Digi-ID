'use client';

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  CitizenProfile,
  Vendor,
  DataField,
  ConsentRequest,
  SecurityLog,
  LinkedRegistry,
  ConsentScope,
  AiPrivacyAnalysis,
  SecurityAction,
  ActiveDataStream,
  WalletActionResult,
} from '../types/identity';

interface WalletContextType {
  citizen: CitizenProfile;
  knownCitizens: CitizenProfile[];
  registries: LinkedRegistry[];
  requests: ConsentRequest[];
  logs: SecurityLog[];
  availableFields: DataField[];
  activeStreams: ActiveDataStream[];
  addConsentRequest: (vendor: Vendor, scope: ConsentScope, citizenId?: string) => WalletActionResult;
  approveRequest: (requestId: string, minimizedFields?: string[]) => WalletActionResult;
  denyRequest: (requestId: string) => void;
  clearExpiredRequests: () => void;
  logEvent: (action: SecurityAction, details: string) => void;
  toggleRegistry: (id: string) => void;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

// Helper to generate simple mock cryptographic hash representing blockchain block hashes
function generateMockHash(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    const char = input.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  const hex = Math.abs(hash).toString(16).padStart(8, '0');
  const randomHex = Math.random().toString(16).substring(2, 10);
  return `0x${hex}${randomHex}`.toUpperCase();
}

export const KNOWN_CITIZENS: CitizenProfile[] = [
  {
    id: 'CIT-890712-4084',
    fullName: 'John Doe',
    nationalIdMasked: '890712****084',
    emailMasked: 'j***.d**@verigate.io',
    phoneMasked: '+27 ** *** 5084',
  },
];

// Initial mock available fields mapped to their authoritative source registries
export const initialDataFields: DataField[] = [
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

/**
 * Pure AI/Policy compliance analyzer evaluating incoming vendor consent requests
 * across every VendorCategory for POPIA/GDPR data-minimization compliance.
 */
export function analyzeRequest(vendor: Vendor, scope: ConsentScope): AiPrivacyAnalysis {
  const warnings: string[] = [];
  const recommendations: string[] = [];
  const minimizedFields: string[] = [];
  let riskScore = 0;

  const flagField = (fieldId: string) => {
    if (scope.fields.includes(fieldId) && !minimizedFields.includes(fieldId)) {
      minimizedFields.push(fieldId);
    }
  };

  if (!vendor.verified) {
    riskScore += 15;
    warnings.push(`${vendor.name} has not completed VeriGate cryptographic organization verification.`);
    recommendations.push('Review requested fields carefully and share only essential identifiers with unverified third parties.');
  }

  const educationalFields = ['degreeTitle', 'institution', 'graduationYear', 'academicTranscript'];

  switch (vendor.category) {
    case 'EMPLOYER': {
      if (scope.fields.includes('creditScore')) {
        riskScore += 35;
        warnings.push('Credit score is requested. POPIA generally prohibits evaluating standard job applicants on credit scoring unless direct financial handling is a job requirement.');
        recommendations.push('Deselect Credit Bureau Score to protect financial privacy.');
        flagField('creditScore');
      }
      if (scope.fields.includes('monthlySalaryRange')) {
        riskScore += 30;
        warnings.push('Exact monthly income history is requested. This represents salary profiling which creates structural disadvantage in salary negotiations.');
        recommendations.push('Deselect Exact Monthly Income. Employment confirmation flag is sufficient.');
        flagField('monthlySalaryRange');
      }
      if (scope.fields.includes('sapsCaseHistory') && scope.fields.includes('criminalBackground')) {
        riskScore += 25;
        warnings.push('Detailed SAPS Case History is requested in addition to standard Background Check. Raw case history contains unconvicted charges.');
        recommendations.push('Restrict to standard Background Check. Minimize Detailed Case History.');
        flagField('sapsCaseHistory');
      }
      break;
    }

    case 'HOSPITAL': {
      const hasEducation = scope.fields.some(f => educationalFields.includes(f));
      if (hasEducation) {
        riskScore += 45;
        warnings.push('Academic credentials are requested. Medical service providers do not require access to academic files for health delivery.');
        recommendations.push('Remove all educational fields (Degree, Transcript).');
        educationalFields.forEach(flagField);
      }
      if (scope.fields.includes('creditScore') || scope.fields.includes('monthlySalaryRange')) {
        riskScore += 20;
        warnings.push('Financial data requested by a clinical provider. Under emergency or standard healthcare, financial checks should not block clinical routing.');
        recommendations.push('Remove financial fields to prevent discrimination based on credit history.');
        flagField('creditScore');
        flagField('monthlySalaryRange');
      }
      if (scope.fields.includes('criminalBackground') || scope.fields.includes('sapsCaseHistory')) {
        riskScore += 35;
        warnings.push('Law-enforcement criminal history is irrelevant to clinical intake and patient care.');
        recommendations.push('Strip SAPS background and case history fields from hospital access.');
        flagField('criminalBackground');
        flagField('sapsCaseHistory');
      }
      break;
    }

    case 'FINANCIAL': {
      const hasEducation = scope.fields.some(f => educationalFields.includes(f));
      if (hasEducation) {
        riskScore += 25;
        warnings.push('Academic records are not required for retail banking, credit checks, or loan underwriting.');
        recommendations.push('Exclude education fields when authorizing financial institutions.');
        educationalFields.forEach(flagField);
      }
      if (scope.fields.includes('sapsCaseHistory') || scope.fields.includes('criminalBackground')) {
        riskScore += 35;
        warnings.push('Criminal or SAPS case history is excessive for standard creditworthiness and financial onboarding.');
        recommendations.push('Minimize SAPS criminal and case history records unless mandated by law.');
        flagField('sapsCaseHistory');
        flagField('criminalBackground');
      }
      if (scope.fields.includes('nationalId') && scope.fields.includes('licenseNumber')) {
        riskScore += 15;
        warnings.push('Driver license number is redundant when National ID is already included for KYC identity verification.');
        recommendations.push('Remove Driver License Number to reduce identity correlation surface.');
        flagField('licenseNumber');
      }
      break;
    }

    case 'GOVERNMENT': {
      if (scope.fields.includes('creditScore') || scope.fields.includes('monthlySalaryRange')) {
        riskScore += 25;
        warnings.push('Credit bureau scores and exact salary deposits are disproportionate for routine civic identity verification.');
        recommendations.push('Withhold Credit Bureau Score and Exact Monthly Income unless explicitly required for means testing.');
        flagField('creditScore');
        flagField('monthlySalaryRange');
      }
      if (scope.fields.includes('academicTranscript')) {
        riskScore += 20;
        warnings.push('Full academic transcripts expose granular course grades beyond standard civic qualification checks.');
        recommendations.push('Share Degree Title instead of full Academic Transcript.');
        flagField('academicTranscript');
      }
      break;
    }

    case 'OTHER': {
      if (scope.fields.includes('sapsCaseHistory') || scope.fields.includes('criminalBackground')) {
        riskScore += 40;
        warnings.push('General or insurance third parties should not receive raw SAPS criminal or unconvicted case history.');
        recommendations.push('Deselect SAPS Background Check and Detailed Case History.');
        flagField('sapsCaseHistory');
        flagField('criminalBackground');
      }
      if (scope.fields.includes('monthlySalaryRange') || scope.fields.includes('creditScore')) {
        riskScore += 30;
        warnings.push('Detailed credit bureau scores and exact monthly salary deposits exceed standard underwriting/service needs.');
        recommendations.push('Replace exact salary/credit scores with Verified Income Status if employment confirmation is needed.');
        flagField('monthlySalaryRange');
        flagField('creditScore');
      }
      if (scope.fields.includes('academicTranscript')) {
        riskScore += 20;
        warnings.push('Full academic transcript is unrelated to general commercial or insurance verification.');
        recommendations.push('Exclude Academic Transcript from non-educational disclosures.');
        flagField('academicTranscript');
      }
      break;
    }
  }

  // Baseline sensitivity score
  scope.fields.forEach(fieldId => {
    const field = initialDataFields.find(f => f.id === fieldId);
    if (field?.sensitive) {
      riskScore += 10;
    } else {
      riskScore += 4;
    }
  });

  riskScore = Math.min(100, Math.max(10, riskScore));
  const riskLevel = riskScore >= 70 ? 'HIGH' : riskScore >= 40 ? 'MEDIUM' : 'LOW';

  return {
    riskScore,
    riskLevel,
    warnings,
    recommendations,
    minimizedFields,
  };
}

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [citizen] = useState<CitizenProfile>(KNOWN_CITIZENS[0]);

  const [registries, setRegistries] = useState<LinkedRegistry[]>([
    { id: 'home-affairs', name: 'Department of Home Affairs', status: 'CONNECTED', lastSync: '2026-07-02 08:30', category: 'GOVERNMENT', logoType: 'gov' },
    { id: 'saps', name: 'South African Police Service', status: 'CONNECTED', lastSync: '2026-07-01 14:15', category: 'GOVERNMENT', logoType: 'shield' },
    { id: 'uct', name: 'Department of Higher Education (UCT)', status: 'CONNECTED', lastSync: '2026-06-28 10:00', category: 'EDUCATION', logoType: 'edu' },
    { id: 'fnb', name: 'Financial Bureau Registry (FNB)', status: 'CONNECTED', lastSync: '2026-07-02 11:20', category: 'FINANCE', logoType: 'bank' },
    { id: 'dmv', name: 'Road Traffic Management (DMV)', status: 'CONNECTED', lastSync: '2026-06-30 09:45', category: 'GOVERNMENT', logoType: 'car' },
  ]);

  const [requests, setRequests] = useState<ConsentRequest[]>([]);
  const [logs, setLogs] = useState<SecurityLog[]>([]);
  const [activeStreams, setActiveStreams] = useState<ActiveDataStream[]>([]);

  // Refs kept synchronized so event handlers and timers read fresh state without side effects inside setState updaters
  const registriesRef = useRef(registries);
  registriesRef.current = registries;
  const requestsRef = useRef(requests);
  requestsRef.current = requests;
  const activeStreamsRef = useRef(activeStreams);
  activeStreamsRef.current = activeStreams;

  // Function to log security actions, dynamically linking hashes to build an immutable audit chain
  const logEvent = useCallback((action: SecurityAction, details: string) => {
    setLogs(prevLogs => {
      const prevHash = prevLogs.length > 0 ? prevLogs[0].hash : '0x0000000000000000';
      const timestamp = new Date().toISOString();
      const nextHash = generateMockHash(prevHash + timestamp + action + details);

      const newLog: SecurityLog = {
        id: `LOG-${Math.floor(Math.random() * 1000000)}`,
        timestamp,
        action,
        details,
        hash: nextHash,
        ipAddress: '192.168.1.14',
      };

      return [newLog, ...prevLogs]; // New logs on top
    });
  }, []);

  /** Returns disconnected registry names for a given list of field IDs. */
  const findDisconnectedRegistriesForFields = useCallback((fieldIds: string[]): LinkedRegistry[] => {
    const blockedIds = new Set<string>();
    const blocked: LinkedRegistry[] = [];
    for (const fieldId of fieldIds) {
      const field = initialDataFields.find(f => f.id === fieldId);
      if (!field) continue;
      const registry = registriesRef.current.find(r => r.id === field.registryId);
      if (registry && registry.status === 'DISCONNECTED' && !blockedIds.has(registry.id)) {
        blockedIds.add(registry.id);
        blocked.push(registry);
      }
    }
    return blocked;
  }, []);

  const addConsentRequest = useCallback(
    (vendor: Vendor, scope: ConsentScope, citizenId?: string): WalletActionResult => {
      const targetId = (citizenId ?? citizen.id).trim();
      const matchedCitizen = KNOWN_CITIZENS.find(
        c => c.id.toUpperCase() === targetId.toUpperCase()
      );

      if (!matchedCitizen) {
        return {
          ok: false,
          error: `Target citizen wallet "${targetId || 'empty'}" does not exist in the VeriGate directory.`,
        };
      }

      const disconnected = findDisconnectedRegistriesForFields(scope.fields);
      if (disconnected.length > 0) {
        const names = disconnected.map(r => r.name).join(', ');
        return {
          ok: false,
          error: `Request blocked: source registry disconnected by citizen (${names}).`,
        };
      }

      const id = `REQ-${Math.floor(100000 + Math.random() * 900000)}`;
      const aiAnalysis = analyzeRequest(vendor, scope);

      const newRequest: ConsentRequest = {
        id,
        citizenId: matchedCitizen.id,
        vendor,
        scope,
        status: 'PENDING',
        requestedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + scope.durationMinutes * 60000).toISOString(),
        aiAnalysis,
      };

      const nextRequests = [newRequest, ...requestsRef.current];
      requestsRef.current = nextRequests;
      setRequests(nextRequests);

      logEvent(
        'REQUEST_RECEIVED',
        `Data share request received for ${matchedCitizen.id} from ${vendor.name} (${vendor.category}) for ${scope.fields.length} data fields. Reason: "${scope.reason}"`
      );

      return { ok: true };
    },
    [citizen.id, findDisconnectedRegistriesForFields, logEvent]
  );

  const approveRequest = useCallback(
    (requestId: string, approvedFields?: string[]): WalletActionResult => {
      const target = requestsRef.current.find(req => req.id === requestId);
      if (!target || target.status !== 'PENDING') {
        return { ok: false, error: 'Consent request is no longer pending.' };
      }

      const finalFields = approvedFields || target.scope.fields;
      if (finalFields.length === 0) {
        return { ok: false, error: 'At least one field must be selected to approve consent.' };
      }

      const disconnected = findDisconnectedRegistriesForFields(finalFields);
      if (disconnected.length > 0) {
        const names = disconnected.map(r => r.name).join(', ');
        logEvent(
          'CONSENT_DENIED',
          `Approval blocked for ${target.vendor.name}: disconnected registry (${names}).`
        );
        return {
          ok: false,
          error: `Cannot stream fields from disconnected registry: ${names}.`,
        };
      }

      const vendorName = target.vendor.name;
      const txHash = generateMockHash(target.id + 'APPROVED' + Date.now().toString());
      const respondedAt = new Date().toISOString();
      const streamExpires = new Date(Date.now() + target.scope.durationMinutes * 60000).toISOString();

      const nextRequests = requestsRef.current.map(req =>
        req.id === requestId
          ? {
              ...req,
              status: 'APPROVED' as const,
              respondedAt,
              txHash,
              scope: {
                ...req.scope,
                fields: finalFields,
              },
            }
          : req
      );
      requestsRef.current = nextRequests;
      setRequests(nextRequests);

      const nextStreams = [
        ...activeStreamsRef.current,
        { requestId, vendorName, fields: finalFields, expiresAt: streamExpires },
      ];
      activeStreamsRef.current = nextStreams;
      setActiveStreams(nextStreams);

      logEvent(
        'CONSENT_GRANTED',
        `Consent approved for ${vendorName}. Authenticated via biometrics. Stream authorized for ${target.scope.durationMinutes} minutes. Shared ${finalFields.length} fields.`
      );
      logEvent(
        'DATA_STREAMED',
        `Decrypted records packaging: Ephemeral gate streaming initiated to ${vendorName} for authorized fields: [${finalFields.join(', ')}]. No local copy saved.`
      );

      return { ok: true };
    },
    [findDisconnectedRegistriesForFields, logEvent]
  );

  const denyRequest = useCallback(
    (requestId: string) => {
      const target = requestsRef.current.find(req => req.id === requestId);
      if (!target || target.status !== 'PENDING') return;

      const txHash = generateMockHash(target.id + 'DENIED' + Date.now().toString());
      const respondedAt = new Date().toISOString();

      const nextRequests = requestsRef.current.map(req =>
        req.id === requestId
          ? {
              ...req,
              status: 'DENIED' as const,
              respondedAt,
              txHash,
            }
          : req
      );
      requestsRef.current = nextRequests;
      setRequests(nextRequests);

      logEvent(
        'CONSENT_DENIED',
        `Consent request rejected for ${target.vendor.name}. Data transit blocked.`
      );
    },
    [logEvent]
  );

  const toggleRegistry = useCallback(
    (id: string) => {
      const target = registriesRef.current.find(r => r.id === id);
      if (!target) return;

      const nextStatus = target.status === 'CONNECTED' ? 'DISCONNECTED' : 'CONNECTED';
      const updatedRegistries = registriesRef.current.map(r =>
        r.id === id
          ? {
              ...r,
              status: nextStatus as LinkedRegistry['status'],
              lastSync: new Date().toISOString().replace('T', ' ').substring(0, 16),
            }
          : r
      );
      registriesRef.current = updatedRegistries;
      setRegistries(updatedRegistries);

      logEvent(
        nextStatus === 'CONNECTED' ? 'AUTHENTICATED' : 'CONSENT_DENIED',
        `Registry Source "${target.name}" has been ${nextStatus.toLowerCase()} by citizen.`
      );

      // Immediately revoke any active streams that consume fields from the disconnected registry
      if (nextStatus === 'DISCONNECTED') {
        const registryFieldIds = new Set(
          initialDataFields.filter(f => f.registryId === id).map(f => f.id)
        );
        const affectedStreams = activeStreamsRef.current.filter(stream =>
          stream.fields.some(fId => registryFieldIds.has(fId))
        );

        if (affectedStreams.length > 0) {
          const remainingStreams = activeStreamsRef.current.filter(
            stream => !stream.fields.some(fId => registryFieldIds.has(fId))
          );
          activeStreamsRef.current = remainingStreams;
          setActiveStreams(remainingStreams);

          affectedStreams.forEach(stream => {
            logEvent(
              'SESSION_TIMEOUT',
              `Active stream for ${stream.vendorName} (${stream.requestId}) immediately revoked because "${target.name}" was disconnected.`
            );
          });
        }
      }
    },
    [logEvent]
  );

  // Housekeeping for expired consent streams (side effects executed cleanly outside state updaters)
  const clearExpiredRequests = useCallback(() => {
    const now = new Date();

    const expiredStreams = activeStreamsRef.current.filter(s => new Date(s.expiresAt) <= now);
    if (expiredStreams.length > 0) {
      const remainingStreams = activeStreamsRef.current.filter(s => new Date(s.expiresAt) > now);
      activeStreamsRef.current = remainingStreams;
      setActiveStreams(remainingStreams);

      expiredStreams.forEach(s => {
        logEvent(
          'SESSION_TIMEOUT',
          `Authorization lease expired for ${s.vendorName}. Ephemeral stream closed and memory cells cleared.`
        );
      });
    }

    const expiredPending = requestsRef.current.filter(
      req => req.status === 'PENDING' && new Date(req.expiresAt) <= now
    );
    if (expiredPending.length > 0) {
      const nextRequests = requestsRef.current.map(req =>
        req.status === 'PENDING' && new Date(req.expiresAt) <= now
          ? { ...req, status: 'EXPIRED' as const }
          : req
      );
      requestsRef.current = nextRequests;
      setRequests(nextRequests);

      expiredPending.forEach(req => {
        logEvent(
          'SESSION_TIMEOUT',
          `Pending data request lease from ${req.vendor.name} has expired.`
        );
      });
    }
  }, [logEvent]);

  // Run periodic housekeeping for expirations
  useEffect(() => {
    const interval = setInterval(clearExpiredRequests, 5000);
    return () => clearInterval(interval);
  }, [clearExpiredRequests]);

  // Initialize with some mock ledger items representing previous authentications
  useEffect(() => {
    const mockEvents: { action: SecurityAction; details: string; dateOffset: number }[] = [
      { action: 'AUTHENTICATED', details: 'Citizen John Doe authenticated via Mobile FaceID biometric step-up.', dateOffset: 7200000 },
      { action: 'DATA_STREAMED', details: 'DMV Driver Registry stream authorized for Apex Health emergency clinical check.', dateOffset: 14400000 },
      { action: 'CONSENT_GRANTED', details: 'Emergency consent authorized for Apex Health. Stream active for 15 minutes.', dateOffset: 14500000 },
      { action: 'REQUEST_RECEIVED', details: 'Emergency record stream request received from Apex Health (Hospital). Reason: "Accident ER intake profile check".', dateOffset: 14600000 },
      { action: 'AUTHENTICATED', details: 'Wallet initialized. Checked Home Affairs links.', dateOffset: 86400000 },
    ];

    let lastHash = '0xDECA8930FFA4B28E';
    const initialLogs: SecurityLog[] = mockEvents.map(e => {
      const timestamp = new Date(Date.now() - e.dateOffset).toISOString();
      const hash = generateMockHash(lastHash + timestamp + e.action + e.details);
      lastHash = hash;
      return {
        id: `LOG-${Math.floor(Math.random() * 1000000)}`,
        timestamp,
        action: e.action,
        details: e.details,
        hash,
        ipAddress: '192.168.1.14',
      };
    });

    setLogs(initialLogs);
  }, []);

  return (
    <WalletContext.Provider
      value={{
        citizen,
        knownCitizens: KNOWN_CITIZENS,
        registries,
        requests,
        logs,
        availableFields: initialDataFields,
        activeStreams,
        addConsentRequest,
        approveRequest,
        denyRequest,
        clearExpiredRequests,
        logEvent,
        toggleRegistry,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
};
