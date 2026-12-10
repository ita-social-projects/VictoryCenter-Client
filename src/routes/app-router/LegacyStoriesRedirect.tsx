import { Navigate, useLocation } from 'react-router-dom';
import { PUBLIC_ROUTES } from '@/const/public/routes';

export const LegacyStoriesRedirect = () => {
    const { pathname, search, hash } = useLocation();
    const languagePrefix = pathname.startsWith('/en/') ? '/en' : '';

    return <Navigate to={`${languagePrefix}${PUBLIC_ROUTES.PUBLICATIONS.FULL}${search}${hash}`} replace />;
};
