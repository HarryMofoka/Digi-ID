import type { AiPrivacyAnalysis, ConsentScope, Vendor, VendorCategory } from '../types/identity';
import { DATA_FIELD_CATALOG } from './catalog';

export interface CategoryOverreachRule {
  id: string;
  categories: VendorCategory[];
  /** Matches if ALL fields in `requireAll` are present, or ANY field in `anyOf` is present. */
  requireAll?: string[];
  anyOf?: string[];
  minimizeFields: string[];
  riskPenalty: number;
  warning: string;
  recommendation: string;
}

/**
 * Configurable POPIA/GDPR data-minimization policy matrix covering all VendorCategory values.
 */
export const POLICY_RULES: CategoryOverreachRule[] = [
  {
    id: 'employer-credit-score',
    categories: ['EMPLOYER'],
    anyOf: ['creditScore'],
    minimizeFields: ['creditScore'],
    riskPenalty: 35,
    warning:
      'Credit score is requested. POPIA generally prohibits evaluating standard job applicants on credit scoring unless direct financial handling is a job requirement.',
    recommendation: 'Deselect Credit Bureau Score to protect financial privacy.',
  },
  {
    id: 'employer-exact-salary',
    categories: ['EMPLOYER'],
    anyOf: ['monthlySalaryRange'],
    minimizeFields: ['monthlySalaryRange'],
    riskPenalty: 30,
    warning:
      'Exact monthly income history is requested. This represents salary profiling which creates structural disadvantage in salary negotiations.',
    recommendation: 'Deselect Exact Monthly Income. Employment confirmation flag is sufficient.',
  },
  {
    id: 'employer-saps-case-history',
    categories: ['EMPLOYER'],
    requireAll: ['sapsCaseHistory', 'criminalBackground'],
    minimizeFields: ['sapsCaseHistory'],
    riskPenalty: 25,
    warning:
      'Detailed SAPS Case History is requested in addition to standard Background Check. Raw case history contains unconvicted charges.',
    recommendation: 'Restrict to standard Background Check. Minimize Detailed Case History.',
  },
  {
    id: 'hospital-education',
    categories: ['HOSPITAL'],
    anyOf: ['degreeTitle', 'institution', 'graduationYear', 'academicTranscript'],
    minimizeFields: ['degreeTitle', 'institution', 'graduationYear', 'academicTranscript'],
    riskPenalty: 45,
    warning:
      'Academic credentials are requested. Medical service providers do not require access to academic files for health delivery.',
    recommendation: 'Remove all educational fields (Degree, Transcript).',
  },
  {
    id: 'hospital-finance',
    categories: ['HOSPITAL'],
    anyOf: ['creditScore', 'monthlySalaryRange'],
    minimizeFields: ['creditScore', 'monthlySalaryRange'],
    riskPenalty: 20,
    warning:
      'Financial data requested by a clinical provider. Under emergency or standard healthcare, financial checks should not block clinical routing.',
    recommendation: 'Remove financial fields to prevent discrimination based on credit history.',
  },
  {
    id: 'hospital-criminal',
    categories: ['HOSPITAL'],
    anyOf: ['criminalBackground', 'sapsCaseHistory'],
    minimizeFields: ['criminalBackground', 'sapsCaseHistory'],
    riskPenalty: 35,
    warning: 'Law-enforcement criminal history is irrelevant to clinical intake and patient care.',
    recommendation: 'Strip SAPS background and case history fields from hospital access.',
  },
  {
    id: 'financial-education',
    categories: ['FINANCIAL'],
    anyOf: ['degreeTitle', 'institution', 'graduationYear', 'academicTranscript'],
    minimizeFields: ['degreeTitle', 'institution', 'graduationYear', 'academicTranscript'],
    riskPenalty: 25,
    warning:
      'Academic records are not required for retail banking, credit checks, or loan underwriting.',
    recommendation: 'Exclude education fields when authorizing financial institutions.',
  },
  {
    id: 'financial-criminal',
    categories: ['FINANCIAL'],
    anyOf: ['criminalBackground', 'sapsCaseHistory'],
    minimizeFields: ['criminalBackground', 'sapsCaseHistory'],
    riskPenalty: 35,
    warning:
      'Criminal or SAPS case history is excessive for standard creditworthiness and financial onboarding.',
    recommendation: 'Minimize SAPS criminal and case history records unless mandated by law.',
  },
  {
    id: 'financial-redundant-license',
    categories: ['FINANCIAL'],
    requireAll: ['nationalId', 'licenseNumber'],
    minimizeFields: ['licenseNumber'],
    riskPenalty: 15,
    warning:
      'Driver license number is redundant when National ID is already included for KYC identity verification.',
    recommendation: 'Remove Driver License Number to reduce identity correlation surface.',
  },
  {
    id: 'government-finance',
    categories: ['GOVERNMENT'],
    anyOf: ['creditScore', 'monthlySalaryRange'],
    minimizeFields: ['creditScore', 'monthlySalaryRange'],
    riskPenalty: 25,
    warning:
      'Credit bureau scores and exact salary deposits are disproportionate for routine civic identity verification.',
    recommendation:
      'Withhold Credit Bureau Score and Exact Monthly Income unless explicitly required for means testing.',
  },
  {
    id: 'government-transcript',
    categories: ['GOVERNMENT'],
    anyOf: ['academicTranscript'],
    minimizeFields: ['academicTranscript'],
    riskPenalty: 20,
    warning:
      'Full academic transcripts expose granular course grades beyond standard civic qualification checks.',
    recommendation: 'Share Degree Title instead of full Academic Transcript.',
  },
  {
    id: 'other-criminal',
    categories: ['OTHER'],
    anyOf: ['criminalBackground', 'sapsCaseHistory'],
    minimizeFields: ['criminalBackground', 'sapsCaseHistory'],
    riskPenalty: 40,
    warning:
      'General or insurance third parties should not receive raw SAPS criminal or unconvicted case history.',
    recommendation: 'Deselect SAPS Background Check and Detailed Case History.',
  },
  {
    id: 'other-finance',
    categories: ['OTHER'],
    anyOf: ['creditScore', 'monthlySalaryRange'],
    minimizeFields: ['creditScore', 'monthlySalaryRange'],
    riskPenalty: 30,
    warning:
      'Detailed credit bureau scores and exact monthly salary deposits exceed standard underwriting/service needs.',
    recommendation:
      'Replace exact salary/credit scores with Verified Income Status if employment confirmation is needed.',
  },
  {
    id: 'other-transcript',
    categories: ['OTHER'],
    anyOf: ['academicTranscript'],
    minimizeFields: ['academicTranscript'],
    riskPenalty: 20,
    warning:
      'Full academic transcript is unrelated to general commercial or insurance verification.',
    recommendation: 'Exclude Academic Transcript from non-educational disclosures.',
  },
];

