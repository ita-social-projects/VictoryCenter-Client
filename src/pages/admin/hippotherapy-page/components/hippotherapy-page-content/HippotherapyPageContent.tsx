import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useAdminClient } from '@/hooks/admin/use-admin-client/useAdminClient';
import { useDataFetch } from '@/hooks/common/use-data-fetch/useDataFetch';
import { useLocalizationToolkit } from '@/hooks/admin/use-localization-toolkit/useLocalizationToolkit';
import { useToast } from '@/contexts/admin/toast-context-provider/ToastContextProvider';
import { HippotherapyPageApi } from '@/services/api/admin/hippotherapy-page/hippotherapy-page-api';
import {
    HippotherapyGallerySectionContent,
    HippotherapyImageValue,
    HippotherapyPageContentModel,
    HippotherapyPageLocalization,
    HippotherapyPageLocalizationBlock,
} from '@/types/admin/hippotherapy-page';
import { isHippotherapyPageContentValid } from '@/validation/admin/hippotherapy-page-schema/HippotherapyPageSchema';
import {
    HIPPOTHERAPY_PAGE_ADVANTAGES_CARDS_COUNT,
    HIPPOTHERAPY_PAGE_ADVANTAGES_DEFAULT_IMAGES,
    HIPPOTHERAPY_PAGE_DEFAULT_IMAGE_STYLES,
    HIPPOTHERAPY_PAGE_TEXT,
} from '@/const/admin/hippotherapy-page';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { ToastType } from '@/types/admin/toast';
import { normalizeHtml } from '@/utils/functions/normalize-html/normalize-html';
import { getImageSrc } from '@/utils/functions/image-helper/image-helper';
import { getPlainTextFromHtml } from '@/utils/functions/get-plain-text-from-html/get-plain-text-from-html';
import { InlineLoader } from '@/components/common/inline-loader/InlineLoader';
import { ToastContainer } from '@/components/admin/toast/toast-container/ToastContainer';
import { ConfirmationModal } from '@/components/admin/confirmation-modal/ConfirmationModal';
import { Button } from '@/components/admin/button/Button';
import { IntroBannerSection } from '../sections/intro-banner-section/IntroBannerSection';
import { TextCardSection } from '../sections/text-card-section/TextCardSection';
import { HippotherapyQuoteSection } from '../sections/hippotherapy-quote-section/HippotherapyQuoteSection';
import { HippoventionCenterSection } from '../sections/hippovention-center-section/HippoventionCenterSection';
import { GallerySection } from '../sections/gallery-section/GallerySection';
import { ScientificReferencesSection } from '../sections/scientific-references-section/ScientificReferencesSection';
import { EthicsSection } from '../sections/ethics-section/EthicsSection';
import {
    HippotherapyTranslationSubBlock,
    TranslateHippotherapySectionModal,
} from '../translate-section-modal/TranslateHippotherapySectionModal';
import './HippotherapyPageContent.scss';
import { EntityLocalization } from '@/types/common/language';
import { LanguageToolkit } from '@/components/admin/language-toolkit/LanguageToolkit';
import { DEFAULT_LOCALE } from '@/const/common/locales';
import { applyHippotherapyLocalization } from '@/utils/functions/hippotherapy-page/apply-localization';
import { HippotherapyReadOnlyContext } from '@/pages/admin/hippotherapy-page/context/HippotherapyReadOnlyContext';
import { normalizeLinkUrl } from '@/utils/functions/link-url/link-url';

interface TranslationTarget {
    block: HippotherapyPageLocalizationBlock;
    subBlock?: HippotherapyTranslationSubBlock | null;
    targetResearchLocalId?: string | null;
}

const findLocalization = (
    content: HippotherapyPageContentModel | null,
    language: { code: string; id: number } | null | undefined,
): HippotherapyPageLocalization | null => {
    if (!content?.localizations || !language) return null;
    return (
        content.localizations.find((loc) => loc.language?.code === language.code || loc.language?.id === language.id) ??
        null
    );
};

