import { AxiosInstance } from 'axios';
import { BlockTitlesApi } from './block-titles-api';
import { BLOCK_TITLE_KEYS } from '@/const/common/block-titles';

const blockTitle = { id: 1, key: BLOCK_TITLE_KEYS.PUBLICATIONS_REVIEWS, title: 'Відгуки', localizations: [] };

describe('BlockTitlesApi', () => {
    const get = jest.fn();
    const put = jest.fn();
    const client = { get, put } as unknown as AxiosInstance;

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('fetches all saved titles', async () => {
        const { signal } = new AbortController();
        get.mockResolvedValue({ data: [blockTitle] });

        await expect(BlockTitlesApi.getAll(client, { cancellationSignal: signal })).resolves.toEqual([blockTitle]);
        expect(get).toHaveBeenCalledWith('BlockTitles', { signal });
    });

    it('updates a title by its key', async () => {
        const payload = { title: 'Відгуки', localizations: [{ languageId: 2, title: 'Reviews' }] };
        put.mockResolvedValue({ data: blockTitle });

        await expect(BlockTitlesApi.update(client, BLOCK_TITLE_KEYS.PUBLICATIONS_REVIEWS, payload)).resolves.toEqual(
            blockTitle,
        );
        expect(put).toHaveBeenCalledWith('BlockTitles/publications-reviews', payload);
    });

    it('passes request errors to the caller', async () => {
        const error = new Error('network');
        get.mockRejectedValue(error);
        put.mockRejectedValue(error);

        await expect(BlockTitlesApi.getAll(client)).rejects.toBe(error);
        await expect(
            BlockTitlesApi.update(client, BLOCK_TITLE_KEYS.PUBLICATIONS_REVIEWS, { title: 'A', localizations: [] }),
        ).rejects.toBe(error);
    });
});
