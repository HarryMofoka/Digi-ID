'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  CitizenProfile, 
  Vendor, 
  DataField, 
  ConsentRequest, 
  SecurityLog, 
  LinkedRegistry,
  ConsentScope,
  AiPrivacyAnalysis,
  SecurityAction
} from '../types/identity';

interface WalletContextType {
  citizen: CitizenProfile;
  registries: LinkedRegistry[];
  requests: ConsentRequest[];
  logs: SecurityLog[];
  availableFields: DataField[];
  activeStreams: { requestId: string; vendorName: string; fields: string[]; expiresAt: string }[];
  addConsentRequest: (vendor: Vendor, scope: ConsentScope) => void;
  approveRequest: (requestId: string, minimizedFields?: string[]) => void;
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

// Initial mock available fields
const initialDataFields: DataField[] = [
  // Government (Home Affairs)
  { id: 'fullName', label: 'Full Legal Name', category: 'PERSONAL', sensitive: false, description: 'Citizen full first names and surname', valueMasked: 'John Doe' },
  { id: 'nationalId', label: 'National ID Number', category: 'PERSONAL', sensitive: true, description: '13-digit government birth registry index', valueMasked: '890712****084' },
  { id: 'dateOfBirth', label: 'Date of Birth', category: 'PERSONAL', sensitive: false, description: 'Registered date of birth', valueMasked: '1989-07-12' },
  { id: 'citizenStatus', label: 'Citizenship Status', category: 'GOVERNMENT', sensitive: false, description: 'Legal status of residency/citizenship', valueMasked: 'Active Citizen' },
  
  // Education
  { id: 'degreeTitle', label: 'Degree Title', category: 'EDUCATION', sensitive: false, description: 'Highest completed academic title', valueMasked: 'BSc in Computer Science' },
  { id: 'institution', label: 'Academic Institution', category: 'EDUCATION', sensitive: false, description: 'University or college conferring degree', valueMasked: 'University of Cape Town (UCT)' },
  { id: 'graduationYear', label: 'Graduation Year', category: 'EDUCATION', sensitive: false, description: 'Year degree was officially conferred', valueMasked: '2011' },
  { id: 'academicTranscript', label: 'Academic Transcript', category: 'EDUCATION', sensitive: true, description: 'Course details, credit scores, and grades', valueMasked: 'GPA 3.8 / 4.0 - Major in Cryptography (Verified)' },
  
  // SAPS Background Check
  { id: 'criminalBackground', label: 'SAPS Background Check', category: 'GOVERNMENT', sensitive: true, description: 'Official criminal record clearing status', valueMasked: 'Verified CLEAR - No Records' },
  { id: 'sapsCaseHistory', label: 'Detailed Case History', category: 'GOVERNMENT', sensitive: true, description: 'List of all arrests, charges, and pending cases', valueMasked: 'None (No active case files)' },

  // Bank (Financial Registry)
  { id: 'creditScore', label: 'Credit Bureau Score', category: 'FINANCE', sensitive: true, description: 'Bureau score rating financial reliability', valueMasked: '742 (Excellent credit risk)' },
  { id: 'employmentStatus', label: 'Verified Income Status', category: 'FINANCE', sensitive: false, description: 'Bank verified employment and salary streams', valueMasked: 'Employed - Verified Salary Inflows' },
  { id: 'monthlySalaryRange', label: 'Exact Monthly Income', category: 'FINANCE', sensitive: true, description: 'Direct salary deposit totals', valueMasked: 'R45,000 - R60,000 range' },

  // DMV (Driver Registry)
  { id: 'licenseNumber', label: 'Driver License Number', category: 'GOVERNMENT', sensitive: true, description: 'License permission registration number', valueMasked: 'DL-9938827-A' },
  { id: 'licenseClass', label: 'License Code Class', category: 'GOVERNMENT', sensitive: false, description: 'Vehicle classes allowed to operate', valueMasked: 'Code EB (Light Motor Vehicle)' },
  { id: 'licenseExpiry', label: 'License Validity Status', category: 'GOVERNMENT', sensitive: false, description: 'Expiration date of physical card', valueMasked: 'Active (Expires 2029-10-15)' },
];

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [citizen] = useState<CitizenProfile>({
    id: 'CIT-890712-4084',
    fullName: 'John Doe',
    nationalIdMasked: '890712****084',
    emailMasked: 'j***.d**@verigate.io',
    phoneMasked: '+27 ** *** 5084',
  });

