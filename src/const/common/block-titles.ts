export const BLOCK_TITLE_KEYS = {
    PUBLICATIONS_REVIEWS: 'publications-reviews',
    PUBLICATIONS_VIDEO_REVIEWS: 'publications-video-reviews',
} as const;

export type BlockTitleKey = (typeof BLOCK_TITLE_KEYS)[keyof typeof BLOCK_TITLE_KEYS];

export const BLOCK_TITLE_DEFAULTS = {
    [BLOCK_TITLE_KEYS.PUBLICATIONS_REVIEWS]: 'successPage:REVIEWS.TITLE',
    [BLOCK_TITLE_KEYS.PUBLICATIONS_VIDEO_REVIEWS]: 'successPage:VIDEO_SECTION.TITLE',
} as const satisfies Record<BlockTitleKey, string>;
