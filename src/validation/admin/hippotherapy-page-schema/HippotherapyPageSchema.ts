import * as Yup from 'yup';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { HIPPOTHERAPY_PAGE_TEXT } from '@/const/admin/hippotherapy-page';
import { HippotherapyPageContentModel } from '@/types/admin/hippotherapy-page';
import { getPlainTextFromHtml } from '@/utils/functions/get-plain-text-from-html/get-plain-text-from-html';
import { isSafeLinkUrl, normalizeLinkUrl } from '@/utils/functions/link-url/link-url';

export const HippotherapyPageTextSchema = (length: number) =>
    Yup.object({
        text: Yup.string()
            .required(COMMON_TEXT_ADMIN.VALIDATION_MESSAGE.FIELD_REQUIRED)
            .min(length, COMMON_TEXT_ADMIN.VALIDATION_MESSAGE.getMinError(length)),
    });

export const isValidReferenceUrl = (value: string): boolean => {
    const href = normalizeLinkUrl(value);
    return /^https?:/i.test(href) && isSafeLinkUrl(href);
};

export const HIPPOTHERAPY_PAGE_VALIDATION_FUNCTIONS = {
    validateText: (
        value: string | null,
        length: number = HIPPOTHERAPY_PAGE_TEXT.MIN_TEXT_LENGTH,
    ): string | undefined => {
        try {
            HippotherapyPageTextSchema(length).validateSyncAt('text', { text: value });
            return undefined;
        } catch (error: any) {
            return error.message;
        }
    },
    validateReferenceUrl: (value: string): string | undefined => {
        const lengthError = HIPPOTHERAPY_PAGE_VALIDATION_FUNCTIONS.validateText(
            value,
            HIPPOTHERAPY_PAGE_TEXT.MIN_REFERENCE_URL_LENGTH,
        );
        if (lengthError) return lengthError;

        return isValidReferenceUrl(value) ? undefined : HIPPOTHERAPY_PAGE_TEXT.INVALID_REFERENCE_URL;
    },
};

const isValidText = (value: string, minLength?: number): boolean =>
    !HIPPOTHERAPY_PAGE_VALIDATION_FUNCTIONS.validateText(value, minLength);

const isValidHtmlText = (value: string, minLength?: number): boolean =>
    isValidText(getPlainTextFromHtml(value), minLength);

const isValidTitle = (value: string): boolean => isValidHtmlText(value, HIPPOTHERAPY_PAGE_TEXT.MIN_TITLE_LENGTH);

const isValidOptionalHtmlText = (value: string): boolean =>
    !getPlainTextFromHtml(value).trim() || isValidHtmlText(value);

export const isHippotherapyPageContentValid = (content: HippotherapyPageContentModel): boolean => {
    return (
        isValidTitle(content.introSection.title) &&
        isValidHtmlText(content.introSection.description) &&
        isValidTitle(content.descriptionSection.title) &&
        isValidHtmlText(content.descriptionSection.description) &&
        isValidHtmlText(content.quoteSection.quoteText) &&
        isValidOptionalHtmlText(content.quoteSection.authorName) &&
        isValidTitle(content.hippoventionSection.title) &&
        isValidHtmlText(content.hippoventionSection.description) &&
        isValidTitle(content.hippoventionCenterSection.title) &&
        isValidOptionalHtmlText(content.hippoventionCenterSection.description) &&
        isValidHtmlText(content.hippoventionCenterSection.pros) &&
        isValidTitle(content.advantagesSection.title) &&
        content.advantagesSection.cards.every((card) => isValidHtmlText(card.description)) &&
        isValidTitle(content.analysisSection.title) &&
        isValidHtmlText(content.analysisSection.description) &&
        isValidTitle(content.scientificReferencesSection.title) &&
        isValidHtmlText(content.scientificReferencesSection.description) &&
        content.scientificReferencesSection.scientificReferences.every(
            (reference) =>
                isValidText(reference.name, HIPPOTHERAPY_PAGE_TEXT.MIN_REFERENCE_NAME_LENGTH) &&
                !HIPPOTHERAPY_PAGE_VALIDATION_FUNCTIONS.validateReferenceUrl(reference.url.trim()),
        ) &&
        isValidHtmlText(content.anotherQuoteSection.quoteText) &&
        isValidOptionalHtmlText(content.anotherQuoteSection.authorName) &&
        isValidTitle(content.participantsSection.title) &&
        content.participantsSection.cards.every((card) => isValidHtmlText(card.description)) &&
        isValidTitle(content.ethicsSection.title) &&
        isValidHtmlText(content.ethicsSection.description) &&
        content.ethicsSection.principles.every((principle) => isValidHtmlText(principle.text))
    );
};