  const [registries, setRegistries] = useState<LinkedRegistry[]>([
    { id: 'home-affairs', name: 'Department of Home Affairs', status: 'CONNECTED', lastSync: '2026-07-02 08:30', category: 'GOVERNMENT', logoType: 'gov' },
    { id: 'saps', name: 'South African Police Service', status: 'CONNECTED', lastSync: '2026-07-01 14:15', category: 'GOVERNMENT', logoType: 'shield' },
    { id: 'uct', name: 'Department of Higher Education (UCT)', status: 'CONNECTED', lastSync: '2026-06-28 10:00', category: 'EDUCATION', logoType: 'edu' },
    { id: 'fnb', name: 'Financial Bureau Registry (FNB)', status: 'CONNECTED', lastSync: '2026-07-02 11:20', category: 'FINANCE', logoType: 'bank' },
    { id: 'dmv', name: 'Road Traffic Management (DMV)', status: 'CONNECTED', lastSync: '2026-06-30 09:45', category: 'GOVERNMENT', logoType: 'car' },
  ]);

  const [requests, setRequests] = useState<ConsentRequest[]>([]);
  const [logs, setLogs] = useState<SecurityLog[]>([]);
  const [activeStreams, setActiveStreams] = useState<WalletContextType['activeStreams']>([]);

  // Function to log security actions, dynamically linking hashes to build an immutable audit chain
  const logEvent = (action: SecurityAction, details: string) => {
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
  };

  // Run AI compliance logic on a raw request to analyze and flags overreach
  const analyzeRequest = (vendor: Vendor, scope: ConsentScope): AiPrivacyAnalysis => {
    const warnings: string[] = [];
    const recommendations: string[] = [];
    const minimizedFields: string[] = [];
    let riskScore = 0;

    // Check for excessive data fields based on context/purpose
    if (vendor.category === 'EMPLOYER') {
      if (scope.fields.includes('creditScore')) {
        riskScore += 35;
        warnings.push('Credit score is requested. POPIA generally prohibits evaluating standard job applicants on credit scoring unless direct financial handling is a job requirement.');
        recommendations.push('Deselect Credit Bureau Score to protect financial privacy.');
        minimizedFields.push('creditScore');
      }
      if (scope.fields.includes('monthlySalaryRange')) {
        riskScore += 30;
        warnings.push('Exact monthly income history is requested. This represents salary profiling which creates structural disadvantage in salary negotiations.');
        recommendations.push('Deselect Exact Monthly Income. Employment confirmation flag is sufficient.');
        minimizedFields.push('monthlySalaryRange');
      }
      if (scope.fields.includes('sapsCaseHistory') && scope.fields.includes('criminalBackground')) {
        riskScore += 25;
        warnings.push('Detailed SAPS Case History is requested in addition to standard Background Check. Raw case history contains unconvicted charges.');
        recommendations.push('Restrict to standard Background Check. Minimize Detailed Case History.');
        minimizedFields.push('sapsCaseHistory');
      }
    }

    if (vendor.category === 'HOSPITAL') {
      // Emergency access context
      const educationalFields = ['degreeTitle', 'institution', 'graduationYear', 'academicTranscript'];
      const hasEducation = scope.fields.some(f => educationalFields.includes(f));
      if (hasEducation) {
        riskScore += 45;
        warnings.push('Academic credentials are requested. Medical service providers do not require access to academic files for health delivery.');
        recommendations.push('Remove all educational fields (Degree, Transcript).');
        educationalFields.forEach(f => {
          if (scope.fields.includes(f)) minimizedFields.push(f);
        });
      }
      if (scope.fields.includes('creditScore') || scope.fields.includes('monthlySalaryRange')) {
        riskScore += 20;
        warnings.push('Financial data requested by a clinical provider. Under emergency or standard healthcare, financial checks should not block clinical routing.');
        recommendations.push('Remove financial fields to prevent discrimination based on credit history.');
        if (scope.fields.includes('creditScore')) minimizedFields.push('creditScore');
        if (scope.fields.includes('monthlySalaryRange')) minimizedFields.push('monthlySalaryRange');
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
      minimizedFields
    };
  };

  const addConsentRequest = (vendor: Vendor, scope: ConsentScope) => {
    const id = `REQ-${Math.floor(100000 + Math.random() * 900000)}`;
    const aiAnalysis = analyzeRequest(vendor, scope);
    
    const newRequest: ConsentRequest = {
      id,
      citizenId: citizen.id,
      vendor,
      scope,
      status: 'PENDING',
      requestedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + scope.durationMinutes * 60000).toISOString(),
      aiAnalysis
    };

    setRequests(prev => [newRequest, ...prev]);
    logEvent('REQUEST_RECEIVED', `Data share request received from ${vendor.name} (${vendor.category}) for ${scope.fields.length} data fields. Reason: "${scope.reason}"`);
  };

