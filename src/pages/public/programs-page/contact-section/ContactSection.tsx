import React, { useState } from 'react';
import background from '@/assets/videos/child-riding-horse.webm';
import { useTranslation } from 'react-i18next';
import { ContactFormPopUp } from '@/pages/public/programs-page/contact-section/contact-form-pop-up/ContactFormPopUp';
import styles from './ContactSection.module.scss';

interface ContactSectionProps {
    programsHref?: string;
}

export const ContactSection: React.FC<ContactSectionProps> = ({ programsHref }) => {
    const { t } = useTranslation('programsPage');

    const [isPopUpOpen, setIsPopUpOpen] = useState(false);

    const handleOpenPopUp = () => setIsPopUpOpen(true);
    const handleClosePopUp = () => setIsPopUpOpen(false);

    return (
        <div className={styles['contact-us-block']}>
            <video autoPlay muted loop playsInline aria-hidden="true">
                <source src={background} type="video/webm" />
            </video>
            <div className={styles['contact-us-info']}>
                <h2 className={styles['contact-title']}>{t('PROGRAM_PROMPT')}</h2>
                <div className={styles['contact-button']}>
                    <h4>{t('TEXT_US')}</h4>
                    {programsHref ? (
                        <a href={programsHref} target="_blank" rel="noopener noreferrer">
                            {t('CHOOSE_PROGRAM')}
                        </a>
                    ) : (
                        <button type="button" aria-label="Звʼязатись з нами" onClick={handleOpenPopUp}>
                            {t('CONTACT')}
                        </button>
                    )}
                </div>
            </div>

            {!programsHref && <ContactFormPopUp isOpen={isPopUpOpen} onClose={handleClosePopUp} />}
        </div>
    );
};
