import { useMediaQuery } from '@/hooks/common/use-media-query/useMediaQuery';
import { SafeHtml } from '@/components/common/safe-html';
import { HippoventionCenterData } from '@/types/public/hippotherapy-page';
import hippoventionCenterImg from '@/assets/images/people-on-horses.webp';
import styles from './HippoventionCenter.module.scss';

export const HippoventionCenter = ({ title, imgURL, imgAlternativeText, pros, text }: HippoventionCenterData) => {
    const isDesktop = useMediaQuery('(min-width: 1440px)');

    return (
        <section className={styles['hippovention-center']}>
            {!isDesktop && (
                <img
                    src={imgURL || hippoventionCenterImg}
                    className={styles.image}
                    alt={imgAlternativeText ?? 'Група людей на конях'}
                />
            )}
            <div className={styles.text}>
                <div className={styles.summary}>
                    <SafeHtml as="h3" html={title} />
                    <ul>
                        {pros.map((pro, index) => (
                            <li key={index}>
                                <SafeHtml as="span" html={pro} />
                            </li>
                        ))}
                    </ul>
                </div>
                <SafeHtml as="p" html={text} />
            </div>
        </section>
    );
};
