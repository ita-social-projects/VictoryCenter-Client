import { AxiosInstance } from 'axios';
import { API_ROUTES } from '@/const/common/api-routes/main-api';
import {
    CreateMediaCoverageItemLocalizationDto,
    MediaCoverageItemLocalizationDto,
    UpdateMediaCoverageItemLocalizationDto,
} from '@/types/admin/feedback';

export const MediaCoverageItemLocalizationsApi = {
    create: async (
        client: AxiosInstance,
        data: CreateMediaCoverageItemLocalizationDto,
    ): Promise<MediaCoverageItemLocalizationDto> => {
        const response = await client.post<MediaCoverageItemLocalizationDto>(
            API_ROUTES.MEDIA_COVERAGE_ITEM_LOCALIZATIONS.BASE,
            data,
        );

        return response.data;
    },

    update: async (
        client: AxiosInstance,
        entityId: number,
        languageId: number,
        data: UpdateMediaCoverageItemLocalizationDto,
    ): Promise<MediaCoverageItemLocalizationDto> => {
        const response = await client.put<MediaCoverageItemLocalizationDto>(
            `${API_ROUTES.MEDIA_COVERAGE_ITEM_LOCALIZATIONS.BASE}/${entityId}/${languageId}`,
            data,
        );
        return response.data;
    },
};
