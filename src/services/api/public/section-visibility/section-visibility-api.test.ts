import { API_ROUTES } from '@/const/common/api-routes/main-api';
import { axiosInstance } from '@/services/api/axios';
import { SectionVisibilityApi } from './section-visibility-api';

jest.mock('@/services/api/axios', () => ({
    axiosInstance: { get: jest.fn() },
}));

const mockedGet = axiosInstance.get as jest.Mock;

describe('SectionVisibilityApi', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('requests the public section visibility endpoint and returns the data', async () => {
        const data = [
            { section: 'EventsAndNews', isHidden: false },
            { section: 'History', isHidden: true },
        ];
        mockedGet.mockResolvedValue({ data });

        const result = await SectionVisibilityApi.getAll();

        expect(mockedGet).toHaveBeenCalledWith(API_ROUTES.SECTION_VISIBILITY.BASE, { signal: undefined });
        expect(result).toEqual(data);
    });

    it('passes the cancellation signal to the request', async () => {
        const controller = new AbortController();
        mockedGet.mockResolvedValue({ data: [] });

        await SectionVisibilityApi.getAll({ cancellationSignal: controller.signal });

        expect(mockedGet).toHaveBeenCalledWith(API_ROUTES.SECTION_VISIBILITY.BASE, { signal: controller.signal });
    });

    it('propagates request errors', async () => {
        mockedGet.mockRejectedValue(new Error('Network error'));

        await expect(SectionVisibilityApi.getAll()).rejects.toThrow('Network error');
    });
});
