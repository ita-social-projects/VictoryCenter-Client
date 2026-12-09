import { LinearProgress } from '@mui/material';
import {
    useSectionHidden,
    useSectionVisibilityLoading,
} from '@/contexts/public/section-visibility-provider/SectionVisibilityProvider';
import { PublicSection } from '@/types/common/section-visibility';
import { NotFound } from '@/pages/public/not-found-page/NotFound';

interface SectionGuardProps {
    section: PublicSection;
    children: React.ReactNode;
}

export const SectionGuard = ({ section, children }: SectionGuardProps) => {
    const isHidden = useSectionHidden(section);
    const isLoading = useSectionVisibilityLoading();

    if (isLoading) return <LinearProgress />;
    if (isHidden) return <NotFound />;

    return <>{children}</>;
};
