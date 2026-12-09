/** The single source of truth for what rich text may contain. */
export const INLINE_FORMAT_TAGS = ['strong', 'em', 'b', 'i'] as const;
export const LINK_TAG = 'a';

export const EDITOR_ALLOWED_TAGS = ['p', ...INLINE_FORMAT_TAGS, 'br'] as const;
export const PUBLIC_ALLOWED_TAGS = [...INLINE_FORMAT_TAGS, 'br', 'span'] as const;
export const PUBLIC_ALLOWED_ATTR = ['class'] as const;

/** Elements that spaces collapse across (links count as formatting). */
export const INLINE_SELECTOR = [...INLINE_FORMAT_TAGS, LINK_TAG].join(', ');
export const INLINE_NODE_NAMES: ReadonlySet<string> = new Set(
    [...INLINE_FORMAT_TAGS, LINK_TAG].map((tag) => tag.toUpperCase()),
);

export const getEditorAllowedTags = (allowLinks: boolean): string[] =>
    allowLinks ? [...EDITOR_ALLOWED_TAGS, LINK_TAG] : [...EDITOR_ALLOWED_TAGS];

export const ALLOW_LINKS_BY_DEFAULT = true;
