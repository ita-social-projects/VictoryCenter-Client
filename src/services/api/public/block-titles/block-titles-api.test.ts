import { PublicBlockTitlesApi } from './block-titles-api';
import { axiosInstance } from '@/services/api/axios';

jest.mock('@/services/api/axios', () => ({
    axiosInstance: { get: jest.fn() },
}));

const mockGet = axiosInstance.get as jest.Mock;

describe('PublicBlockTitlesApi', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('fetches saved titles from the public endpoint', async () => {
        const { signal } = new AbortController();
        const blockTitles = [{ key: 'publications-reviews', title: 'Відгуки', localizations: [] }];
        mockGet.mockResolvedValue({ data: blockTitles });

        await expect(PublicBlockTitlesApi.getAll({ cancellationSignal: signal })).resolves.toEqual(blockTitles);
        expect(mockGet).toHaveBeenCalledWith('BlockTitles/public', { signal });
    });

    it('passes request errors to the caller', async () => {
        const error = new Error('network');
        mockGet.mockRejectedValue(error);

        await expect(PublicBlockTitlesApi.getAll()).rejects.toBe(error);
    });
});
