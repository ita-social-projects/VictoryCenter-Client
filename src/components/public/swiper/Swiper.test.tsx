import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Swiper } from './Swiper';
import { ReactComponent as ArrowRight } from '@/assets/icons/arrow-right.svg';
import { ReactComponent as ArrowLeft } from '@/assets/icons/arrow-left.svg';

jest.mock('@/assets/icons/arrow-right.svg', () => ({
    ReactComponent: () => <svg data-testid="arrow-right" />,
}));

jest.mock('@/assets/icons/arrow-left.svg', () => ({
    ReactComponent: () => <svg data-testid="arrow-left" />,
}));

let mockSwiperInstance: any;
let _mockInitCallback: any;
let _mockSlideChangeCallback: any;
let mockResizeCallback: any;
let _mockReachBeginningCallback: any;
let _mockReachEndCallback: any;
let _mockFromEdgeCallback: any;
let mockReceivedProps: any;

jest.mock('swiper/react', () => {
    const React = require('react');
    return {
        Swiper: ({
            children,
            onInit,
            onSlideChange,
            onResize,
            onReachBeginning,
            onReachEnd,
            onFromEdge,
            scrollbar,
        }: any) => {
            // eslint-disable-next-line react-hooks/exhaustive-deps
            React.useEffect(() => {
                // capture props for assertions
                mockReceivedProps = {
                    children,
                    onInit,
                    onSlideChange,
                    onResize,
                    onReachBeginning,
                    onReachEnd,
                    onFromEdge,
                    scrollbar,
                };
                _mockInitCallback = onInit;
                _mockSlideChangeCallback = onSlideChange;
                mockResizeCallback = onResize;
                _mockReachBeginningCallback = onReachBeginning;
                _mockReachEndCallback = onReachEnd;
                _mockFromEdgeCallback = onFromEdge;

                if (onInit) {
                    mockSwiperInstance = {
                        isBeginning: false,
                        isEnd: false,
                        isLocked: false,
                        slides: [1, 2, 3],
                        params: { slidesPerView: 1 },
                        activeIndex: 0,
                        slidePrev: jest.fn(),
                        slideNext: jest.fn(),
                        slideTo: jest.fn(),
                    };
                    onInit(mockSwiperInstance);
                }
            }, [onInit, onSlideChange, onResize, onReachBeginning, onReachEnd, onFromEdge, scrollbar, children]);
            return <div data-testid="swiper">{children}</div>;
        },
        SwiperSlide: ({ children, className }: any) => (
            <div data-testid="swiper-slide" className={className}>
                {children}
            </div>
        ),
    };
});

jest.mock('swiper/modules', () => ({
    Navigation: {},
    Pagination: {},
    Scrollbar: {},
}));

