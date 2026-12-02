import type { DataField, StreamedAttributeValue } from '../../types/identity';

/**
 * Authoritative registry connector interface.
 * Live adapters query external government/financial APIs when configured,
 * while sandbox adapters provide signed deterministic attributes in local dev.
 */
export interface RegistryConnector {
  readonly id: string;
  readonly name: string;
  readonly category: 'HEALTH' | 'EDUCATION' | 'FINANCE' | 'GOVERNMENT';
  readonly supportedFieldIds: readonly string[];
  fetchSignedAttributes(
    citizenId: string,
    requestedFieldIds: string[],
    catalog: DataField[]
  ): Promise<StreamedAttributeValue[]>;
}