  const approveRequest = (requestId: string, approvedFields?: string[]) => {
    let vendorName = '';
    let finalFields: string[] = [];

    setRequests(prev => prev.map(req => {
      if (req.id === requestId) {
        vendorName = req.vendor.name;
        finalFields = approvedFields || req.scope.fields;
        const txHash = generateMockHash(req.id + 'APPROVED' + Date.now().toString());
        
        logEvent('CONSENT_GRANTED', `Consent approved for ${vendorName}. Authenticated via biometrics. Stream authorized for ${req.scope.durationMinutes} minutes. Shared ${finalFields.length} fields.`);
        
        // Start simulated secure ephemeral stream
        const streamExpires = new Date(Date.now() + req.scope.durationMinutes * 60000).toISOString();
        setActiveStreams(curr => [
          ...curr,
          { requestId, vendorName, fields: finalFields, expiresAt: streamExpires }
        ]);

        // Simulating immediate transit execution
        logEvent('DATA_STREAMED', `Decrypted records packaging: Ephemeral gate streaming initiated to ${vendorName} for authorized fields: [${finalFields.join(', ')}]. No local copy saved.`);

        return {
          ...req,
          status: 'APPROVED',
          respondedAt: new Date().toISOString(),
          txHash,
          scope: {
            ...req.scope,
            fields: finalFields // update scope to show minimized fields if applied
          }
        };
      }
      return req;
    }));
  };

  const denyRequest = (requestId: string) => {
    setRequests(prev => prev.map(req => {
      if (req.id === requestId) {
        const txHash = generateMockHash(req.id + 'DENIED' + Date.now().toString());
        logEvent('CONSENT_DENIED', `Consent request rejected for ${req.vendor.name}. Data transit blocked.`);
        return {
          ...req,
          status: 'DENIED',
          respondedAt: new Date().toISOString(),
          txHash
        };
      }
      return req;
    }));
  };

  const toggleRegistry = (id: string) => {
    setRegistries(prev => prev.map(r => {
      if (r.id === id) {
        const nextStatus = r.status === 'CONNECTED' ? 'DISCONNECTED' : 'CONNECTED';
        logEvent(
          nextStatus === 'CONNECTED' ? 'AUTHENTICATED' : 'CONSENT_DENIED', 
          `Registry Source "${r.name}" has been ${nextStatus.toLowerCase()} by citizen.`
        );
        return {
          ...r,
          status: nextStatus,
          lastSync: new Date().toISOString().replace('T', ' ').substring(0, 16)
        };
      }
      return r;
    }));
  };

  // Housekeeping for expired consent streams
  const clearExpiredRequests = () => {
    const now = new Date();
    
    // Check for active streams that expired
    setActiveStreams(curr => {
      const expired = curr.filter(s => new Date(s.expiresAt) <= now);
      expired.forEach(s => {
        logEvent('SESSION_TIMEOUT', `Authorization lease expired for ${s.vendorName}. Ephemeral stream closed and memory cells cleared.`);
      });
      return curr.filter(s => new Date(s.expiresAt) > now);
    });

    // Check for pending requests that expired
    setRequests(prev => prev.map(req => {
      if (req.status === 'PENDING' && new Date(req.expiresAt) <= now) {
        logEvent('SESSION_TIMEOUT', `Pending data request lease from ${req.vendor.name} has expired.`);
        return { ...req, status: 'EXPIRED' };
      }
      return req;
    }));
  };

  // Run periodic housekeeping for expirations
  useEffect(() => {
    const interval = setInterval(clearExpiredRequests, 5000);
    return () => clearInterval(interval);
  }, []);

  // Initialize with some mock ledger items representing previous authentications
  useEffect(() => {
    // Generate initial immutable logs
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
    <WalletContext.Provider value={{
      citizen,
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
      toggleRegistry
    }}>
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
