import { createContext, useContext, useMemo, useState } from 'react';
import { useOnMountUnsafe } from '@/hooks/common/use-on-mount-unsafe/useOnMountUnsafe';
import { EventsNewsPageApi } from '@/services/api/public/events-news/events-new-page-api';

export type SectionKey = 'events';

interface SectionVisibilityContextState {
    hiddenSections: Record<SectionKey, boolean>;
    isLoading: boolean;
}

const defaultState: SectionVisibilityContextState = {
    hiddenSections: { events: false },
    isLoading: false,
};

const SectionVisibilityContext = createContext<SectionVisibilityContextState>(defaultState);

export function SectionVisibilityProvider({ children }: Readonly<{ children: React.ReactNode }>) {
    const [hiddenSections, setHiddenSections] = useState<Record<SectionKey, boolean>>({ events: false });
    const [isLoading, setIsLoading] = useState(true);

    useOnMountUnsafe(() => {
        const fetchVisibility = async () => {
            try {
                const isEventsSectionHidden = await EventsNewsPageApi.getIsSectionHidden();
                setHiddenSections({ events: isEventsSectionHidden });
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

/**
 * Returns true only once visibility is resolved and the section is not hidden.
 * Use it for navigation links and content blocks so they do not flash before being hidden.
 */
export function useSectionVisible(section: SectionKey): boolean {
    const { hiddenSections, isLoading } = useContext(SectionVisibilityContext);
    return !isLoading && !hiddenSections[section];
}
