import { createContext, useContext, useMemo, useState } from 'react';
import { useOnMountUnsafe } from '@/hooks/common/use-on-mount-unsafe/useOnMountUnsafe';
import { axiosInstance } from '@/services/api/axios';
import { PublicEventsPageDto } from '@/types/public/events-news';
import { API_ROUTES } from '@/const/common/api-routes/main-api';

export type SectionKey = 'events';

interface SectionVisibilityContextState {
    hiddenSections: Record<SectionKey, boolean>;
    isLoading: boolean;
}

const defaultState: SectionVisibilityContextState = {
    hiddenSections: { events: false },
    isLoading: true,
};

const SectionVisibilityContext = createContext<SectionVisibilityContextState>(defaultState);

export function SectionVisibilityProvider({ children }: Readonly<{ children: React.ReactNode }>) {
    const [hiddenSections, setHiddenSections] = useState<Record<SectionKey, boolean>>({ events: false });
    const [isLoading, setIsLoading] = useState(true);

    useOnMountUnsafe(() => {
        const fetchVisibility = async () => {
            try {
                const { data } = await axiosInstance.get<PublicEventsPageDto>(API_ROUTES.EVENTS_PAGE.PUBLIC);
                setHiddenSections({
                    events: data.isEventsSectionHidden ?? false,
                });
            } catch {
                setHiddenSections({ events: false });
            } finally {
                setIsLoading(false);
            }
        };

        void fetchVisibility();
    });

    const value = useMemo(() => ({ hiddenSections, isLoading }), [hiddenSections, isLoading]);

    return <SectionVisibilityContext.Provider value={value}>{children}</SectionVisibilityContext.Provider>;
}

export function useSectionHidden(section: SectionKey): boolean {
    const { hiddenSections } = useContext(SectionVisibilityContext);
    return hiddenSections[section];
}

export function useSectionVisibilityLoading(): boolean {
    const { isLoading } = useContext(SectionVisibilityContext);
    return isLoading;
}
