import { AxiosInstance } from 'axios';
import { API_ROUTES } from '@/const/common/api-routes/main-api';
import { BlockTitleKey } from '@/const/common/block-titles';
import { BlockTitle, UpdateBlockTitle } from '@/types/admin/block-titles';
import { RequestOptions } from '@/types/common/api';

export const BlockTitlesApi = {
    getAll: async (client: AxiosInstance, options: RequestOptions = {}): Promise<BlockTitle[]> => {
        const response = await client.get<BlockTitle[]>(API_ROUTES.BLOCK_TITLES.BASE, {
            signal: options.cancellationSignal,
        });
        return response.data;
    },
    update: async (client: AxiosInstance, key: BlockTitleKey, blockTitle: UpdateBlockTitle): Promise<BlockTitle> => {
        const response = await client.put<BlockTitle>(`${API_ROUTES.BLOCK_TITLES.BASE}/${key}`, blockTitle);
        return response.data;
    },
};