const normalizeContent = (content: HippotherapyPageContentModel): HippotherapyPageContentModel => ({
    localizations: [],
    translationStatuses: [],
    introSection: {
        ...content.introSection,
        title: normalizeHtml(content.introSection.title),
        description: normalizeHtml(content.introSection.description),
    },
    descriptionSection: {
        ...content.descriptionSection,
        title: normalizeHtml(content.descriptionSection.title),
        description: normalizeHtml(content.descriptionSection.description),
    },
    quoteSection: {
        ...content.quoteSection,
        quoteText: normalizeHtml(content.quoteSection.quoteText),
        authorName: normalizeHtml(content.quoteSection.authorName),
    },
    hippoventionSection: {
        ...content.hippoventionSection,
        title: normalizeHtml(content.hippoventionSection.title),
        description: normalizeHtml(content.hippoventionSection.description),
    },
    hippoventionCenterSection: {
        ...content.hippoventionCenterSection,
        title: normalizeHtml(content.hippoventionCenterSection.title),
        description: normalizeHtml(content.hippoventionCenterSection.description),
        pros: normalizeHtml(content.hippoventionCenterSection.pros),
    },
    advantagesSection: {
        ...content.advantagesSection,
        title: normalizeHtml(content.advantagesSection.title),
        cards: content.advantagesSection.cards.map((card) => ({
            ...card,
            description: normalizeHtml(card.description),
        })),
    },
    analysisSection: {
        ...content.analysisSection,
        title: normalizeHtml(content.analysisSection.title),
        description: normalizeHtml(content.analysisSection.description),
    },
    scientificReferencesSection: {
        ...content.scientificReferencesSection,
        title: normalizeHtml(content.scientificReferencesSection.title),
        description: normalizeHtml(content.scientificReferencesSection.description),
        scientificReferences: content.scientificReferencesSection.scientificReferences.map((reference) => ({
            ...reference,
            url: normalizeLinkUrl(reference.url),
        })),
    },
    anotherQuoteSection: {
        ...content.anotherQuoteSection,
        quoteText: normalizeHtml(content.anotherQuoteSection.quoteText),
        authorName: normalizeHtml(content.anotherQuoteSection.authorName),
    },
    participantsSection: {
        ...content.participantsSection,
        title: normalizeHtml(content.participantsSection.title),
        cards: content.participantsSection.cards.map((card) => ({
            ...card,
            description: normalizeHtml(card.description),
        })),
    },
    ethicsSection: {
        ...content.ethicsSection,
        title: normalizeHtml(content.ethicsSection.title),
        description: normalizeHtml(content.ethicsSection.description),
        principles: content.ethicsSection.principles.map((principle) => ({
            ...principle,
            text: normalizeHtml(principle.text),
        })),
    },
});

const hasDraftImage = (content: HippotherapyPageContentModel, errorKey: string): boolean => {
    const [sectionKey, cardIndex] = errorKey.split('-');
    const section = content[sectionKey as keyof HippotherapyPageContentModel];
    const imageValue =
        cardIndex === undefined
            ? (section as HippotherapyImageValue)
            : (section as HippotherapyGallerySectionContent).cards[Number(cardIndex)];

    return Boolean(imageValue?.image);
};

const createBlankHippotherapyPageContent = (): HippotherapyPageContentModel => ({
    localizations: [],
    translationStatuses: [],
    introSection: { id: -1, title: '', description: '', image: null, imageId: null },
    descriptionSection: { id: -1, title: '', description: '' },
    quoteSection: { id: -1, quoteText: '', authorName: '', image: null, imageId: null },
    hippoventionSection: { id: -1, title: '', description: '' },
    hippoventionCenterSection: {
        id: -1,
        title: '',
        description: '',
        pros: '',
        image: null,
        imageId: null,
    },
    advantagesSection: {
        id: -1,
        title: '',
        cards: Array.from({ length: HIPPOTHERAPY_PAGE_ADVANTAGES_CARDS_COUNT }, () => ({
            id: -1,
            description: '',
            image: null,
            imageId: null,
        })),
    },
    analysisSection: { id: -1, title: '', description: '' },
    scientificReferencesSection: {
        id: -1,
        title: '',
        description: '',
        scientificReferences: [{ localId: crypto.randomUUID(), id: -1, name: '', url: '' }],
    },
    anotherQuoteSection: { id: -1, quoteText: '', authorName: '', image: null, imageId: null },
    participantsSection: {
        id: -1,
        title: '',
        cards: Array.from({ length: 4 }, () => ({ id: -1, description: '', image: null, imageId: null })),
    },
    ethicsSection: {
        id: -1,
        title: '',
        description: '',
        principles: Array.from({ length: 4 }, () => ({ id: -1, text: '' })),
        image: null,
        imageId: null,
    },
});