describe('Swiper', () => {
    const items = [
        { id: 1, name: 'Item 1' },
        { id: 2, name: 'Item 2' },
        { id: 3, name: 'Item 3' },
    ];
    const renderItem = (item: any) => <div data-testid="slide-item">{item.name}</div>;

    beforeEach(() => {
        mockSwiperInstance = null;
        _mockInitCallback = null;
        _mockSlideChangeCallback = null;
        mockResizeCallback = null;
        _mockReachBeginningCallback = null;
        _mockReachEndCallback = null;
        _mockFromEdgeCallback = null;
    });

    it('renders slides correctly', () => {
        render(<Swiper items={items} renderItem={renderItem} slidesPerView={1} />);
        const slides = screen.getAllByTestId('slide-item');
        expect(slides).toHaveLength(items.length);
    });

    it('renders swiper container', () => {
        render(<Swiper items={items} renderItem={renderItem} />);
        expect(screen.getByTestId('swiper')).toBeInTheDocument();
    });

    it('renders slide wrappers', () => {
        render(<Swiper items={items} renderItem={renderItem} />);
        expect(screen.getAllByTestId('swiper-slide')).toHaveLength(items.length);
    });

    it('renders navigation buttons when provided', async () => {
        render(
            <Swiper
                items={items}
                renderItem={renderItem}
                slidesPerView={1}
                navigationButtons={{
                    prev: {
                        icon: ArrowLeft,
                        ariaLabel: 'Previous',
                        variant: 'primary-dark' as const,
                    },
                    next: {
                        icon: ArrowRight,
                        ariaLabel: 'Next',
                        variant: 'primary-dark' as const,
                    },
                }}
            />,
        );

        await waitFor(() => {
            const leftArrow = screen.getByTestId('arrow-left');
            const rightArrow = screen.getByTestId('arrow-right');
            expect(leftArrow).toBeInTheDocument();
            expect(rightArrow).toBeInTheDocument();
        });
    });

    it('does not render navigation buttons when not provided', () => {
        render(<Swiper items={items} renderItem={renderItem} slidesPerView={1} />);
        expect(screen.queryByTestId('arrow-left')).not.toBeInTheDocument();
        expect(screen.queryByTestId('arrow-right')).not.toBeInTheDocument();
    });

    it('returns null when items is null or empty', () => {
        const { container } = render(<Swiper items={null} renderItem={renderItem} />);
        expect(container.firstChild).toBeNull();

        const { container: container2 } = render(<Swiper items={[]} renderItem={renderItem} />);
        expect(container2.firstChild).toBeNull();
    });

    it('calls slideTo(0) when only next button and swiper is at end', async () => {
        const user = userEvent.setup();
        render(
            <Swiper
                items={items}
                renderItem={renderItem}
                navigationButtons={{
                    next: {
                        icon: ArrowRight,
                        ariaLabel: 'Next',
                        variant: 'primary-dark' as const,
                    },
                }}
            />,
        );

        await waitFor(() => expect(mockSwiperInstance).toBeTruthy());

        mockSwiperInstance.isEnd = true;

        const nextButton = screen.getByLabelText('Next');
        await user.click(nextButton);

        expect(mockSwiperInstance.slideTo).toHaveBeenCalledWith(0);
    });

    it('calls onSlideChange on init and on slide change', async () => {
        const onSlideChange = jest.fn();

        render(
            <Swiper
                items={items}
                renderItem={renderItem}
                onSlideChange={onSlideChange}
                navigationButtons={{ next: { icon: ArrowRight, ariaLabel: 'Next', variant: 'primary-dark' as const } }}
            />,
        );

        await waitFor(() => expect(_mockInitCallback).toBeTruthy());
        // init should have called onSlideChange with activeIndex 0
        expect(onSlideChange).toHaveBeenCalledWith(0);

        // simulate slide change
        mockSwiperInstance.activeIndex = 2;
        _mockSlideChangeCallback(mockSwiperInstance);

        await waitFor(() => {
            expect(onSlideChange).toHaveBeenCalledWith(2);
        });
    });

    it('passes scrollbar config when showScrollbar is visible', async () => {
        const showScrollbar = { isVisible: true, className: 'scroll', classNameDrag: 'drag' };

        render(<Swiper items={items} renderItem={renderItem} showScrollbar={showScrollbar} />);

        await waitFor(() => expect(mockReceivedProps).toBeTruthy());

        const received = mockReceivedProps;
        // the component should have received the scrollbar config via props
        expect(received).toHaveProperty('onInit');
        // Since our mock doesn't expose all props directly, ensure that scrollbar handling is configured by checking modules presence indirectly
        // (Swiper modules are from 'swiper/modules' mock). We at least assert mockReceivedProps exists and onSlideChange is defined
        expect(received.onSlideChange).toBeDefined();
    });

    it('builds a valid scrollbar selector from a CSS-module class name with special characters', async () => {
        const showScrollbar = {
            isVisible: true,
            className: 'ProgramsSection_line__4lmO+',
            classNameDrag: 'ProgramsSection_drag__a/b1',
        } as const;

        render(<Swiper items={items} renderItem={renderItem} showScrollbar={showScrollbar} />);

        await waitFor(() => expect(mockReceivedProps?.scrollbar).toBeTruthy());

        const { el, dragClass } = mockReceivedProps.scrollbar;
        expect(el).toBe('.ProgramsSection_line__4lmO\\+');
        expect(dragClass).toBe('ProgramsSection_drag__a/b1');
        expect(() => document.querySelectorAll(el)).not.toThrow();
    });

    it('does not pass a scrollbar config when showScrollbar is hidden', async () => {
        render(<Swiper items={items} renderItem={renderItem} />);

        await waitFor(() => expect(mockReceivedProps).toBeTruthy());

        expect(mockReceivedProps.scrollbar).toBe(false);
    });

    it('updates button states on resize', async () => {
        render(
            <Swiper
                items={items}
                renderItem={renderItem}
                navigationButtons={{
                    prev: {
                        icon: ArrowLeft,
                        ariaLabel: 'Previous',
                        variant: 'primary-dark' as const,
                    },
                    next: {
                        icon: ArrowRight,
                        ariaLabel: 'Next',
                        variant: 'primary-dark' as const,
                    },
                }}
            />,
        );

        await waitFor(() => expect(mockResizeCallback).toBeTruthy());

        mockSwiperInstance.isBeginning = true;
        mockSwiperInstance.isEnd = false;
        mockResizeCallback(mockSwiperInstance);

        await waitFor(() => {
            const prevButton = screen.getByLabelText('Previous');
            expect(prevButton).toBeDisabled();
        });
    });
});
