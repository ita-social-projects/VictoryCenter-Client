import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { ReviewArticlesSection } from './ReviewArticlesSection';
import { StoriesOfVictoryReviewArticle } from '@/types/public/stories-of-victory';
import { useMediaQuery } from '@/hooks/common/use-media-query/useMediaQuery';
import { Swiper } from '@/components/public/swiper/Swiper';

jest.mock('@/hooks/common/use-get-localization/useGetLocalization', () => ({
    useGetLocalization: (_localizations: unknown, fallback: unknown) => fallback,
}));

jest.mock('@/hooks/common/use-media-query/useMediaQuery', () => ({
    useMediaQuery: jest.fn(),
}));

jest.mock('@/components/public/swiper/Swiper', () => ({
    Swiper: jest.fn(),
}));

const article1: StoriesOfVictoryReviewArticle = {
    id: 1,
    title: 'Article 1',
    story: 'Story 1',
    image: 'image1.jpg',
};
const article2: StoriesOfVictoryReviewArticle = {
    id: 2,
    title: 'Article 2',
    story: 'Story 2',
    image: 'image2.jpg',
};
const article3: StoriesOfVictoryReviewArticle = {
    id: 3,
    title: 'Article 3',
    story: 'Story 3',
    image: 'image3.jpg',
};

const SwiperMock = ({ items, renderItem }: any) => (
    <div data-testid="swiper">
        {items.map((item: StoriesOfVictoryReviewArticle, index: number) => (
            <React.Fragment key={item.id}>{renderItem(item, index)}</React.Fragment>
        ))}
    </div>
);

describe('ReviewArticlesSection', () => {
    beforeEach(() => {
        (useMediaQuery as jest.Mock).mockReturnValue(true);
    });

    it.each([[null], [[]]])('should render nothing when content is %p', (content) => {
        const { container } = render(<ReviewArticlesSection content={content} />);
        expect(container).toBeEmptyDOMElement();
    });

    it('should render all articles from content array', () => {
        render(<ReviewArticlesSection content={[article1, article2, article3]} />);
        expect(screen.getAllByRole('img')).toHaveLength(3);
    });

    it('should use article id as key for each article', () => {
        const { container } = render(<ReviewArticlesSection content={[article1, article2]} />);
        const articles = container.querySelectorAll('.articleCard');
        expect(articles).toHaveLength(2);
    });

    it('should switch to the grid above 1024px', () => {
        render(<ReviewArticlesSection content={[article1]} />);
        expect(useMediaQuery).toHaveBeenCalledWith('(min-width: 1025px)');
    });

    it('should not render the carousel on desktop', () => {
        render(<ReviewArticlesSection content={[article1, article2]} />);
        expect(Swiper).not.toHaveBeenCalled();
    });

    describe('at 1024px and below', () => {
        beforeEach(() => {
            (useMediaQuery as jest.Mock).mockReturnValue(false);
            (Swiper as jest.Mock).mockImplementation(SwiperMock);
        });

        afterEach(() => {
            (Swiper as jest.Mock).mockReset();
        });

        it.each([[null], [[]]])('should render nothing when content is %p', (content) => {
            const { container } = render(<ReviewArticlesSection content={content} />);
            expect(container).toBeEmptyDOMElement();
            expect(Swiper).not.toHaveBeenCalled();
        });

        it('should pass all articles to the carousel, one per view', () => {
            render(<ReviewArticlesSection content={[article1, article2, article3]} />);
            expect(Swiper).toHaveBeenCalledWith(
                expect.objectContaining({ items: [article1, article2, article3], slidesPerView: 1 }),
                undefined,
            );
        });

        it('should pass prev and next navigation buttons to the carousel', () => {
            render(<ReviewArticlesSection content={[article1, article2]} />);
            const { navigationButtons } = (Swiper as jest.Mock).mock.calls[0][0];
            expect(navigationButtons.prev.className).toBe('left');
            expect(navigationButtons.next.className).toBe('right');
        });

        it('should render every article inside the carousel instead of the grid', () => {
            const { container } = render(<ReviewArticlesSection content={[article1, article2, article3]} />);
            expect(screen.getByTestId('swiper')).toBeInTheDocument();
            expect(screen.getAllByRole('img')).toHaveLength(3);
            expect(container.querySelectorAll('.articleCard')).toHaveLength(0);
        });
    });
});
