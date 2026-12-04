import DOMPurify from 'dompurify';
import { enforceSafeAnchors, LINK_ALLOWED_ATTR, SAFE_LINK_URI_REGEXP } from '@/utils/functions/link-url/link-url';
import {
    ALLOW_LINKS_BY_DEFAULT,
    getEditorAllowedTags,
    INLINE_SELECTOR,
} from '@/utils/functions/rich-text-policy/rich-text-policy';

export interface SanitizeHtmlOptions {
    /** Keeps safe links. Without it, links are unwrapped to their text. */
    allowLinks?: boolean;
}

const removeEmptyTags = (container: Element): void => {
    container.querySelectorAll(INLINE_SELECTOR).forEach((el) => {
        const text = el.textContent ?? '';
        if (!text.trim()) {
            el.replaceWith(document.createTextNode(text));
        }
    });

    container.querySelectorAll('p').forEach((p) => {
        const text = p.textContent ?? '';
        if (!text.trim()) {
            p.remove();
        }
    });
};

const unwrapRedundant = (container: Element, outer: 'B' | 'I', inner: 'strong' | 'em'): void => {
    container.querySelectorAll(`${outer.toLowerCase()} > ${inner}`).forEach((child) => {
        const parent = child.parentElement;
        if (parent?.tagName === outer) parent.replaceWith(child);
    });
};

const preserveSpaces = (node: Node): void => {
    if (node.nodeType === Node.TEXT_NODE && node.textContent) {
        node.textContent = node.textContent.replace(/ {2,}/g, (match) => ' ' + '\u00A0'.repeat(match.length - 1));
    }
    node.childNodes.forEach(preserveSpaces);
};

export const sanitizeHtml = (
    html: string,
    { allowLinks = ALLOW_LINKS_BY_DEFAULT }: SanitizeHtmlOptions = {},
): string => {
    if (!html) return '';

    // 1. Sanitize first. DOMPurify parses in an inert document, so nothing in `html` can run or load.
    //    Attributes other than the link ones (class, style, ...) and unknown tags (span, style, head, ...)
    //    are dropped here; their text stays, except for script/style content.
    const fragment = DOMPurify.sanitize(html, {
        ALLOWED_TAGS: getEditorAllowedTags(allowLinks),
        ALLOWED_ATTR: allowLinks ? LINK_ALLOWED_ATTR : [],
        ALLOWED_URI_REGEXP: SAFE_LINK_URI_REGEXP,
        RETURN_DOM_FRAGMENT: true,
    });

    // 2. Work on the already safe tree. There is no serialize-and-reparse step that mutation XSS could use.
    const container = document.createElement('div');
    container.appendChild(fragment);

    unwrapRedundant(container, 'B', 'strong');
    unwrapRedundant(container, 'I', 'em');
    preserveSpaces(container);
    removeEmptyTags(container);
    // Unwraps unsafe links and sets target/rel on the rest (DOMPurify may keep hrefs the URI regexp allows).
    enforceSafeAnchors(container);

    return container.innerHTML;
};
