import { REPORTS_PROGRAM_OUTCOMES_TEXT, REPORTS_PROGRAM_OUTCOMES_VALIDATION } from '@/const/admin/reports';
import { ReportsProgramOutcomes } from '@/types/admin/reports';
import { countMetricDecimalPlaces, parseMetricInput } from '@/utils/functions/parse-metric-input/parse-metric-input';

export type ProgramOutcomeField = keyof ReportsProgramOutcomes;

export type ProgramOutcomesFormValues = Record<ProgramOutcomeField, string>;

export type ProgramOutcomesFormErrors = Partial<Record<ProgramOutcomeField, string>>;

interface MetricRule {
    min: number;
    max: number;
    isInteger?: boolean;
}

const { eventsConductedCount, distress, distressChangePercent, percent, npsScore, maxDecimalPlaces } =
    REPORTS_PROGRAM_OUTCOMES_VALIDATION;

export const PROGRAM_OUTCOME_RULES: Record<ProgramOutcomeField, MetricRule> = {
    eventsConductedCount: { ...eventsConductedCount, isInteger: true },
    avgDistressBefore: distress,
    avgDistressAfter: distress,
    distressChangePercent,
    npsPromotersPercent: percent,
    npsPassivesPercent: percent,
    npsDetractorsPercent: percent,
    npsScore,
};

export const validateProgramOutcomeValue = (field: ProgramOutcomeField, raw: string): string | undefined => {
    const value = parseMetricInput(raw);
    if (value === null) return undefined;

    const rule = PROGRAM_OUTCOME_RULES[field];
    const { VALIDATION } = REPORTS_PROGRAM_OUTCOMES_TEXT;

    if (Number.isNaN(value)) {
        return rule.isInteger ? VALIDATION.INVALID_INTEGER : VALIDATION.INVALID_NUMBER;
    }

    const decimalPlaces = countMetricDecimalPlaces(raw);
    if (rule.isInteger && decimalPlaces > 0) return VALIDATION.INVALID_INTEGER;
    if (decimalPlaces > maxDecimalPlaces) return VALIDATION.TOO_MANY_DECIMALS;

    if (value < rule.min || value > rule.max) return VALIDATION.getRangeError(rule.min, rule.max);

    return undefined;
};

export const validateProgramOutcomes = (values: ProgramOutcomesFormValues): ProgramOutcomesFormErrors => {
    const fields = Object.keys(PROGRAM_OUTCOME_RULES) as ProgramOutcomeField[];
    return Object.fromEntries(fields.map((field) => [field, validateProgramOutcomeValue(field, values[field])]));
};