/**
 * Deterministic policy-rule evaluator used directly and as graceful fallback
 * if an optional external AI policy endpoint is unavailable.
 */
export function evaluatePrivacyPolicySync(
  vendor: Vendor,
  scope: ConsentScope,
  rules: CategoryOverreachRule[] = POLICY_RULES
): AiPrivacyAnalysis {
  const warnings: string[] = [];
  const recommendations: string[] = [];
  const minimizedFields: string[] = [];
  let riskScore = 0;

  if (!vendor.verified) {
    riskScore += 15;
    warnings.push(
      `${vendor.name} has not completed VeriGate cryptographic organization verification.`
    );
    recommendations.push(
      'Review requested fields carefully and share only essential identifiers with unverified third parties.'
    );
  }

  for (const rule of rules) {
    if (!rule.categories.includes(vendor.category)) continue;

    const matchesAll =
      !rule.requireAll || rule.requireAll.every(f => scope.fields.includes(f));
    const matchesAny =
      !rule.anyOf || rule.anyOf.some(f => scope.fields.includes(f));

    if (matchesAll && matchesAny) {
      riskScore += rule.riskPenalty;
      warnings.push(rule.warning);
      recommendations.push(rule.recommendation);
      for (const fieldId of rule.minimizeFields) {
        if (scope.fields.includes(fieldId) && !minimizedFields.includes(fieldId)) {
          minimizedFields.push(fieldId);
        }
      }
    }
  }

  for (const fieldId of scope.fields) {
    const field = DATA_FIELD_CATALOG.find(f => f.id === fieldId);
    riskScore += field?.sensitive ? 10 : 4;
  }

  riskScore = Math.min(100, Math.max(10, riskScore));
  const riskLevel: AiPrivacyAnalysis['riskLevel'] =
    riskScore >= 70 ? 'HIGH' : riskScore >= 40 ? 'MEDIUM' : 'LOW';

  return {
    riskScore,
    riskLevel,
    warnings,
    recommendations,
    minimizedFields,
  };
}

/**
 * Server-side privacy evaluation with optional external AI policy service integration
 * and automatic fallback to deterministic POPIA/GDPR policy rules.
 */
export async function evaluatePrivacyPolicy(
  vendor: Vendor,
  scope: ConsentScope
): Promise<{ analysis: AiPrivacyAnalysis; engine: 'external-ai' | 'policy-rules' }> {
  const baseline = evaluatePrivacyPolicySync(vendor, scope);
  const aiEndpoint = process.env.AI_POLICY_ENDPOINT;

  if (aiEndpoint) {
    try {
      const response = await fetch(aiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(process.env.AI_POLICY_API_KEY
            ? { Authorization: `Bearer ${process.env.AI_POLICY_API_KEY}` }
            : {}),
        },
        body: JSON.stringify({ vendor, scope, baseline }),
        signal: AbortSignal.timeout(4000),
      });

      if (response.ok) {
        const external = (await response.json()) as Partial<AiPrivacyAnalysis>;
        if (
          typeof external.riskScore === 'number' &&
          Array.isArray(external.warnings) &&
          Array.isArray(external.recommendations) &&
          Array.isArray(external.minimizedFields)
        ) {
          const score = Math.min(100, Math.max(10, external.riskScore));
          return {
            engine: 'external-ai',
            analysis: {
              riskScore: score,
              riskLevel: score >= 70 ? 'HIGH' : score >= 40 ? 'MEDIUM' : 'LOW',
              warnings: external.warnings,
              recommendations: external.recommendations,
              minimizedFields: external.minimizedFields,
            },
          };
        }
      }
    } catch {
      // Graceful fallback to deterministic policy rules
    }
  }

  return {
    engine: 'policy-rules',
    analysis: baseline,
  };
}
