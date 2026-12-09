import { AxiosInstance } from 'axios';
import { API_ROUTES } from '@/const/common/api-routes/main-api';
import { SectionVisibilityAdminApi } from './section-visibility-api';

describe('SectionVisibilityAdminApi', () => {
    const put = jest.fn();
    const client = { put } as unknown as AxiosInstance;

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('sends the explicit visibility for the section and returns the updated state', async () => {
        put.mockResolvedValue({ data: { section: 'History', isHidden: true } });

        const result = await SectionVisibilityAdminApi.update(client, 'History', true);

        expect(put).toHaveBeenCalledWith(`${API_ROUTES.SECTION_VISIBILITY.BASE}/History`, { isHidden: true });
        expect(result).toEqual({ section: 'History', isHidden: true });
    });

    it('propagates request errors', async () => {
        put.mockRejectedValue(new Error('Conflict'));

        await expect(SectionVisibilityAdminApi.update(client, 'EventsAndNews', false)).rejects.toThrow('Conflict');
    });
});
