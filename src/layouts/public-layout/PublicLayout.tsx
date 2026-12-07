import './PublicLayout.scss';
import { useLocation, Outlet } from 'react-router-dom';
import { useEffect } from 'react';
import { Header } from '@/components/public/header/Header';
import { Footer } from '@/components/public/footer/Footer';
import { SectionVisibilityProvider } from '@/contexts/public/section-visibility-provider/SectionVisibilityProvider';

export const PublicLayout = ({ behavior = 'auto' }: { behavior?: 'auto' | 'smooth' }) => {
    const { pathname } = useLocation();

    //TODO: temp fix for issue when after redirecting view area would not be on top
    useEffect(() => {
        window.scrollTo({
            top: 0,
            behavior: behavior,
        });
    }, [pathname, behavior]);

    return (
        <SectionVisibilityProvider>
            <div className="public-layout">
                <div className="header-container">
                    <Header />
                </div>
                <div className="page-container">
                    <Outlet />
                </div>
                <div className="footer-container">
                    <Footer />
                </div>
            </div>
        </SectionVisibilityProvider>
    );
};
