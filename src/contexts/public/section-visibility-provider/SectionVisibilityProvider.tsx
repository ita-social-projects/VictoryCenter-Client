import { createContext, useContext, useMemo, useState } from 'react';
import { useOnMountUnsafe } from '@/hooks/common/use-on-mount-unsafe/useOnMountUnsafe';
import { SectionVisibilityApi } from '@/services/api/public/section-visibility/section-visibility-api';
import { PUBLIC_SECTIONS, PublicSection } from '@/types/common/section-visibility';

type HiddenSections = Record<PublicSection, boolean>;

interface SectionVisibilityContextState {
    hiddenSections: HiddenSections;
    isLoading: boolean;
}

const createAllVisible = (): HiddenSections =>
    PUBLIC_SECTIONS.reduce((acc, section) => ({ ...acc, [section]: false }), {} as HiddenSections);

const defaultState: SectionVisibilityContextState = {
    hiddenSections: createAllVisible(),
    isLoading: false,
};

const SectionVisibilityContext = createContext<SectionVisibilityContextState>(defaultState);

export function SectionVisibilityProvider({ children }: Readonly<{ children: React.ReactNode }>) {
    const [hiddenSections, setHiddenSections] = useState<HiddenSections>(createAllVisible);
    const [isLoading, setIsLoading] = useState(true);

    useOnMountUnsafe(() => {
        const fetchVisibility = async () => {
            try {
                const visibilities = await SectionVisibilityApi.getAll();
                const next = createAllVisible();

                visibilities.forEach(({ section, isHidden }) => {
                    if (section in next) {
                        next[section] = isHidden;
                    }
                });

                setHiddenSections(next);
            } catch {
                setHiddenSections(createAllVisible());
            } finally {
                setIsLoading(false);
            }
        };

        void fetchVisibility();
    });

    const value = useMemo(() => ({ hiddenSections, isLoading }), [hiddenSections, isLoading]);

    return <SectionVisibilityContext.Provider value={value}>{children}</SectionVisibilityContext.Provider>;
}

export function useSectionHidden(section: PublicSection): boolean {
    const { hiddenSections } = useContext(SectionVisibilityContext);
    return hiddenSections[section];
}

export function useSectionVisibilityLoading(): boolean {
    const { isLoading } = useContext(SectionVisibilityContext);
    return isLoading;
}

export function useSectionVisible(section: PublicSection): boolean {
    const { hiddenSections, isLoading } = useContext(SectionVisibilityContext);
    return !isLoading && !hiddenSections[section];
}
