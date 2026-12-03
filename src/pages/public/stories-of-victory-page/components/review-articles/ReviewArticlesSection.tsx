import React from 'react';
import { Swiper } from '@/components/public/swiper/Swiper';
import { SuccessStoryCard } from '@/components/public/success-story-card/SuccessStoryCard';
import { useMediaQuery } from '@/hooks/common/use-media-query/useMediaQuery';
import { StoriesOfVictoryReviewArticle } from '@/types/public/stories-of-victory';
import styles from './ReviewArticlesSection.module.scss';

interface ReviewArticlesSectionProps {
    content: StoriesOfVictoryReviewArticle[] | null;
}

const SWIPER_NAVIGATION_CONFIG = {
    prev: {
        className: styles.left,
    },
    next: {
        className: styles.right,
    },
};

export const ReviewArticlesSection: React.FC<ReviewArticlesSectionProps> = ({ content }) => {
    const isDesktop = useMediaQuery('(min-width: 1400px)');

    if (!content || content.length === 0) return null;

    return (
        <section className={styles.container}>
            {isDesktop ? (
                <div className={styles.articles}>
                    {content.map((article) => (
                        <div key={article.id} className={styles.articleCard}>
                            <SuccessStoryCard article={article} />
                        </div>
                    ))}
                </div>
            ) : (
                <div className={styles.carousel}>
                    <Swiper
                        items={content}
                        slidesPerView={1}
                        renderItem={(article) => <SuccessStoryCard article={article} />}
                        navigationButtons={SWIPER_NAVIGATION_CONFIG}
                    />
                </div>
            )}
        </section>
    );
};
