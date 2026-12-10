import { AxiosInstance } from 'axios';
import { API_ROUTES } from '@/const/common/api-routes/main-api';
import { ImageApi } from '@/services/api/admin/image/image-api';
import {
    HippotherapyImageValue,
    HippotherapyPageContentDto,
    HippotherapyPageContentModel,
    HippotherapyPageEmbeddedLocalizationDto,
    HippotherapyPageLocalization,
    HippotherapyPageLocalizedPartial,
    HippotherapyPageTranslationStatusDto,
    HippotherapyPageTranslationStatusInfo,
    HippotherapyScientificReference,
    HippotherapyScientificReferenceDto,
    UpdateHippotherapyPageContentDto,
} from '@/types/admin/hippotherapy-page';
import { mapEntityWithLocalizations } from '@/utils/functions/mappers/common/localization/localization-mappers';
import { normalizeLinkUrl } from '@/utils/functions/link-url/link-url';

const resolveImageValue = async <T extends HippotherapyImageValue>(
    client: AxiosInstance,
    value: T,
    uploadedImageIds: number[],
): Promise<T> => {
    if (!value.image && !value.imageId) {
        return value;
    }

    const { finalImageId } = await ImageApi.getUpdateImageId(client, value.image, value.imageId);

    if (finalImageId && !value.imageId) {
        uploadedImageIds.push(finalImageId);
    }

    return { ...value, imageId: finalImageId };
};

const stripReferenceLocalIds = (
    scientificReferences: HippotherapyScientificReference[],
): HippotherapyScientificReferenceDto[] =>
    scientificReferences.map(({ localId: _localId, id, ...rest }) => ({
        ...rest,
        id: normalizeEntityId(id),
        url: normalizeLinkUrl(rest.url),
    }));

const attachReferenceLocalIds = (
    scientificReferences: HippotherapyScientificReferenceDto[],
): HippotherapyScientificReference[] =>
    scientificReferences.map((reference) => ({ ...reference, id: reference.id ?? -1, localId: crypto.randomUUID() }));

const withImageId = <T extends HippotherapyImageValue>(value: T): T => ({
    ...value,
    imageId: value.image && 'id' in value.image ? value.image.id : (value.imageId ?? null),
});

const mapTranslationStatuses = (
    statuses: HippotherapyPageTranslationStatusDto[] | undefined,
): HippotherapyPageTranslationStatusInfo[] =>
    (statuses ?? []).flatMap(({ block, languageId, translationStatus }) =>
        translationStatus === null ? [] : [{ block, languageId, translationStatus }],
    );

const mapScientificReferencesLocalization = (
    section: HippotherapyPageEmbeddedLocalizationDto['scientificReferencesSection'],
): HippotherapyPageLocalizedPartial['scientificReferencesSection'] => {
    if (!section) {
        return section;
    }

    return {
        title: section.title ?? '',
        description: section.description ?? '',
        references: (section.references ?? []).map(({ referenceId, name }) => ({ referenceId, name })),
    };
};

const toContentModel = (dto: HippotherapyPageContentDto): HippotherapyPageContentModel => {
    const mappedDto = mapEntityWithLocalizations<
        HippotherapyPageContentDto,
        HippotherapyPageEmbeddedLocalizationDto,
        HippotherapyPageLocalization
    >(dto);

    return {
        ...dto,
        ...mappedDto,
        localizations: mappedDto.localizations.map((loc) => ({
            ...loc,
            scientificReferencesSection: mapScientificReferencesLocalization(loc.scientificReferencesSection),
        })),
        translationStatuses: mapTranslationStatuses(dto.translationStatuses),
        introSection: withImageId(dto.introSection),
        quoteSection: withImageId(dto.quoteSection),
        hippoventionCenterSection: withImageId(dto.hippoventionCenterSection),
        advantagesSection: {
            ...dto.advantagesSection,
            cards: dto.advantagesSection.cards.map((card) => withImageId({ ...card, id: card.id ?? -1 })),
        },
        anotherQuoteSection: withImageId(dto.anotherQuoteSection),
        participantsSection: {
            ...dto.participantsSection,
            cards: dto.participantsSection.cards.map((card) => withImageId({ ...card, id: card.id ?? -1 })),
        },
        ethicsSection: withImageId({
            ...dto.ethicsSection,
            principles: dto.ethicsSection.principles.map((principle) => ({
                id: principle.id ?? -1,
                text: principle.text,
            })),
        }),
        scientificReferencesSection: {
            ...dto.scientificReferencesSection,
            scientificReferences: attachReferenceLocalIds(dto.scientificReferencesSection.scientificReferences),
        },
    };
};

const normalizeEntityId = (id: number): number | null => (id > 0 ? id : null);

export const HippotherapyPageApi = {
    get: async (client: AxiosInstance): Promise<HippotherapyPageContentModel> => {
        const response = await client.get<HippotherapyPageContentDto>(API_ROUTES.HIPPOTHERAPY_PAGE.BASE);
        return toContentModel(response.data);
    },

    update: async (
        client: AxiosInstance,
        content: HippotherapyPageContentModel,
    ): Promise<HippotherapyPageContentModel> => {
        const uploadedImageIds: number[] = [];
        const imageRequests: Promise<unknown>[] = [];

        const resolveImage = <T extends HippotherapyImageValue>(value: T): Promise<T> => {
            const request = resolveImageValue(client, value, uploadedImageIds);
            imageRequests.push(request);
            return request;
        };

        try {
            const [
                introSection,
                quoteSection,
                hippoventionCenterSection,
                advantagesCards,
                anotherQuoteSection,
                participantsCards,
                ethicsSection,
            ] = await Promise.all([
                resolveImage(content.introSection),
                resolveImage(content.quoteSection),
                resolveImage(content.hippoventionCenterSection),
                Promise.all(content.advantagesSection.cards.map((card) => resolveImage(card))),
                resolveImage(content.anotherQuoteSection),
                Promise.all(content.participantsSection.cards.map((card) => resolveImage(card))),
                resolveImage(content.ethicsSection),
            ]);
            const {
                localizations: _localizations,
                translationStatuses: _translationStatuses,
                ...editableContent
            } = content;

            const payload: UpdateHippotherapyPageContentDto = {
                ...editableContent,
                introSection,
                quoteSection,
                hippoventionCenterSection,
                advantagesSection: {
                    ...content.advantagesSection,
                    cards: advantagesCards.map((card) => ({
                        ...card,
                        id: normalizeEntityId(card.id),
                    })),
                },
                anotherQuoteSection,
                participantsSection: {
                    ...content.participantsSection,
                    cards: participantsCards.map((card) => ({
                        ...card,
                        id: normalizeEntityId(card.id),
                    })),
                },
                ethicsSection: {
                    ...ethicsSection,
                    principles: ethicsSection.principles.map((principle) => ({
                        ...principle,
                        id: normalizeEntityId(principle.id),
                    })),
                },
                scientificReferencesSection: {
                    ...content.scientificReferencesSection,
                    scientificReferences: stripReferenceLocalIds(
                        content.scientificReferencesSection.scientificReferences,
                    ),
                },
            };

            const response = await client.put<HippotherapyPageContentDto>(API_ROUTES.HIPPOTHERAPY_PAGE.BASE, payload);

            return toContentModel(response.data);
        } catch (error) {
            await Promise.allSettled(imageRequests);
            await Promise.allSettled(uploadedImageIds.map((imageId) => ImageApi.delete(client, imageId)));
            throw error;
        }
    },
};
