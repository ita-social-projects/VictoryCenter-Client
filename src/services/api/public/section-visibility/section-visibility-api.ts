import { API_ROUTES } from '@/const/common/api-routes/main-api';
import { axiosInstance } from '@/services/api/axios';
import { RequestOptions } from '@/types/common/api';
import { SectionVisibilityDto } from '@/types/common/section-visibility';

export const SectionVisibilityApi = {
    getAll: async (requestOptions?: RequestOptions): Promise<SectionVisibilityDto[]> => {
        const { data } = await axiosInstance.get<SectionVisibilityDto[]>(API_ROUTES.SECTION_VISIBILITY.BASE, {
            signal: requestOptions?.cancellationSignal,
        });

        return data;
    },
};
