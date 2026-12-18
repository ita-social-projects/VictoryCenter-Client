import { AxiosInstance } from 'axios';
import { API_ROUTES } from '@/const/common/api-routes/main-api';
import { VisibilityStatus } from '@/types/admin/common';
import { TranslationStatusFilter } from '@/types/common/language';
import {
    CreateScientificPublicationDto,
    ReorderScientificPublicationsDto,
    ScientificPublicationDto,
    UpdateScientificPublicationDto,
} from '@/types/admin/scientific-research';

const BASE = API_ROUTES.SCIENTIFIC_PUBLICATIONS.BASE;
const MULTIPART_CONFIG = { headers: { 'Content-Type': 'multipart/form-data' } };

const toFormData = (data: CreateScientificPublicationDto, removePdf?: boolean): FormData => {
    const formData = new FormData();
    formData.append('Title', data.title);
    formData.append('Description', data.description);
    formData.append('ExternalUrl', data.externalUrl);
    formData.append('Status', String(data.status));
    if (data.file) formData.append('File', data.file);
    if (removePdf !== undefined) formData.append('RemovePdf', String(removePdf));
    return formData;
};

export const ScientificPublicationsApi = {
    fetchAll: async (
        client: AxiosInstance,
        translationStatusFilter?: TranslationStatusFilter | null,
    ): Promise<ScientificPublicationDto[]> => {
        const response = await client.get<ScientificPublicationDto[]>(BASE, { params: { translationStatusFilter } });
        return response.data;
    },

    fetchById: async (id: number, client: AxiosInstance): Promise<ScientificPublicationDto> => {
        const response = await client.get<ScientificPublicationDto>(`${BASE}/${id}`);
        return response.data;
    },

    create: async (client: AxiosInstance, data: CreateScientificPublicationDto): Promise<ScientificPublicationDto> => {
        const response = await client.post<ScientificPublicationDto>(BASE, toFormData(data), MULTIPART_CONFIG);
        return response.data;
    },

    update: async (client: AxiosInstance, data: UpdateScientificPublicationDto): Promise<ScientificPublicationDto> => {
        const response = await client.put<ScientificPublicationDto>(
            `${BASE}/${data.id}`,
            toFormData(data, data.removePdf),
            MULTIPART_CONFIG,
        );
        return response.data;
    },

    setStatus: async (
        client: AxiosInstance,
        id: number,
        status: VisibilityStatus,
    ): Promise<ScientificPublicationDto> => {
        const response = await client.put<ScientificPublicationDto>(`${BASE}/${id}/status`, { status });
        return response.data;
    },

    delete: async (id: number, client: AxiosInstance): Promise<void> => {
        await client.delete(`${BASE}/${id}`);
    },

    reorder: async (client: AxiosInstance, data: ReorderScientificPublicationsDto): Promise<void> => {
        await client.put(`${BASE}/reorder`, data);
    },

    openPdfInNewTab: async (client: AxiosInstance, id: number): Promise<void> => {
        const pdfWindow = window.open('', '_blank');
        if (!pdfWindow) throw new Error('The browser blocked the new window');
        pdfWindow.opener = null;

        try {
            const response = await client.get<Blob>(`${BASE}/admin/${id}/file`, { responseType: 'blob' });
            const url = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
            pdfWindow.location.href = url;
            setTimeout(() => URL.revokeObjectURL(url), 60_000);
        } catch (error) {
            pdfWindow.close();
            throw error;
        }
    },
};
