import { LinearProgress } from '@mui/material';
import {
    SectionKey,
    useSectionHidden,
    useSectionVisibilityLoading,
} from '@/contexts/public/section-visibility-provider/SectionVisibilityProvider';
import { NotFound } from '@/pages/public/not-found-page/NotFound';

interface SectionGuardProps {
    section: SectionKey;
    children: React.ReactNode;
}

export const SectionGuard = ({ section, children }: SectionGuardProps) => {
    const isHidden = useSectionHidden(section);
    const isLoading = useSectionVisibilityLoading();

    if (isLoading) return <LinearProgress />;
    if (isHidden) return <NotFound />;

    return <>{children}</>;
};
