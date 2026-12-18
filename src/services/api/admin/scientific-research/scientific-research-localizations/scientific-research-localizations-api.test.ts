import { AxiosInstance } from 'axios';
import { createAxiosClientMock, createLocalization } from '@/utils/mock-data/admin/scientific-research';
import { ScientificPublicationLocalizationsApi } from './scientific-research-localizations-api';

jest.mock('@/const/common/api-routes/main-api', () => ({
    API_ROUTES: { SCIENTIFIC_PUBLICATION_LOCALIZATIONS: { BASE: '/api/ScientificPublicationLocalizations' } },
}));

const BASE = '/api/ScientificPublicationLocalizations';

describe('ScientificPublicationLocalizationsApi', () => {
    const localization = createLocalization();
    let client: ReturnType<typeof createAxiosClientMock>;
    const asClient = () => client as unknown as AxiosInstance;

    beforeEach(() => {
        client = createAxiosClientMock();
        client.post.mockResolvedValue({ data: localization });
        client.put.mockResolvedValue({ data: localization });
        client.delete.mockResolvedValue({ data: undefined });
    });

    it('create posts the localization', async () => {
        const payload = { entityId: 1, languageId: 2, title: 'T', description: 'D' };
        await expect(ScientificPublicationLocalizationsApi.create(asClient(), payload)).resolves.toEqual(localization);
        expect(client.post).toHaveBeenCalledWith(BASE, payload);
    });

    it('update puts title and description to /entityId/languageId', async () => {
        await expect(
            ScientificPublicationLocalizationsApi.update(asClient(), 1, 2, { title: 'T', description: 'D' }),
        ).resolves.toEqual(localization);
        expect(client.put).toHaveBeenCalledWith(`${BASE}/1/2`, { title: 'T', description: 'D' });
    });

    it('delete removes the localization', async () => {
        await ScientificPublicationLocalizationsApi.delete(asClient(), 1, 2);
        expect(client.delete).toHaveBeenCalledWith(`${BASE}/1/2`);
    });
});
