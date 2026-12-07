import { useTranslation } from 'react-i18next';
import { CtaSection } from '@/components/public/cta';
import { PUBLIC_ROUTES } from '@/const/public/routes';
import quoteBg from './feedback-quote-bg.webp';

const NEW_TAB_LINK_PROPS = { target: '_blank', rel: 'noopener noreferrer' } as const;

export const FeedbackQuote = () => {
    const { t } = useTranslation('feedbackPage');

    return (
        <CtaSection
            title={t('CLOSING_TITLE')}
            description={t('CLOSING_DESCRIPTION')}
            mediaUrl={quoteBg}
            titleVariant="default"
            overlay={{ opacity: 0.35, color: '#0f0600' }}
            buttons={[
                { label: t('CLOSING_BTN_DONATE'), href: PUBLIC_ROUTES.DONATE.FULL, ...NEW_TAB_LINK_PROPS },
                { label: t('CLOSING_BTN_PARTNER'), href: PUBLIC_ROUTES.SUPPORT_US.FULL, ...NEW_TAB_LINK_PROPS },
            ]}
        />
    );
};
