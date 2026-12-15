import { render, screen, fireEvent } from '@testing-library/react';
import { SearchBar, SearchBarProps } from './SearchBar';
import { SearchItemWrapperProps } from './search-item-wrapper/SearchItemWrapper';
import { TooltipProps } from '@/components/admin/tooltip/Tooltip';
import { useScrollHandler } from '@/hooks/common/use-scroll-handler/useScrollHandler';
import { useObserveElementSize } from '@/hooks/common/use-observe-element-size/useObserveElementSize';
import { useContainerSizeFromChildren } from '@/hooks/common/use-container-size-from-children/useContainerSizeFromChildren';
import {
    useDebouncedValueCallback,
    UseDebouncedValueCallbackProps,
} from '@/hooks/common/use-debounced-value-callback/useDebouncedValueCallback';

interface TestItem {
    id: number;
    name: string;
}

jest.mock('@/hooks/common/use-on-click-outside/useOnClickOutside');
jest.mock('@/hooks/common/use-scroll-handler/useScrollHandler');
jest.mock('@/hooks/common/use-debounced-value-callback/useDebouncedValueCallback');
jest.mock('@/hooks/common/use-observe-element-size/useObserveElementSize');
jest.mock('@/hooks/common/use-container-size-from-children/useContainerSizeFromChildren');

// @ts-ignore
jest.mock('./search-item-wrapper/SearchItemWrapper', () => ({
    SearchItemWrapper: ({ item, onSelect, getItemLabel, isActive }: SearchItemWrapperProps<TestItem>) => (
        // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
        <li
            className={`suggestion-item ${isActive ? 'active' : ''}`}
            onClick={onSelect}
            onKeyDown={(e) => e.key === 'Enter' && onSelect?.()}
            data-testid={`suggestion-${getItemLabel(item)}`}
        >
            {getItemLabel(item)}
        </li>
    ),
}));

jest.mock('@/components/common/inline-loader/InlineLoader', () => ({
    InlineLoader: () => <div data-testid="inline-loader" />,
}));

jest.mock('@/components/admin/tooltip/Tooltip', () => ({
    Tooltip: ({ children }: Partial<TooltipProps>) => <div data-testid="tooltip">{children}</div>,
}));

jest.mock('@/assets/icons/la_search.svg', () => ({
    ReactComponent: ({ className }: { className?: string }) => <svg data-testid="search-icon" className={className} />,
}));

jest.mock('@/assets/icons/remove-query.svg', () => ({
    ReactComponent: ({ className }: { className?: string }) => <svg data-testid="clear-icon" className={className} />,
}));