const isNotFoundError = (error: unknown): boolean => axios.isAxiosError(error) && error.response?.status === 404;
const EMPTY_LOCALIZATIONS: EntityLocalization[] = [];

const hasRichTextContent = (value?: string | null): boolean => Boolean(value && getPlainTextFromHtml(value).trim());

const hasTextCardTranslation = (section?: { title?: string | null; description?: string | null } | null): boolean =>
    hasRichTextContent(section?.title) || hasRichTextContent(section?.description);

const hasIntroTranslation = (localization: HippotherapyPageLocalization | null): boolean =>
    hasTextCardTranslation(localization?.introSection);

const hasDescriptionTranslation = (localization: HippotherapyPageLocalization | null): boolean =>
    hasTextCardTranslation(localization?.descriptionSection);

const hasQuoteTranslation = (localization: HippotherapyPageLocalization | null): boolean =>
    hasRichTextContent(localization?.quoteSection?.quoteText);

const hasHippoventionTranslation = (localization: HippotherapyPageLocalization | null): boolean =>
    hasTextCardTranslation(localization?.hippoventionSection);

const hasAnalysisTranslation = (localization: HippotherapyPageLocalization | null): boolean =>
    hasTextCardTranslation(localization?.analysisSection);

const hasAnotherQuoteTranslation = (localization: HippotherapyPageLocalization | null): boolean =>
    hasRichTextContent(localization?.anotherQuoteSection?.quoteText);

const hasScientificGeneralTranslation = (localization: HippotherapyPageLocalization | null): boolean =>
    hasTextCardTranslation(localization?.scientificReferencesSection);

const hasAdvantagesTranslation = (localization: HippotherapyPageLocalization | null): boolean =>
    Boolean(
        getPlainTextFromHtml(localization?.advantagesSection?.title ?? '').trim() ||
            localization?.advantagesSection?.cards?.some((card) => getPlainTextFromHtml(card.description ?? '').trim()),
    );

const hasParticipantsTranslation = (localization: HippotherapyPageLocalization | null): boolean =>
    Boolean(
        getPlainTextFromHtml(localization?.participantsSection?.title ?? '').trim() ||
            localization?.participantsSection?.cards?.some((card) =>
                getPlainTextFromHtml(card.description ?? '').trim(),
            ),
    );

const hasScientificReferenceTranslation = (
    localization: HippotherapyPageLocalization | null,
    referenceId: number | null,
): boolean => {
    if (referenceId === null || !localization?.scientificReferencesSection?.references) {
        return false;
    }
    return localization.scientificReferencesSection.references.some(
        (ref) => ref.referenceId === referenceId && Boolean(ref.name?.trim()),
    );
};

const hasEthicsTranslation = (localization: HippotherapyPageLocalization | null): boolean =>
    Boolean(
        getPlainTextFromHtml(localization?.ethicsSection?.title ?? '').trim() ||
            getPlainTextFromHtml(localization?.ethicsSection?.description ?? '').trim() ||
            localization?.ethicsSection?.principles?.some((principle) =>
                getPlainTextFromHtml(principle.text ?? '').trim(),
            ),
    );

const hasHippoventionCenterTranslation = (localization: HippotherapyPageLocalization | null): boolean =>
    Boolean(
        hasRichTextContent(localization?.hippoventionCenterSection?.title) ||
            hasRichTextContent(localization?.hippoventionCenterSection?.pros) ||
            hasRichTextContent(localization?.hippoventionCenterSection?.description),
    );

