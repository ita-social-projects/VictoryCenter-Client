import React from 'react';
import { VideoCard } from './VideoCard';
import { StoriesOfVictoryReviewVideo } from '@/types/public/stories-of-victory';
import styles from './VideoReviewsSection.module.scss';

interface VideoReviewsSectionProps {
    title: string;
    content: StoriesOfVictoryReviewVideo[] | null;
}

export const VideoReviewsSection: React.FC<VideoReviewsSectionProps> = ({ title, content }) => {
    if (!content || content.length === 0) return null;

    return (
        <section className={styles.container}>
            <h4 className={styles.title}>{title}</h4>
            <div className={styles.videos}>
                {content.map((video) => (
                    <VideoCard key={video.id} video={video} />
                ))}
            </div>
        </section>
    );
};
