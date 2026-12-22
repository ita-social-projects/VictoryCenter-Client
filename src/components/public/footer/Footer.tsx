import { Link } from 'react-router-dom';
import logoUk from '@/assets/icons/logo-equirehab-uk.svg';
import logoEn from '@/assets/icons/logo-equirehab-en.svg';
import { ReactComponent as MailIcon } from '@/assets/icons/mail.svg';
import { PUBLIC_ROUTES } from '@/const/public/routes';
import { PLATFORM_LABEL } from '@/const/public/platform-labels';
import { useTranslation } from 'react-i18next';
import { useEffect, useMemo, useState } from 'react';
import {
    getPublicCompanyProfile,
    PublicCompanyProfileDto,
} from '@/services/api/public/company-profile/company-profile-api';
import { localizePath } from '@/utils/functions/localize-path/localize-path';
import { useSectionVisible } from '@/contexts/public/section-visibility-provider/SectionVisibilityProvider';
import './Footer.scss';

export const Footer = () => {
    const { t, i18n } = useTranslation('footer');
    const footerLogo = i18n.language?.startsWith('en') ? logoEn : logoUk;
    const isHistoryVisible = useSectionVisible('History');
    const isEventsVisible = useSectionVisible('EventsAndNews');
    const [profile, setProfile] = useState<PublicCompanyProfileDto | null>(null);
    const [newsletterEmail, setNewsletterEmail] = useState('');

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                const data = await getPublicCompanyProfile();
                if (mounted) setProfile(data);
            } catch {
                // Fallback to i18n footer defaults if Company Profile is unavailable.
                // Footer should never block page rendering due to API issues.
            }
        })();
        return () => {
            mounted = false;
        };
    }, []);

    const email = profile?.contacts?.email || t('EMAIL');

    const motto = useMemo(() => {
        const locale = i18n.language?.startsWith('en') ? 'en' : 'uk';
        return (
            profile?.contacts?.localizations?.find((l) => l.localizationInfoDto?.code === locale)?.motto ||
            profile?.contacts?.motto ||
            t('VICTORY_STARTS_WITH_YOU')
        );
    }, [profile, i18n.language, t]);

    const socialLinks = profile?.socialLinks ?? [];
    const publicationsPath = localizePath(PUBLIC_ROUTES.PUBLICATIONS.FULL, i18n.resolvedLanguage ?? i18n.language);

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
    };

    const handleNewsletterSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setNewsletterEmail('');
    };

    return (
        <div className="footer-content">
            <div className="newsletter-block">
                <div className="logo-container">
                    <Link to="/">
                        <img src={footerLogo} alt="EquiRehab" className="logo" />
                    </Link>
                </div>
                <h3 className="newsletter-title">{t('STAY_UP_TO_DATE_WITH_THE_NEWS')}</h3>
                <form className="newsletter-form" onSubmit={handleNewsletterSubmit}>
                    <input
                        type="email"
                        placeholder={t('ENTER_YOUR_EMAIL')}
                        value={newsletterEmail}
                        onChange={(e) => setNewsletterEmail(e.target.value)}
                        required
                    />
                    <button type="submit" className="submit-btn" aria-label={t('SIGN_UP')}>
                        ↗
                    </button>
                </form>
            </div>
            <div className="main-block">
                <div className="logo-container">
                    <Link to="/">
                        <img src={footerLogo} alt="EquiRehab" className="logo" />
                    </Link>
                </div>

                <div className="menu">
                    <span className="title">{t('MENU')}</span>
                    <Link to={PUBLIC_ROUTES.REPORTS.FULL}>{t('REPORTING')}</Link>
                    <Link to={PUBLIC_ROUTES.SUPPORT_US.FULL}>{t('HOW_TO_SUPPORT')}</Link>
                    <Link to={publicationsPath}>{t('STORIES_OF_VICTORIES')}</Link>
                </div>

                <div className="about-us">
                    <span className="title">{t('ABOUT_US')}</span>
                    <Link to={PUBLIC_ROUTES.ABOUT_US.FULL}>{t('ABOUT_US')}</Link>
                    {isHistoryVisible && <Link to={PUBLIC_ROUTES.HISTORY.FULL}>{t('OUR_HISTORY')}</Link>}
                    <Link to={PUBLIC_ROUTES.TEAM.FULL}>{t('OUR_TEAM')}</Link>
                    <Link to={PUBLIC_ROUTES.PARTNERS.FULL}>{t('PARTNERS')}</Link>
                    {isEventsVisible && <Link to={PUBLIC_ROUTES.EVENTS_AND_NEWS.FULL}>{t('EVENTS_AND_NEWS')}</Link>}
                </div>

                <div className="hippotherapy">
                    <span className="title">{t('HIPPOTHERAPY')}</span>
                    <Link to={PUBLIC_ROUTES.HIPPOTHERAPY.FULL}>{t('WHAT_IS_HIPPOTHERAPY')}</Link>
                    <Link to={PUBLIC_ROUTES.PROGRAMS.FULL}>{t('PROGRAMS')}</Link>
                </div>
            </div>

            <div className="contact-block">
                <div className="main-contacts">
                    <button className="contact-item" onClick={() => copyToClipboard(email)}>
                        <MailIcon /> {email}
                    </button>
                </div>

                <div className="social-media">
                    {socialLinks.map((link, idx) => (
                        <button
                            key={`${link.socialPlatform}-${idx}`}
                            className="contact-item"
                            onClick={() => window.open(link.url, '_blank', 'noopener,noreferrer')}
                        >
                            {PLATFORM_LABEL[link.socialPlatform] ?? `Social ${link.socialPlatform}`}
                        </button>
                    ))}
                </div>
            </div>

            <div className="scrolling-text-wrapper">
                <p className="scrolling-text">
                    <span>{motto} </span>
                    <span> {motto}</span>
                </p>
            </div>
        </div>
    );
};
