import { AxiosInstance } from 'axios';
import { API_ROUTES } from '@/const/common/api-routes/main-api';
import { PublicSection, SectionVisibilityDto, UpdateSectionVisibilityDto } from '@/types/common/section-visibility';

export const SectionVisibilityAdminApi = {
    update: async (client: AxiosInstance, section: PublicSection, isHidden: boolean): Promise<SectionVisibilityDto> => {
        const payload: UpdateSectionVisibilityDto = { isHidden };
        const { data } = await client.put<SectionVisibilityDto>(
            `${API_ROUTES.SECTION_VISIBILITY.BASE}/${section}`,
            payload,
        );

        return data;
    },
};
