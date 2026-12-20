export const isExternalLink = (href: string): boolean => {
    return /^(https?:\/\/|mailto:|tel:)/.test(href);
};

export const isHttpOrHttpsUrl = (value: string | null | undefined): boolean => {
    if (!value) return false;

    try {
        const url = new URL(value);
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
        return false;
    }
};

// `new URL` silently repairs inputs like `https:example.org` that the backend rejects, so require the `//` explicitly.
const EXPLICIT_HTTP_PREFIX = /^https?:\/\/[^/\\]/i;

export const isSafeExternalUrl = (value: string | null | undefined): boolean => {
    if (!value) return false;

    const trimmedValue = value.trim();
    if (!EXPLICIT_HTTP_PREFIX.test(trimmedValue)) return false;

    try {
        const url = new URL(trimmedValue);
        return (
            (url.protocol === 'http:' || url.protocol === 'https:') &&
            url.hostname.length > 0 &&
            url.username === '' &&
            url.password === ''
        );
    } catch {
        return false;
    }
};
