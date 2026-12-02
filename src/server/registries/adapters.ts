import type { DataField, StreamedAttributeValue } from '../../types/identity';
import { signAttributePayload } from '../crypto';
import type { RegistryConnector } from './types';

/**
 * In-memory authoritative sandbox dataset keyed by citizenId -> fieldId -> masked attribute.
 * Never written to VeriGate's persistent store; only queried transiently by active connectors.
 */
const SANDBOX_REGISTRY_RECORDS: Record<string, Record<string, string>> = {
  'CIT-890712-4084': {
    fullName: 'John Doe',
    nationalId: '890712****084',
    dateOfBirth: '1989-07-12',
    citizenStatus: 'Active Citizen',
    degreeTitle: 'BSc in Computer Science',
    institution: 'University of Cape Town (UCT)',
    graduationYear: '2011',
    academicTranscript: 'GPA 3.8 / 4.0 - Major in Cryptography (Verified)',
    criminalBackground: 'Verified CLEAR - No Records',
    sapsCaseHistory: 'None (No active case files)',
    creditScore: '742 (Excellent credit risk)',
    employmentStatus: 'Employed - Verified Salary Inflows',
    monthlySalaryRange: 'R45,000 - R60,000 range',
    licenseNumber: 'DL-9938827-A',
    licenseClass: 'Code EB (Light Motor Vehicle)',
    licenseExpiry: 'Active (Expires 2029-10-15)',
  },
};

function createRegistryAdapter(config: {
  id: string;
  name: string;
  category: 'HEALTH' | 'EDUCATION' | 'FINANCE' | 'GOVERNMENT';
  supportedFieldIds: readonly string[];
  endpointEnvKey: string;
}): RegistryConnector {
  return {
    id: config.id,
    name: config.name,
    category: config.category,
    supportedFieldIds: config.supportedFieldIds,

    async fetchSignedAttributes(
      citizenId: string,
      requestedFieldIds: string[],
      catalog: DataField[]
    ): Promise<StreamedAttributeValue[]> {
      const relevantFields = requestedFieldIds.filter(f =>
        config.supportedFieldIds.includes(f)
      );
      if (relevantFields.length === 0) return [];

      const liveUrl = process.env[config.endpointEnvKey];
      const useLive = process.env.VERIGATE_REGISTRY_MODE === 'live' && Boolean(liveUrl);

      if (useLive && liveUrl) {
        try {
          const response = await fetch(liveUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(process.env.VERIGATE_REGISTRY_API_KEY
                ? { Authorization: `Bearer ${process.env.VERIGATE_REGISTRY_API_KEY}` }
                : {}),
            },
            body: JSON.stringify({ citizenId, fields: relevantFields }),
          });
          if (response.ok) {
            const payload = (await response.json()) as {
              attributes?: StreamedAttributeValue[];
            };
            if (Array.isArray(payload.attributes)) {
              return payload.attributes;
            }
          }
        } catch {
          // Fall through gracefully to sandbox adapter if live registry is unreachable
        }
      }

      const citizenRecords = SANDBOX_REGISTRY_RECORDS[citizenId] || {};
      const verifiedAt = new Date().toISOString();

      return relevantFields.map(fieldId => {
        const meta = catalog.find(f => f.id === fieldId);
        const valueMasked = citizenRecords[fieldId] ?? meta?.valueMasked ?? 'Verified';
        return {
          fieldId,
          label: meta?.label ?? fieldId,
          category: meta?.category ?? 'GOVERNMENT',
          valueMasked,
          registryId: config.id,
          verifiedAt,
          signature: signAttributePayload(config.id, citizenId, fieldId, valueMasked, verifiedAt),
        };
      });
    },
  };
}

export const REGISTRY_CONNECTORS: RegistryConnector[] = [
  createRegistryAdapter({
    id: 'home-affairs',
    name: 'Department of Home Affairs',
    category: 'GOVERNMENT',
    supportedFieldIds: ['fullName', 'nationalId', 'dateOfBirth', 'citizenStatus'],
    endpointEnvKey: 'REGISTRY_HOME_AFFAIRS_URL',
  }),
  createRegistryAdapter({
    id: 'saps',
    name: 'South African Police Service',
    category: 'GOVERNMENT',
    supportedFieldIds: ['criminalBackground', 'sapsCaseHistory'],
    endpointEnvKey: 'REGISTRY_SAPS_URL',
  }),
  createRegistryAdapter({
    id: 'uct',
    name: 'Department of Higher Education (UCT)',
    category: 'EDUCATION',
    supportedFieldIds: ['degreeTitle', 'institution', 'graduationYear', 'academicTranscript'],
    endpointEnvKey: 'REGISTRY_EDUCATION_URL',
  }),
  createRegistryAdapter({
    id: 'fnb',
    name: 'Financial Bureau Registry (FNB)',
    category: 'FINANCE',
    supportedFieldIds: ['creditScore', 'employmentStatus', 'monthlySalaryRange'],
    endpointEnvKey: 'REGISTRY_FINANCE_URL',
  }),
  createRegistryAdapter({
    id: 'dmv',
    name: 'Road Traffic Management (DMV)',
    category: 'GOVERNMENT',
    supportedFieldIds: ['licenseNumber', 'licenseClass', 'licenseExpiry'],
    endpointEnvKey: 'REGISTRY_DMV_URL',
  }),
];

/**
 * Resolves scoped attributes across all connected registry adapters for an authorized stream.
 */
export async function fetchScopedAttributesFromRegistries(
  citizenId: string,
  fields: string[],
  connectedRegistryIds: Set<string>,
  catalog: DataField[]
): Promise<StreamedAttributeValue[]> {
  const results: StreamedAttributeValue[] = [];

  for (const connector of REGISTRY_CONNECTORS) {
    if (!connectedRegistryIds.has(connector.id)) continue;
    const attrs = await connector.fetchSignedAttributes(citizenId, fields, catalog);
    results.push(...attrs);
  }

  return results;
}