describe('SearchBar', () => {
    const mockSuggestions: TestItem[] = [
        { id: 1, name: 'Apple' },
        { id: 2, name: 'Banana' },
        { id: 3, name: 'Cherry' },
    ];

    const defaultProps: SearchBarProps<TestItem> = {
        searchItems: mockSuggestions,
        onQueryChange: jest.fn(),
        onSearchItemSelect: jest.fn(),
        getSearchItemKey: (item) => item.id,
        getSearchItemLabel: (item) => item.name,
        onLoadMore: jest.fn(),
        isLoading: false,
        hasMore: true,
    };

    // Hook mocks
    const setupHookMocks = () => {
        (useScrollHandler as jest.Mock).mockReturnValue({ handleScroll: jest.fn() });
        (useObserveElementSize as jest.Mock).mockReturnValue({ width: 300 });
        (useContainerSizeFromChildren as jest.Mock).mockReturnValue({ calculatedSize: 200 });
        (useDebouncedValueCallback as jest.Mock).mockImplementation(
            ({ value, callback, isDisabled }: UseDebouncedValueCallbackProps<string>) => {
                if (!isDisabled) {
                    callback(value);
                }
            },
        );
    };

    beforeAll(() => {
        Element.prototype.scrollIntoView = jest.fn();
    });

    beforeEach(() => {
        jest.clearAllMocks();
        setupHookMocks();
    });

    // Render helpers
    const renderSearchBar = (overrideProps: Partial<SearchBarProps<TestItem>> = {}) =>
        render(<SearchBar {...defaultProps} {...overrideProps} />);

    // Element getters
    const getInput = () => screen.getByRole('textbox');
    const getClearButton = () => screen.queryByRole('button');
    const getSearchIcon = () => screen.getByTestId('search-icon');
    const getClearIcon = () => screen.queryByTestId('clear-icon');
    const getSuggestionsList = () => screen.queryByRole('list');
    const getSuggestionItem = (name: string) => screen.queryByTestId(`suggestion-${name}`);
    const getNotFoundMessage = () => screen.queryByText('No items found');
    const getLoader = () => screen.queryByTestId('inline-loader');

    // Action helpers
    const typeInInput = (value: string) => fireEvent.change(getInput(), { target: { value } });
    const clickClearButton = () => {
        const clearButton = getClearButton();
        if (clearButton) fireEvent.click(clearButton);
    };
    const pressKey = (key: string) => fireEvent.keyDown(getInput(), { key });
    const clickSuggestion = (name: string) => {
        const suggestion = getSuggestionItem(name);
        if (suggestion) fireEvent.click(suggestion);
    };
    const searchAndSelect = (name = 'Apple') => {
        typeInInput(name.charAt(0).toLowerCase());
        clickSuggestion(name);
    };

    // Assertion helpers
    const expectDropdownToBeVisible = () => expect(getSuggestionsList()).toBeInTheDocument();
    const expectDropdownToBeHidden = () => expect(getSuggestionsList()).not.toBeInTheDocument();
    const expectInputValue = (value: string) => expect(getInput()).toHaveValue(value);
    const expectSuggestionToBeActive = (name: string) => expect(getSuggestionItem(name)).toHaveClass('active');

    describe('Basic rendering', () => {
        it.each([
            ['default', undefined, 'Search...'],
            ['custom', 'Search items...', 'Search items...'],
        ])('renders search input with %s placeholder', (_label, placeholder, expected) => {
            renderSearchBar({ placeholder });
            expect(getInput()).toBeInTheDocument();
            expect(getInput()).toHaveAttribute('placeholder', expected);
        });

        it('renders search icon', () => {
            renderSearchBar();
            expect(getSearchIcon()).toBeInTheDocument();
        });

        it('does not show clear button when input is empty', () => {
            renderSearchBar();
            expect(getClearButton()).not.toBeInTheDocument();
            expect(getClearIcon()).not.toBeInTheDocument();
        });

        it('shows clear button and icon when input has value', () => {
            renderSearchBar();
            typeInInput('test');
            expect(getClearButton()).toBeInTheDocument();
            expect(getClearIcon()).toBeInTheDocument();
        });

        describe('maxCharactersToSearch', () => {
            it('sets maxLength on input when provided', () => {
                renderSearchBar({ maxCharactersToSearch: 5 });
                expect(getInput()).toHaveAttribute('maxLength', '5');
            });

            it('does not set maxLength on input when not provided', () => {
                renderSearchBar();
                expect(getInput()).not.toHaveAttribute('maxLength');
            });

            it.each([
                [5, '123456789', '12345'],
                [3, 'abcdef', 'abc'],
                [10, 'abcdefghijk', 'abcdefghij'],
                [1, 'abc', 'a'],
            ])('limits the value to %i characters: %j -> %j', (max, typed, expected) => {
                const onQueryChange = jest.fn();
                renderSearchBar({ maxCharactersToSearch: max, onQueryChange });

                typeInInput(typed);

                expectInputValue(expected);
                expect(onQueryChange).toHaveBeenCalledWith(expected);
            });
        });
    });

    describe('Dropdown behavior', () => {
        it.each([
            ['shows', 'ap', expectDropdownToBeVisible],
            ['hides', 'a', expectDropdownToBeHidden],
        ])(
            '%s dropdown when the input length is compared with minCharactersToSearch=2 (%j)',
            (_label, typed, expectation) => {
                renderSearchBar({ minCharactersToSearch: 2 });
                typeInInput(typed);
                expectation();
            },
        );

        it('shows dropdown on focus when input meets requirements', () => {
            renderSearchBar();
            typeInInput('test');
            expectDropdownToBeVisible();
        });

        it('renders suggestions in dropdown', () => {
            renderSearchBar();
            typeInInput('a');
            mockSuggestions.forEach(({ name }) => expect(getSuggestionItem(name)).toBeInTheDocument());
        });

        it('shows not found message when no suggestions and not loading', () => {
            renderSearchBar({ searchItems: [], notFoundMessage: 'No items found' });
            typeInInput('test');
            expect(getNotFoundMessage()).toBeInTheDocument();
        });

        it('shows loader during initial loading when no items are present', () => {
            renderSearchBar({ isLoading: true, searchItems: [] });
            typeInInput('test');
            expect(getLoader()).toBeInTheDocument();
        });

        it('does not show loader while loading more items', () => {
            renderSearchBar({ isLoading: true });
            typeInInput('test');
            expect(getLoader()).not.toBeInTheDocument();
        });
    });

    describe('Focus behavior', () => {
        it('does not show dropdown on focus when input is below minimum characters', () => {
            renderSearchBar({ minCharactersToSearch: 3 });
            typeInInput('ab');
            expectDropdownToBeHidden();

            fireEvent.focus(getInput());
            expectDropdownToBeHidden();
        });

        it('restores dropdown on focus when input meets minimum characters', () => {
            renderSearchBar();
            typeInInput('test');
            expectDropdownToBeVisible();

            pressKey('Escape');
            expectDropdownToBeHidden();

            fireEvent.focus(getInput());
            expectDropdownToBeVisible();
        });
    });

    describe('Mouse interactions', () => {
        it('resets active index on mouse leave from suggestions list', () => {
            renderSearchBar();
            typeInInput('a');
            pressKey('ArrowDown');
            expectSuggestionToBeActive('Apple');

            const list = getSuggestionsList();
            if (list) fireEvent.mouseLeave(list);

            expect(getSuggestionItem('Apple')).not.toHaveClass('active');
        });
    });

    describe('User interactions', () => {
        it('calls onSuggestionSelect when suggestion is clicked', () => {
            renderSearchBar();
            searchAndSelect();
            expect(defaultProps.onSearchItemSelect).toHaveBeenCalledWith(mockSuggestions[0]);
        });

        it('updates input value when suggestion is selected', () => {
            renderSearchBar();
            searchAndSelect();
            expectInputValue('Apple');
        });

        it('clears input when clear button is clicked', () => {
            renderSearchBar();
            typeInInput('test');
            clickClearButton();
            expectInputValue('');
            expect(defaultProps.onQueryChange).toHaveBeenCalledWith('');
        });

        it('calls onClear when clear button is clicked', () => {
            const onClear = jest.fn();
            renderSearchBar({ onClear });
            typeInInput('test');
            clickClearButton();
            expect(onClear).toHaveBeenCalled();
        });
    });

    describe('Keyboard navigation', () => {
        it('navigates down with arrow key', () => {
            renderSearchBar();
            typeInInput('a');
            pressKey('ArrowDown');
            expectSuggestionToBeActive('Apple');
        });

        it('navigates up with arrow key', () => {
            renderSearchBar();
            typeInInput('a');
            pressKey('ArrowDown');
            pressKey('ArrowDown');
            pressKey('ArrowUp');
            expectSuggestionToBeActive('Apple');
        });

        it('selects suggestion with Enter key', () => {
            renderSearchBar();
            typeInInput('a');
            pressKey('ArrowDown');
            pressKey('Enter');
            expect(defaultProps.onSearchItemSelect).toHaveBeenCalledWith(mockSuggestions[0]);
        });

        it('closes dropdown with Escape key', () => {
            renderSearchBar();
            typeInInput('a');
            pressKey('Escape');
            expectDropdownToBeHidden();
        });
    });

    describe('Enter with an empty query', () => {
        const emptyQueries = ['', '   '];
        const onClear = jest.fn();
        const onQueryChange = jest.fn();

        const renderWithCallbacks = (overrideProps: Partial<SearchBarProps<TestItem>> = {}) =>
            renderSearchBar({ onClear, onQueryChange, ...overrideProps });

        const renderWithSelectedItem = (overrideProps: Partial<SearchBarProps<TestItem>> = {}) => {
            const utils = renderWithCallbacks(overrideProps);
            searchAndSelect();
            onClear.mockClear();
            onQueryChange.mockClear();
            return utils;
        };

        const expectSearchNotCleared = () => {
            expect(onClear).not.toHaveBeenCalled();
            expect(onQueryChange).not.toHaveBeenCalled();
        };

        describe('when no search item was selected', () => {
            it.each(emptyQueries)('does nothing when the field contains %j', (query) => {
                renderWithCallbacks();
                typeInInput(query);
                onQueryChange.mockClear();

                pressKey('Enter');

                expectSearchNotCleared();
            });

            it('does nothing after the text was typed and erased by hand', () => {
                renderWithCallbacks();
                typeInInput('abc');
                onQueryChange.mockClear();
                typeInInput('');

                pressKey('Enter');

                expectSearchNotCleared();
            });
        });

        describe('after a search item was selected', () => {
            it.each(emptyQueries)('clears the search when the field contains %j', (query) => {
                renderWithSelectedItem();
                typeInInput(query);

                pressKey('Enter');

                expect(onClear).toHaveBeenCalledTimes(1);
                expect(onQueryChange).toHaveBeenCalledWith('');
                expectInputValue('');
            });

            it('resets the dropdown and the active suggestion, not only the parent', () => {
                renderWithSelectedItem();
                typeInInput('   ');
                pressKey('ArrowDown');
                expectDropdownToBeVisible();
                expectSuggestionToBeActive('Apple');

                pressKey('Enter');

                expectDropdownToBeHidden();
                expectInputValue('');
            });

            it('still clears when text was typed after the selection and then erased', () => {
                renderWithSelectedItem();
                typeInInput('x');
                typeInInput('');

                pressKey('Enter');

                expect(onClear).toHaveBeenCalledTimes(1);
            });

            it('clears only once: the next Enter does nothing', () => {
                renderWithSelectedItem();
                typeInInput('');

                pressKey('Enter');
                onClear.mockClear();
                onQueryChange.mockClear();
                pressKey('Enter');

                expectSearchNotCleared();
            });

            it('does nothing after the search was cleared with the clear button', () => {
                renderWithSelectedItem();
                clickClearButton();
                onClear.mockClear();
                onQueryChange.mockClear();

                pressKey('Enter');

                expectSearchNotCleared();
            });

            it('does not clear while the field still has text', () => {
                renderWithSelectedItem();

                pressKey('Enter');

                expectSearchNotCleared();
            });

            it('does not fail when onClear is not provided', () => {
                renderWithSelectedItem({ onClear: undefined });
                typeInInput('');

                expect(() => pressKey('Enter')).not.toThrow();
            });
        });
    });
});
