import { SCIENTIFIC_RESEARCH_TEXT, SCIENTIFIC_RESEARCH_VALIDATION } from '@/const/admin/scientific-research';
import { isSafeLinkUrl } from '@/utils/functions/link-url/link-url';

const HTTP_URL = /^https?:\/\//i;
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

export const normalizeExternalUrl = (value: string): string => {
    const v = value.trim();
    return v && !HAS_SCHEME.test(v) ? `https://${v}` : v;
};

export const SCIENTIFIC_RESEARCH_VALIDATION_FUNCTIONS = {
    validateTitle: (value: string): string | undefined => {
        const v = value.trim();
        if (!v) return SCIENTIFIC_RESEARCH_TEXT.VALIDATION.TITLE_REQUIRED;
        return v.length > SCIENTIFIC_RESEARCH_VALIDATION.title.max ? ' ' : undefined;
    },
    validateUrl: (value: string): string | undefined => {
        const v = normalizeExternalUrl(value);
        if (!v) return undefined;
        return HTTP_URL.test(v) && isSafeLinkUrl(v) ? undefined : SCIENTIFIC_RESEARCH_TEXT.VALIDATION.INVALID_URL;
    },
    validateResource: (hasPdf: boolean, url: string): string | undefined =>
        hasPdf || url.trim() ? undefined : SCIENTIFIC_RESEARCH_TEXT.VALIDATION.RESOURCE_REQUIRED,
};