export const HippotherapyPageContent = () => {
    const client = useAdminClient();
    const { addToast } = useToast();

    const [fetchedContent, setFetchedContent] = useState<HippotherapyPageContentModel | null>(null);
    const [draftContent, setDraftContent] = useState<HippotherapyPageContentModel | null>(null);
    const [isConfirmationModalOpen, setConfirmationModalOpen] = useState(false);
    const [isPublishing, setIsPublishing] = useState(false);
    const [hasPublished, setHasPublished] = useState(false);
    const [translationTarget, setTranslationTarget] = useState<TranslationTarget | null>(null);

    const setLanguagesErrorState = useCallback(
        (message: string) => {
            addToast(message, ToastType.Error);
        },
        [addToast],
    );

    const { allLanguages, translationLanguages, selectedLanguage, onLanguageChange } = useLocalizationToolkit({
        setErrorState: setLanguagesErrorState,
    });

    const isReadOnlyLanguage = !!selectedLanguage && selectedLanguage.code !== DEFAULT_LOCALE;

    const englishLanguage = useMemo(
        () => translationLanguages.find((lang) => lang.code === 'en'),
        [translationLanguages],
    );

    const targetLocalization = useMemo(
        () => findLocalization(fetchedContent, englishLanguage),
        [fetchedContent, englishLanguage],
    );

    const selectedLocalization = useMemo(() => {
        if (!isReadOnlyLanguage) return null;
        return findLocalization(fetchedContent, selectedLanguage);
    }, [fetchedContent, isReadOnlyLanguage, selectedLanguage]);

    const displayContent = useMemo(() => {
        if (!isReadOnlyLanguage) return draftContent;
        const base = fetchedContent ?? draftContent;
        return base ? applyHippotherapyLocalization(base, selectedLocalization) : null;
    }, [fetchedContent, draftContent, isReadOnlyLanguage, selectedLocalization]);

    const advantageDescriptionImages = useMemo(
        () =>
            Array.from({ length: HIPPOTHERAPY_PAGE_ADVANTAGES_CARDS_COUNT }, (_, index) => {
                const cardImage = fetchedContent?.advantagesSection.cards[index]?.image;
                return getImageSrc(cardImage) || HIPPOTHERAPY_PAGE_ADVANTAGES_DEFAULT_IMAGES[index];
            }),
        [fetchedContent],
    );

    const participantsDescriptionImages = useMemo(
        () =>
            Array.from({ length: HIPPOTHERAPY_PAGE_ADVANTAGES_CARDS_COUNT }, (_, index) => {
                const cardImage = fetchedContent?.participantsSection.cards[index]?.image;
                return getImageSrc(cardImage) || HIPPOTHERAPY_PAGE_ADVANTAGES_DEFAULT_IMAGES[index];
            }),
        [fetchedContent],
    );

    const localizationsByBlock = useMemo(() => {
        const result = new Map<HippotherapyPageLocalizationBlock, EntityLocalization[]>();

        (fetchedContent?.translationStatuses ?? []).forEach(({ block, languageId, translationStatus }) => {
            if (translationStatus === null) return;

            const language = translationLanguages.find((lang) => lang.id === languageId);
            if (!language) return;

            const items = result.get(block) ?? [];
            items.push({ language, translationStatus } as EntityLocalization);
            result.set(block, items);
        });

        return result;
    }, [fetchedContent, translationLanguages]);

    const getLocalizations = useCallback(
        (block: HippotherapyPageLocalizationBlock): EntityLocalization[] =>
            localizationsByBlock.get(block) ?? EMPTY_LOCALIZATIONS,
        [localizationsByBlock],
    );

    const getContent = useCallback(async () => HippotherapyPageApi.get(client), [client]);

    const {
        data: content,
        error,
        isLoading,
        refetch,
    } = useDataFetch<HippotherapyPageContentModel | null>({
        initialData: null,
        fetchHandler: getContent,
        autoFetchDependencies: [getContent],
    });

    useEffect(() => {
        if (content) {
            setFetchedContent(content);
            setDraftContent(content);
        } else if (isNotFoundError(error)) {
            const blankContent = createBlankHippotherapyPageContent();
            setFetchedContent(blankContent);
            setDraftContent(blankContent);
        }
    }, [content, error]);

    const normalizedFetchedContent = useMemo(
        () => (fetchedContent ? JSON.stringify(normalizeContent(fetchedContent)) : null),
        [fetchedContent],
    );
    const normalizedDraftContent = useMemo(
        () => (draftContent ? JSON.stringify(normalizeContent(draftContent)) : null),
        [draftContent],
    );

    const isPublishButtonActive = useMemo(() => {
        if (!normalizedFetchedContent || !normalizedDraftContent) return false;
        return normalizedFetchedContent !== normalizedDraftContent;
    }, [normalizedFetchedContent, normalizedDraftContent]);

    const isFormValid = useMemo(
        () => (draftContent ? isHippotherapyPageContentValid(draftContent) : false),
        [draftContent],
    );

    const handleSectionChange = useCallback(
        <K extends keyof HippotherapyPageContentModel>(key: K, value: HippotherapyPageContentModel[K]) => {
            setDraftContent((prev) => (prev ? { ...prev, [key]: value } : prev));
        },
        [],
    );

    const sectionHandlers = useMemo(
        () => ({
            introSection: (value: HippotherapyPageContentModel['introSection']) =>
                handleSectionChange('introSection', value),
            descriptionSection: (value: HippotherapyPageContentModel['descriptionSection']) =>
                handleSectionChange('descriptionSection', value),
            quoteSection: (value: HippotherapyPageContentModel['quoteSection']) =>
                handleSectionChange('quoteSection', value),
            hippoventionSection: (value: HippotherapyPageContentModel['hippoventionSection']) =>
                handleSectionChange('hippoventionSection', value),
            hippoventionCenterSection: (value: HippotherapyPageContentModel['hippoventionCenterSection']) =>
                handleSectionChange('hippoventionCenterSection', value),
            advantagesSection: (value: HippotherapyPageContentModel['advantagesSection']) =>
                handleSectionChange('advantagesSection', value),
            analysisSection: (value: HippotherapyPageContentModel['analysisSection']) =>
                handleSectionChange('analysisSection', value),
            scientificReferencesSection: (value: HippotherapyPageContentModel['scientificReferencesSection']) =>
                handleSectionChange('scientificReferencesSection', value),
            anotherQuoteSection: (value: HippotherapyPageContentModel['anotherQuoteSection']) =>
                handleSectionChange('anotherQuoteSection', value),
            participantsSection: (value: HippotherapyPageContentModel['participantsSection']) =>
                handleSectionChange('participantsSection', value),
            ethicsSection: (value: HippotherapyPageContentModel['ethicsSection']) =>
                handleSectionChange('ethicsSection', value),
        }),
        [handleSectionChange],
    );

    const [imageErrors, setImageErrors] = useState<Record<string, string | null>>({});
    const hasImageErrors = useMemo(
        () =>
            !!draftContent &&
            Object.entries(imageErrors).some(([errorKey, error]) => error && hasDraftImage(draftContent, errorKey)),
        [imageErrors, draftContent],
    );

    const handleImageErrorChange = useCallback((key: string, error: string | null) => {
        setImageErrors((prev) => (prev[key] === error ? prev : { ...prev, [key]: error }));
    }, []);

    const imageErrorHandlers = useMemo(
        () => ({
            introSection: (error: string | null) => handleImageErrorChange('introSection', error),
            quoteSection: (error: string | null) => handleImageErrorChange('quoteSection', error),
            hippoventionCenterSection: (error: string | null) =>
                handleImageErrorChange('hippoventionCenterSection', error),
            advantagesSection: (index: number, error: string | null) =>
                handleImageErrorChange(`advantagesSection-${index}`, error),
            anotherQuoteSection: (error: string | null) => handleImageErrorChange('anotherQuoteSection', error),
            participantsSection: (index: number, error: string | null) =>
                handleImageErrorChange(`participantsSection-${index}`, error),
            ethicsSection: (error: string | null) => handleImageErrorChange('ethicsSection', error),
        }),
        [handleImageErrorChange],
    );

    const handlePublish = useCallback(async () => {
        if (!draftContent) return;

        setIsPublishing(true);
        try {
            const result = await HippotherapyPageApi.update(client, draftContent);
            setFetchedContent(result);
            setDraftContent(result);
            setHasPublished(true);
            addToast(COMMON_TEXT_ADMIN.MESSAGE.UPDATES_SUCCESSFULLY_PUBLISHED, ToastType.Info);
        } catch {
            addToast(COMMON_TEXT_ADMIN.MESSAGE.FAIL_TO_PUBLISH_CHANGES, ToastType.Error);
        } finally {
            setIsPublishing(false);
            setConfirmationModalOpen(false);
        }
    }, [client, draftContent, addToast]);

    const isDisabled = isPublishing || isReadOnlyLanguage;
    const isNotFound = isNotFoundError(error);
    const isNeverPublished = isNotFound && !hasPublished;
    const isTranslateDisabled = isPublishing || isPublishButtonActive || isNeverPublished;

    const canTranslate = Boolean(englishLanguage);

    const translationHandlers = useMemo(
        () => ({
            introSection: () => setTranslationTarget({ block: HippotherapyPageLocalizationBlock.Intro }),
            descriptionSection: () => setTranslationTarget({ block: HippotherapyPageLocalizationBlock.Description }),
            quoteSection: () => setTranslationTarget({ block: HippotherapyPageLocalizationBlock.Quote }),
            hippoventionSection: () => setTranslationTarget({ block: HippotherapyPageLocalizationBlock.Hippovention }),
            analysisSection: () => setTranslationTarget({ block: HippotherapyPageLocalizationBlock.Analysis }),
            anotherQuoteSection: () => setTranslationTarget({ block: HippotherapyPageLocalizationBlock.AnotherQuote }),
            advantagesSection: () => setTranslationTarget({ block: HippotherapyPageLocalizationBlock.Advantages }),
            participantsSection: () => setTranslationTarget({ block: HippotherapyPageLocalizationBlock.Participants }),
            scientificGeneral: () =>
                setTranslationTarget({
                    block: HippotherapyPageLocalizationBlock.ScientificReferences,
                    subBlock: 'general',
                }),
            scientificReference: (localId: string) =>
                setTranslationTarget({
                    block: HippotherapyPageLocalizationBlock.ScientificReferences,
                    subBlock: 'research',
                    targetResearchLocalId: localId,
                }),
            ethicsSection: () => setTranslationTarget({ block: HippotherapyPageLocalizationBlock.Ethics }),
            hippoventionCenterSection: () =>
                setTranslationTarget({ block: HippotherapyPageLocalizationBlock.HippoventionCenter }),
        }),
        [],
    );

    const isTranslateReferenceDisabled = useCallback(
        (localId: string) => {
            if (isTranslateDisabled || !fetchedContent || !hasScientificGeneralTranslation(targetLocalization)) {
                return true;
            }
            const reference = fetchedContent.scientificReferencesSection.scientificReferences.find(
                (ref) => ref.localId === localId,
            );
            return !reference || hasScientificReferenceTranslation(targetLocalization, reference.id);
        },
        [isTranslateDisabled, fetchedContent, targetLocalization],
    );

    const handleTranslationSuccess = useCallback(async () => {
        setTranslationTarget(null);
        addToast(COMMON_TEXT_ADMIN.MESSAGE.TRANSLATION_PUBLISHED_SUCCESS, ToastType.Success, 3000);

        try {
            await refetch();
        } catch {
            // Refetch error handled by useDataFetch
        }
    }, [refetch, addToast]);

    const renderContent = () => {
        if (isLoading) {
            return (
                <div className="hippotherapy-page-loader">
                    <InlineLoader size={3} />
                </div>
            );
        }

        if (error && !isNotFound) {
            return (
                <div className="hippotherapy-page-error-message">
                    <p>{HIPPOTHERAPY_PAGE_TEXT.FAIL_TO_FETCH}</p>
                    <button onClick={() => refetch()} type="button" className="retry-link">
                        {COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN}
                    </button>
                </div>
            );
        }

        if (!displayContent) {
            return (
                <div className="hippotherapy-page-loader">
                    <InlineLoader size={3} />
                </div>
            );
        }

        return (
            <div className="hippotherapy-page-sections">
                {isNotFound && (
                    <p className="hippotherapy-page-empty-notice">{HIPPOTHERAPY_PAGE_TEXT.EMPTY_STATE_NOTICE}</p>
                )}
                <IntroBannerSection
                    value={displayContent.introSection}
                    onChange={sectionHandlers.introSection}
                    onImageError={imageErrorHandlers.introSection}
                    disabled={isDisabled}
                    onTranslateClick={canTranslate ? translationHandlers.introSection : undefined}
                    isTranslateDisabled={isTranslateDisabled || hasIntroTranslation(targetLocalization)}
                    translationLanguages={translationLanguages}
                    localizations={getLocalizations(HippotherapyPageLocalizationBlock.Intro)}
                    languageCode={selectedLanguage?.code}
                />
                <hr />
                <TextCardSection
                    value={displayContent.descriptionSection}
                    onChange={sectionHandlers.descriptionSection}
                    fieldIdPrefix="hippotherapy-description"
                    disabled={isDisabled}
                    onTranslateClick={canTranslate ? translationHandlers.descriptionSection : undefined}
                    isTranslateDisabled={isTranslateDisabled || hasDescriptionTranslation(targetLocalization)}
                    translationLanguages={translationLanguages}
                    localizations={getLocalizations(HippotherapyPageLocalizationBlock.Description)}
                    languageCode={selectedLanguage?.code}
                />
                <hr />
                <HippotherapyQuoteSection
                    value={displayContent.quoteSection}
                    onChange={sectionHandlers.quoteSection}
                    fieldIdPrefix="hippotherapy-quote"
                    defaultImageStyle={HIPPOTHERAPY_PAGE_DEFAULT_IMAGE_STYLES.QUOTE}
                    onImageError={imageErrorHandlers.quoteSection}
                    disabled={isDisabled}
                    onTranslateClick={canTranslate ? translationHandlers.quoteSection : undefined}
                    isTranslateDisabled={isTranslateDisabled || hasQuoteTranslation(targetLocalization)}
                    translationLanguages={translationLanguages}
                    localizations={getLocalizations(HippotherapyPageLocalizationBlock.Quote)}
                    languageCode={selectedLanguage?.code}
                />
                <hr />
                <TextCardSection
                    value={displayContent.hippoventionSection}
                    onChange={sectionHandlers.hippoventionSection}
                    fieldIdPrefix="hippotherapy-hippovention"
                    disabled={isDisabled}
                    onTranslateClick={canTranslate ? translationHandlers.hippoventionSection : undefined}
                    isTranslateDisabled={isTranslateDisabled || hasHippoventionTranslation(targetLocalization)}
                    translationLanguages={translationLanguages}
                    localizations={getLocalizations(HippotherapyPageLocalizationBlock.Hippovention)}
                    languageCode={selectedLanguage?.code}
                />
                <hr />
                <HippoventionCenterSection
                    value={displayContent.hippoventionCenterSection}
                    onChange={sectionHandlers.hippoventionCenterSection}
                    onImageError={imageErrorHandlers.hippoventionCenterSection}
                    disabled={isDisabled}
                    onTranslateClick={canTranslate ? translationHandlers.hippoventionCenterSection : undefined}
                    isTranslateDisabled={isTranslateDisabled || hasHippoventionCenterTranslation(targetLocalization)}
                    translationLanguages={translationLanguages}
                    localizations={getLocalizations(HippotherapyPageLocalizationBlock.HippoventionCenter)}
                    languageCode={selectedLanguage?.code}
                />
                <hr />
                <GallerySection
                    value={displayContent.advantagesSection}
                    onChange={sectionHandlers.advantagesSection}
                    fieldIdPrefix="hippotherapy-advantages"
                    defaultCardImageStyles={HIPPOTHERAPY_PAGE_DEFAULT_IMAGE_STYLES.ADVANTAGES_CARDS}
                    onCardImageError={imageErrorHandlers.advantagesSection}
                    disabled={isDisabled}
                    onTranslateClick={canTranslate ? translationHandlers.advantagesSection : undefined}
                    isTranslateDisabled={isTranslateDisabled || hasAdvantagesTranslation(targetLocalization)}
                    translationLanguages={translationLanguages}
                    localizations={getLocalizations(HippotherapyPageLocalizationBlock.Advantages)}
                    languageCode={selectedLanguage?.code}
                />
                <hr />
                <TextCardSection
                    value={displayContent.analysisSection}
                    onChange={sectionHandlers.analysisSection}
                    fieldIdPrefix="hippotherapy-analysis"
                    disabled={isDisabled}
                    onTranslateClick={canTranslate ? translationHandlers.analysisSection : undefined}
                    isTranslateDisabled={isTranslateDisabled || hasAnalysisTranslation(targetLocalization)}
                    translationLanguages={translationLanguages}
                    localizations={getLocalizations(HippotherapyPageLocalizationBlock.Analysis)}
                    languageCode={selectedLanguage?.code}
                />
                <hr />
                <ScientificReferencesSection
                    value={displayContent.scientificReferencesSection}
                    onChange={sectionHandlers.scientificReferencesSection}
                    disabled={isDisabled}
                    onTranslateGeneralClick={canTranslate ? translationHandlers.scientificGeneral : undefined}
                    isTranslateGeneralDisabled={
                        isTranslateDisabled || hasScientificGeneralTranslation(targetLocalization)
                    }
                    onTranslateReferenceClick={canTranslate ? translationHandlers.scientificReference : undefined}
                    isTranslateReferenceDisabled={isTranslateReferenceDisabled}
                    translationLanguages={translationLanguages}
                    localizations={getLocalizations(HippotherapyPageLocalizationBlock.ScientificReferences)}
                    languageCode={selectedLanguage?.code}
                />
                <hr />
                <HippotherapyQuoteSection
                    value={displayContent.anotherQuoteSection}
                    onChange={sectionHandlers.anotherQuoteSection}
                    fieldIdPrefix="hippotherapy-another-quote"
                    defaultImageStyle={HIPPOTHERAPY_PAGE_DEFAULT_IMAGE_STYLES.ANOTHER_QUOTE}
                    onImageError={imageErrorHandlers.anotherQuoteSection}
                    disabled={isDisabled}
                    onTranslateClick={canTranslate ? translationHandlers.anotherQuoteSection : undefined}
                    isTranslateDisabled={isTranslateDisabled || hasAnotherQuoteTranslation(targetLocalization)}
                    translationLanguages={translationLanguages}
                    localizations={getLocalizations(HippotherapyPageLocalizationBlock.AnotherQuote)}
                    languageCode={selectedLanguage?.code}
                />
                <hr />
                <GallerySection
                    value={displayContent.participantsSection}
                    onChange={sectionHandlers.participantsSection}
                    fieldIdPrefix="hippotherapy-participants"
                    defaultCardImageStyles={HIPPOTHERAPY_PAGE_DEFAULT_IMAGE_STYLES.PARTICIPANTS_CARDS}
                    onCardImageError={imageErrorHandlers.participantsSection}
                    disabled={isDisabled}
                    onTranslateClick={canTranslate ? translationHandlers.participantsSection : undefined}
                    isTranslateDisabled={isTranslateDisabled || hasParticipantsTranslation(targetLocalization)}
                    translationLanguages={translationLanguages}
                    localizations={getLocalizations(HippotherapyPageLocalizationBlock.Participants)}
                    languageCode={selectedLanguage?.code}
                />
                <hr />
                <EthicsSection
                    value={displayContent.ethicsSection}
                    onChange={sectionHandlers.ethicsSection}
                    onImageError={imageErrorHandlers.ethicsSection}
                    disabled={isDisabled}
                    onTranslateClick={canTranslate ? translationHandlers.ethicsSection : undefined}
                    isTranslateDisabled={isTranslateDisabled || hasEthicsTranslation(targetLocalization)}
                    translationLanguages={translationLanguages}
                    localizations={getLocalizations(HippotherapyPageLocalizationBlock.Ethics)}
                    languageCode={selectedLanguage?.code}
                />
                {!isReadOnlyLanguage && (
                    <div className="hippotherapy-page-publish">
                        <Button
                            buttonStyle="primary"
                            type="button"
                            onClick={() => setConfirmationModalOpen(true)}
                            disabled={!isPublishButtonActive || !isFormValid || hasImageErrors || isPublishing}
                        >
                            {COMMON_TEXT_ADMIN.BUTTON.SAVE_AS_PUBLISHED}
                        </Button>
                    </div>
                )}
            </div>
        );
    };

    return (
        <>
            <HippotherapyReadOnlyContext.Provider value={isReadOnlyLanguage}>
                <div className="hippotherapy-page-container">
                    <div className="hippotherapy-page-toolbar">
                        <LanguageToolkit languages={allLanguages} onLanguageChange={onLanguageChange} />
                    </div>
                    {renderContent()}
                </div>
            </HippotherapyReadOnlyContext.Provider>
            <ConfirmationModal
                isOpen={isConfirmationModalOpen}
                onClose={() => setConfirmationModalOpen(false)}
                title={COMMON_TEXT_ADMIN.QUESTION.PUBLISH_CHANGES}
                onConfirm={handlePublish}
                onCancel={() => setConfirmationModalOpen(false)}
                isButtonsDisabled={isPublishing}
            />
            <TranslateHippotherapySectionModal
                isOpen={translationTarget != null}
                onClose={() => setTranslationTarget(null)}
                block={translationTarget?.block ?? null}
                descriptionImages={
                    translationTarget?.block === HippotherapyPageLocalizationBlock.Participants
                        ? participantsDescriptionImages
                        : advantageDescriptionImages
                }
                subBlock={translationTarget?.subBlock}
                targetResearchLocalId={translationTarget?.targetResearchLocalId}
                translatedLanguages={translationLanguages}
                pageContent={fetchedContent}
                onTranslate={handleTranslationSuccess}
            />
            <ToastContainer />
        </>
    );
};
