import { SCIENTIFIC_RESEARCH_TEXT, SCIENTIFIC_RESEARCH_VALIDATION } from '@/const/admin/scientific-research';
import { isSafeLinkUrl } from '@/utils/functions/link-url/link-url';

const HTTP_URL = /^https?:\/\//i;
const HAS_SCHEME = /^(?:[a-z][a-z0-9+.-]*:\/\/|mailto:|tel:)/i;
const OVER_LIMIT_ERROR = ' ';

const { TITLE_REQUIRED, DESCRIPTION_REQUIRED, INVALID_URL, RESOURCE_REQUIRED } = SCIENTIFIC_RESEARCH_TEXT.VALIDATION;

export const normalizeExternalUrl = (value: string): string => {
    const v = value.trim();
    return v && !HAS_SCHEME.test(v) ? `https://${v}` : v;
};

const createRequiredTextValidator =
    (requiredMessage: string, max: number) =>
    (value: string): string | undefined => {
        const v = value.trim();
        if (!v) return requiredMessage;
        return v.length > max ? OVER_LIMIT_ERROR : undefined;
    };

export const SCIENTIFIC_RESEARCH_VALIDATION_FUNCTIONS = {
    validateTitle: createRequiredTextValidator(TITLE_REQUIRED, SCIENTIFIC_RESEARCH_VALIDATION.title.max),
    validateDescription: createRequiredTextValidator(
        DESCRIPTION_REQUIRED,
        SCIENTIFIC_RESEARCH_VALIDATION.description.max,
    ),
    validateUrl: (value: string): string | undefined => {
        const v = normalizeExternalUrl(value);
        if (!v) return undefined;
        return HTTP_URL.test(v) && isSafeLinkUrl(v) ? undefined : INVALID_URL;
    },
    validateResource: (hasPdf: boolean, url: string): string | undefined =>
        hasPdf || url.trim() ? undefined : RESOURCE_REQUIRED,
};
