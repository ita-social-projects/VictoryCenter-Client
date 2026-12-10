import { AxiosInstance } from 'axios';
import { API_ROUTES } from '@/const/common/api-routes/main-api';
import {
    CreateScientificPublicationLocalizationDto,
    ScientificPublicationLocalizationDto,
} from '@/types/admin/scientific-research';

type UpdateScientificPublicationLocalizationDto = Omit<
    CreateScientificPublicationLocalizationDto,
    'entityId' | 'languageId'
>;

export const ScientificPublicationLocalizationsApi = {
    create: async (
        client: AxiosInstance,
        data: CreateScientificPublicationLocalizationDto,
    ): Promise<ScientificPublicationLocalizationDto> => {
        const response = await client.post<ScientificPublicationLocalizationDto>(
            API_ROUTES.SCIENTIFIC_PUBLICATION_LOCALIZATIONS.BASE,
            data,
        );
        return response.data;
    },
    update: async (
        client: AxiosInstance,
        entityId: number,
        languageId: number,
        data: UpdateScientificPublicationLocalizationDto,
    ): Promise<ScientificPublicationLocalizationDto> => {
        const response = await client.put<ScientificPublicationLocalizationDto>(
            `${API_ROUTES.SCIENTIFIC_PUBLICATION_LOCALIZATIONS.BASE}/${entityId}/${languageId}`,
            data,
        );
        return response.data;
    },
    delete: async (client: AxiosInstance, entityId: number, languageId: number): Promise<void> => {
        await client.delete(`${API_ROUTES.SCIENTIFIC_PUBLICATION_LOCALIZATIONS.BASE}/${entityId}/${languageId}`);
    },
};
