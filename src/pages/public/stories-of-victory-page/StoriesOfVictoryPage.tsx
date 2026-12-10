import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { SloganSection } from './components/slogan/SloganSection';
import { LoadableContent } from '@/components/common/loadable-content/LoadableContent';
import { ReviewsSection } from './components/reviews/ReviewsSection';
import { ReviewArticlesSection } from './components/review-articles/ReviewArticlesSection';
import { FeedbackQuote } from './components/quote/FeedbackQuote';
import { VideoReviewsSection } from './components/video-reviews/VideoReviewsSection';
import { useDataFetch } from '@/hooks/common/use-data-fetch/useDataFetch';
import { useLocale } from '@/hooks/common/use-locale/useLocale';
import { PublicBlockTitlesApi } from '@/services/api/public/block-titles/block-titles-api';
import { PublicFeedbackApi } from '@/services/api/public/feedback/feedback-api';
import { BLOCK_TITLE_KEYS } from '@/const/common/block-titles';
import { PublicBlockTitle } from '@/types/common/block-titles';
import {
    StoriesOfVictoryReview,
    StoriesOfVictoryReviewArticle,
    StoriesOfVictoryReviewVideo,
} from '@/types/public/stories-of-victory';
import { getBlockTitle } from '@/utils/functions/block-titles/block-titles';

export const StoriesOfVictoryPage: React.FC = () => {
    const { t, i18n } = useTranslation('successPage');

    useEffect(() => {
        const previousTitle = document.title;
        const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
        const previousDescription = description?.content;

        document.title = t('META_TITLE');
        if (description) description.content = t('META_DESCRIPTION');

        return () => {
            document.title = previousTitle;
            if (description && previousDescription !== undefined) {
                description.content = previousDescription;
            }
        };
    }, [i18n.language, t]);

    const histories = useDataFetch<StoriesOfVictoryReviewArticle[]>({
        initialData: [],
        fetchHandler: PublicFeedbackApi.fetchHistories,
    });
    const videos = useDataFetch<StoriesOfVictoryReviewVideo[]>({
        initialData: [],
        fetchHandler: PublicFeedbackApi.fetchVideos,
    });
    const reviews = useDataFetch<StoriesOfVictoryReview[]>({
        initialData: [],
        fetchHandler: PublicFeedbackApi.fetchReviews,
    });
    const blockTitles = useDataFetch<PublicBlockTitle[]>({
        initialData: [],
        fetchHandler: PublicBlockTitlesApi.getAll,
    });
    const { currentLanguage } = useLocale();

    const isLoading = histories.isLoading || videos.isLoading || reviews.isLoading || blockTitles.isLoading;
    const allFailed = Boolean(histories.error && videos.error && reviews.error);

    return (
        <LoadableContent isLoading={isLoading} error={allFailed}>
            <SloganSection />
            <LoadableContent isLoading={false} error={Boolean(histories.error)}>
                <ReviewArticlesSection content={histories.data} />
            </LoadableContent>
            <LoadableContent isLoading={false} error={Boolean(videos.error)}>
                <VideoReviewsSection
                    title={getBlockTitle(
                        blockTitles.data,
                        BLOCK_TITLE_KEYS.PUBLICATIONS_VIDEO_REVIEWS,
                        currentLanguage,
                    )}
                    content={videos.data}
                />
            </LoadableContent>
            <LoadableContent isLoading={false} error={Boolean(reviews.error)}>
                <ReviewsSection
                    title={getBlockTitle(blockTitles.data, BLOCK_TITLE_KEYS.PUBLICATIONS_REVIEWS, currentLanguage)}
                    content={reviews.data}
                />
            </LoadableContent>
            <FeedbackQuote />
        </LoadableContent>
    );
};
