import DOMPurify from 'dompurify';

export const LINK_TARGET = '_blank';
export const LINK_REL = 'noopener noreferrer';
/** The attributes of every link created in the editor. */
export const SAFE_LINK_PROTOCOLS = ['http:', 'https:', 'mailto:', 'tel:'] as const;
export const LINK_ALLOWED_ATTR = ['href', 'target', 'rel'];
// For DOMPurify's ALLOWED_URI_REGEXP. enforceSafeAnchors re-validates every href afterwards.
export const SAFE_LINK_URI_REGEXP = /^(?:https?:|mailto:|tel:)/i;

// Dots are left out of the scheme so that "example.com:8080" is treated as a host, not a scheme.
const SCHEME = /^[a-z][a-z\d+-]*:/i;
const RELATIVE_PREFIX = /^[/.#?]/;
const EMAIL = /^[^\s@/:]+@[^\s@/:]+\.[^\s@/:]+$/;
const PHONE = /^\+?[\d\s()-]+$/;
const MIN_PHONE_DIGITS = 5;
const WHITESPACE = /\s/;
// The authority as written: everything after "//" up to the first "/", "?" or "#".
const WRITTEN_AUTHORITY = /^https?:\/\/([^/?#]*)/i;
const DOTTED_QUAD = /^(?:\d{1,3}\.){3}\d{1,3}$/;
// A top-level domain: two or more letters of any script, or a punycode ("xn--") label.
// Built with the constructor because the TypeScript target (es5) rejects the "u" flag in literals.
const TOP_LEVEL_DOMAIN = new RegExp('^(?:\\p{L}{2,}|xn--[a-z\\d-]+)$', 'iu');

// One label of a domain: letters, digits and inner hyphens ("exa_mple", "exa!mple", zero-width characters fail).
const HOST_LABEL = new RegExp('^[\\p{L}\\p{N}](?:[\\p{L}\\p{N}-]*[\\p{L}\\p{N}])?$', 'u');
const TEL_NUMBER = /^\+?\d{5,15}$/;
export const MAX_URL_LENGTH = 8192;

/** An explicit dotted-quad IPv4 address, or a domain whose labels are valid and whose top-level domain is letters. */
const isValidHostname = (host: string): boolean => {
    if (DOTTED_QUAD.test(host)) return true;

    const labels = host.split('.');

    return (
        labels.length > 1 &&
        labels.every((label) => HOST_LABEL.test(label)) &&
        TOP_LEVEL_DOMAIN.test(labels[labels.length - 1])
    );
};

/** The host as the user wrote it, before the URL parser rewrites it. */
const getWrittenHost = (url: string): string | undefined => {
    const authority = WRITTEN_AUTHORITY.exec(url)?.[1];
    return authority?.slice(authority.lastIndexOf('@') + 1).split(':')[0];
};

const isControlCharacter = (char: string) => {
    const code = char.charCodeAt(0);
    return code <= 0x1f || (code >= 0x7f && code <= 0x9f);
};

const hasWhitespaceOrControlCharacters = (value: string) =>
    WHITESPACE.test(value) || Array.from(value).some(isControlCharacter);

/**
 * Turns user input into an absolute URL: "example.com" → "https://example.com",
 * "a@b.com" → "mailto:a@b.com", "+380 (67) 123-45-67" → "tel:+380671234567".
 * Relative input ("/x", "./x", "#x", "?x", "//host") is returned unchanged so validation rejects it.
 */
export const normalizeLinkUrl = (raw: string): string => {
    const value = raw.trim();

    if (!value || SCHEME.test(value) || RELATIVE_PREFIX.test(value)) return value;

    if (EMAIL.test(value)) return `mailto:${value}`;

    const digits = value.replace(/\D/g, '');
    if (PHONE.test(value) && digits.length >= MIN_PHONE_DIGITS) {
        return `tel:${value.startsWith('+') ? '+' : ''}${digits}`;
    }

    return `https://${value}`;
};

const isHttpUrl = (href: string) => /^https?:/i.test(href);

/** A new tab only for web links; mailto: and tel: get no target/rel. */
export const getLinkAttributes = (href: string): { target?: string; rel?: string } =>
    isHttpUrl(href) ? { target: LINK_TARGET, rel: LINK_REL } : {};

/**
 * Accepts only absolute http(s) URLs whose host is a domain with a letter top-level domain
 * ("example.com", "приклад.укр") or a dotted-quad IPv4 address, and non-empty mailto:/tel: links.
 */
export const isSafeLinkUrl = (url: string): boolean => {
    // The URL parser reads "\" as "/", so the host it sees can differ from the written one.
    if (!url || url.length > MAX_URL_LENGTH || hasWhitespaceOrControlCharacters(url) || url.includes('\\')) {
        return false;
    }

    let parsed: URL;
    try {
        parsed = new URL(url);
    } catch {
        return false;
    }

    switch (parsed.protocol) {
        case 'http:':
        case 'https:': {
            // "https://google.com@evil.com" looks like google.com but leads to evil.com.
            if (parsed.username || parsed.password) return false;

            // The parser turns hosts such as "1234" or "1.5" into IPv4 addresses, so the written host
            // is checked too. Both go through the same check, so they cannot disagree.
            const writtenHost = getWrittenHost(url);
            return writtenHost !== undefined && isValidHostname(writtenHost) && isValidHostname(parsed.hostname);
        }
        case 'mailto:':
            // No "?bcc=...&body=..." : the link may only name one address.
            return !parsed.search && !parsed.hash && EMAIL.test(parsed.pathname);
        case 'tel:':
            return TEL_NUMBER.test(parsed.pathname);
        default:
            return false;
    }
};

const unwrap = (element: Element) => element.replaceWith(...Array.from(element.childNodes));

/**
 * Scoped DOM post-processing for sanitized HTML (an alternative to a global DOMPurify hook):
 * unwraps unsafe or blank links and forces target/rel on the rest, removing every other attribute.
 */
export const enforceSafeAnchors = (container: ParentNode): void => {
    container.querySelectorAll('a').forEach((anchor) => {
        const href = anchor.getAttribute('href') ?? '';

        if (!isSafeLinkUrl(href) || !anchor.textContent?.trim()) {
            unwrap(anchor);
            return;
        }

        Array.from(anchor.attributes).forEach(({ name }) => {
            if (name !== 'href') anchor.removeAttribute(name);
        });
        Object.entries(getLinkAttributes(href)).forEach(([name, value]) => anchor.setAttribute(name, value));
    });
};

/** DOMPurify with the given tags plus safe links, followed by enforceSafeAnchors. */
export const sanitizeWithSafeLinks = (
    html: string,
    allowedTags: readonly string[],
    extraAllowedAttr: readonly string[] = [],
): string => {
    const fragment = DOMPurify.sanitize(html, {
        ALLOWED_TAGS: [...allowedTags, 'a'],
        ALLOWED_ATTR: [...extraAllowedAttr, ...LINK_ALLOWED_ATTR],
        ALLOWED_URI_REGEXP: SAFE_LINK_URI_REGEXP,
        RETURN_DOM_FRAGMENT: true,
    });

    enforceSafeAnchors(fragment);

    const container = document.createElement('div');
    container.appendChild(fragment);
    return container.innerHTML;
};

export const unwrapAnchors = (container: ParentNode): void => {
    container.querySelectorAll('a').forEach(unwrap);
};
