import { Swiper } from '@/components/public/swiper/Swiper';
import { ReviewCard } from './ReviewCard';
import { StoriesOfVictoryReview } from '@/types/public/stories-of-victory';
import styles from './ReviewsSection.module.scss';

export interface StoriesOfVictorySectionProps {
    title: string;
    content: StoriesOfVictoryReview[] | null;
}

const SWIPER_NAVIGATION_CONFIG = {
    prev: {
        className: styles.left,
    },
    next: {
        className: styles.right,
    },
};

export const ReviewsSection = ({ title, content }: StoriesOfVictorySectionProps) => {
    if (!content || content.length === 0) return null;

    return (
        <section className={styles.root}>
            <h3 className={styles.titleText}>{title}</h3>
            <div className={styles.swiper}>
                <Swiper
                    items={content}
                    renderItem={(item) => <ReviewCard item={item} />}
                    classNameSwiperSlide={styles[`swiper-slide`]}
                    navigationButtons={SWIPER_NAVIGATION_CONFIG}
                />
            </div>
        </section>
    );
};
