import { SafeHtml } from '@/components/common/safe-html';
import { HippotherapyResearchesSection } from '@/types/public/hippotherapy-page';
import { ReactComponent as LinkIcon } from '@/assets/icons/square-arrow-out-up-right.svg';
import { getLinkAttributes } from '@/utils/functions/link-url/link-url';
import styles from './ResearchSection.module.scss';

export const ResearchSection = ({ title, description, researches }: HippotherapyResearchesSection) => {
    return (
        <section className={styles.root}>
            <div className={styles['research-description']}>
                <SafeHtml as="h2" className={styles['research-title']} html={title} />
                <SafeHtml as="p" html={description} />
            </div>
            <ul>
                {researches &&
                    researches.map((research, index) => (
                        <li key={index}>
                            {research.url ? (
                                <a href={research.url} className={styles.research} {...getLinkAttributes(research.url)}>
                                    {research.text}
                                    <LinkIcon className={styles['link-icon']} />
                                </a>
                            ) : (
                                <span className={styles.research}>{research.text}</span>
                            )}
                        </li>
                    ))}
            </ul>
        </section>
    );
};
