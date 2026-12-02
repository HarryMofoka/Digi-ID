import { describe, it, expect } from 'vitest';
import { analyzeRequest } from '@/context/WalletContext';
import type { Vendor } from '@/types/identity';

const verifiedEmployer: Vendor = {
  id: 'v-emp',
  name: 'PrimeHire Recruiters',
  category: 'EMPLOYER',
  trustScore: 92,
  verified: true,
};

const verifiedHospital: Vendor = {
  id: 'v-hosp',
  name: 'Metro General Hospital',
  category: 'HOSPITAL',
  trustScore: 98,
  verified: true,
};

const verifiedFinancial: Vendor = {
  id: 'v-fin',
  name: 'Capital Trust Bank',
  category: 'FINANCIAL',
  trustScore: 95,
  verified: true,
};

const verifiedGov: Vendor = {
  id: 'v-gov',
  name: 'Civic Registry Office',
  category: 'GOVERNMENT',
  trustScore: 97,
  verified: true,
};

const unverifiedOther: Vendor = {
  id: 'v-oth',
  name: 'SecureDrive Insurance',
  category: 'OTHER',
  trustScore: 89,
  verified: false,
};

describe('analyzeRequest / AI Privacy Policy Engine', () => {
  it('flags creditScore, monthlySalaryRange, and sapsCaseHistory for EMPLOYER', () => {
    const result = analyzeRequest(verifiedEmployer, {
      reason: 'Software engineering application',
      durationMinutes: 10,
      fields: ['fullName', 'creditScore', 'monthlySalaryRange', 'criminalBackground', 'sapsCaseHistory'],
    });

    expect(result.riskLevel).toBe('HIGH');
    expect(result.riskScore).toBeGreaterThanOrEqual(70);
    expect(result.minimizedFields).toEqual(
      expect.arrayContaining(['creditScore', 'monthlySalaryRange', 'sapsCaseHistory'])
    );
    expect(result.warnings.length).toBeGreaterThanOrEqual(3);
    expect(result.recommendations.length).toBeGreaterThanOrEqual(3);
  });

  it('flags education, financial, and criminal fields for HOSPITAL', () => {
    const result = analyzeRequest(verifiedHospital, {
      reason: 'ER clinical intake',
      durationMinutes: 5,
      fields: ['fullName', 'degreeTitle', 'creditScore', 'criminalBackground'],
    });

    expect(result.riskLevel).toBe('HIGH');
    expect(result.minimizedFields).toEqual(
      expect.arrayContaining(['degreeTitle', 'creditScore', 'criminalBackground'])
    );
    expect(result.recommendations.length).toBeGreaterThanOrEqual(3);
  });

  it('flags education, criminal history, and redundant licenseNumber for FINANCIAL', () => {
    const result = analyzeRequest(verifiedFinancial, {
      reason: 'Loan underwriting',
      durationMinutes: 15,
      fields: ['fullName', 'nationalId', 'licenseNumber', 'degreeTitle', 'criminalBackground'],
    });

    expect(result.riskLevel).toBe('HIGH');
    expect(result.minimizedFields).toEqual(
      expect.arrayContaining(['licenseNumber', 'degreeTitle', 'criminalBackground'])
    );
    expect(result.warnings.length).toBeGreaterThanOrEqual(3);
  });

  it('flags disproportionate financial and transcript fields for GOVERNMENT', () => {
    const highResult = analyzeRequest(verifiedGov, {
      reason: 'Passport renewal check',
      durationMinutes: 10,
      fields: ['fullName', 'citizenStatus', 'creditScore', 'academicTranscript'],
    });

    expect(highResult.riskLevel).toBe('HIGH');
    expect(highResult.minimizedFields).toEqual(
      expect.arrayContaining(['creditScore', 'academicTranscript'])
    );

    const mediumResult = analyzeRequest(verifiedGov, {
      reason: 'Passport renewal check',
      durationMinutes: 10,
      fields: ['fullName', 'nationalId', 'creditScore'],
    });
    expect(mediumResult.riskLevel).toBe('MEDIUM');
  });

  it('flags unverified vendor status and excessive criminal/salary fields for OTHER', () => {
    const result = analyzeRequest(unverifiedOther, {
      reason: 'Auto quote check',
      durationMinutes: 10,
      fields: ['fullName', 'licenseClass', 'sapsCaseHistory', 'monthlySalaryRange'],
    });

    expect(result.riskLevel).toBe('HIGH');
    expect(result.warnings.some(w => w.includes('verification'))).toBe(true);
    expect(result.minimizedFields).toEqual(
      expect.arrayContaining(['sapsCaseHistory', 'monthlySalaryRange'])
    );
  });

  it('returns LOW risk and empty minimizedFields for minimal proportional scope', () => {
    const result = analyzeRequest(verifiedHospital, {
      reason: 'Patient identity validation',
      durationMinutes: 5,
      fields: ['fullName', 'dateOfBirth'],
    });

    expect(result.riskLevel).toBe('LOW');
    expect(result.warnings).toHaveLength(0);
    expect(result.minimizedFields).toHaveLength(0);
  });
});
