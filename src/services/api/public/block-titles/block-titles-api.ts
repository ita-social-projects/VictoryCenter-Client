import { axiosInstance } from '@/services/api/axios';
import { API_ROUTES } from '@/const/common/api-routes/main-api';
import { RequestOptions } from '@/types/common/api';
import { PublicBlockTitle } from '@/types/common/block-titles';

export const PublicBlockTitlesApi = {
    getAll: async (options: RequestOptions = {}): Promise<PublicBlockTitle[]> => {
        const response = await axiosInstance.get<PublicBlockTitle[]>(API_ROUTES.BLOCK_TITLES.PUBLIC, {
            signal: options.cancellationSignal,
        });
        return response.data;
    },
};
