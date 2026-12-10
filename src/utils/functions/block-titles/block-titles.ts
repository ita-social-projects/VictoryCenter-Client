import i18n from '@/locales/i18n';
import { BLOCK_TITLE_DEFAULTS, BlockTitleKey } from '@/const/common/block-titles';
import { DEFAULT_LOCALE, LOCALES } from '@/const/common/locales';
import { PublicBlockTitle } from '@/types/common/block-titles';

export const getSavedBlockTitle = (
    blockTitles: PublicBlockTitle[],
    key: BlockTitleKey,
    locale: string,
): string | undefined => {
    const blockTitle = blockTitles.find((item) => item.key === key);

    if (locale === DEFAULT_LOCALE) return blockTitle?.title;

    return blockTitle?.localizations.find((localization) => localization.language.code === locale)?.title;
};

export const getDefaultBlockTitle = (key: BlockTitleKey, locale: string): string | undefined =>
    LOCALES.includes(locale) ? i18n.t(BLOCK_TITLE_DEFAULTS[key], { lng: locale }) : undefined;

export const getBlockTitle = (blockTitles: PublicBlockTitle[], key: BlockTitleKey, locale: string): string =>
    getSavedBlockTitle(blockTitles, key, locale) ||
    getDefaultBlockTitle(key, locale) ||
    getBlockTitle(blockTitles, key, DEFAULT_LOCALE);
