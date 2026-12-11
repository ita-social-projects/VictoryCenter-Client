import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { SearchBar, SearchBarProps } from './SearchBar';
import { SearchItemWrapperProps } from './search-item-wrapper/SearchItemWrapper';
import { TooltipProps } from '@/components/admin/tooltip/Tooltip';
import { UseDebouncedValueCallbackProps } from '@/hooks/common/use-debounced-value-callback/useDebouncedValueCallback';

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

    beforeAll(() => {
        Element.prototype.scrollIntoView = jest.fn();
    });

    beforeEach(() => {
        jest.clearAllMocks();

        require('@/hooks/common/use-scroll-handler/useScrollHandler').useScrollHandler.mockReturnValue({
            handleScroll: jest.fn(),
        });
        require('@/hooks/common/use-observe-element-size/useObserveElementSize').useObserveElementSize.mockReturnValue({
            width: 300,
        });
        require('@/hooks/common/use-container-size-from-children/useContainerSizeFromChildren').useContainerSizeFromChildren.mockReturnValue(
            {
                calculatedSize: 200,
            },
        );
        require('@/hooks/common/use-debounced-value-callback/useDebouncedValueCallback').useDebouncedValueCallback.mockImplementation(
            ({ value, callback, isDisabled }: UseDebouncedValueCallbackProps<string>) => {
                if (!isDisabled) {
                    callback(value);
                }
            },
        );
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

    // Assertion helpers
    const expectDropdownToBeVisible = () => expect(getSuggestionsList()).toBeInTheDocument();
    const expectDropdownToBeHidden = () => expect(getSuggestionsList()).not.toBeInTheDocument();
    const expectInputValue = (value: string) => expect(getInput()).toHaveValue(value);
    const expectSuggestionToBeActive = (name: string) => expect(getSuggestionItem(name)).toHaveClass('active');

    describe('Basic rendering', () => {
        it('renders search input with default placeholder', () => {
            renderSearchBar();
            expect(getInput()).toBeInTheDocument();
            expect(getInput()).toHaveAttribute('placeholder', 'Search...');
        });

        it('renders search input with custom placeholder', () => {
            renderSearchBar({ placeholder: 'Search items...' });
            expect(getInput()).toHaveAttribute('placeholder', 'Search items...');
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

        it('sets maxLength on input when maxCharactersToSearch is provided', () => {
            renderSearchBar({ maxCharactersToSearch: 5 });

            const input = getInput();
            expect(input).toHaveAttribute('maxLength', '5');
        });

        it('does not set maxLength on input when maxCharactersToSearch is not provided', () => {
            renderSearchBar();

            const input = getInput();
            expect(input).not.toHaveAttribute('maxLength');
        });

        it('limits input value length according to maxCharactersToSearch', () => {
            renderSearchBar({ maxCharactersToSearch: 5 });

            typeInInput('123456789');

            expect(getInput()).toHaveValue('12345');
        });

        it('does not pass value longer than maxCharactersToSearch to onQueryChange', () => {
            const onQueryChange = jest.fn();
            renderSearchBar({ maxCharactersToSearch: 5, onQueryChange });

            typeInInput('123456789');

            expect(onQueryChange).toHaveBeenCalledWith('12345');
        });

        it('supports different maxCharactersToSearch values', () => {
            const { rerender } = renderSearchBar({ maxCharactersToSearch: 3 });

            typeInInput('abcdef');
            expect(getInput()).toHaveValue('abc');

            rerender(<SearchBar {...defaultProps} maxCharactersToSearch={10} />);

            typeInInput('abcdefghijk');
            expect(getInput()).toHaveValue('abcdefghij');
        });

        it('allows only one character when maxCharactersToSearch is 1', () => {
            renderSearchBar({ maxCharactersToSearch: 1 });

            typeInInput('abc');

            expect(getInput()).toHaveValue('a');
        });
    });

    describe('Dropdown behavior', () => {
        it('shows dropdown when typing meets minimum characters', () => {
            renderSearchBar({ minCharactersToSearch: 2 });
            typeInInput('ap');
            expectDropdownToBeVisible();
        });

        it('hides dropdown when input is below minimum characters', () => {
            renderSearchBar({ minCharactersToSearch: 2 });
            typeInInput('a');
            expectDropdownToBeHidden();
        });

        it('shows dropdown on focus when input meets requirements', () => {
            renderSearchBar();
            typeInInput('test');
            expectDropdownToBeVisible();
        });

        it('renders suggestions in dropdown', () => {
            renderSearchBar();
            typeInInput('a');
            expect(getSuggestionItem('Apple')).toBeInTheDocument();
            expect(getSuggestionItem('Banana')).toBeInTheDocument();
            expect(getSuggestionItem('Cherry')).toBeInTheDocument();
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
            typeInInput('a');
            clickSuggestion('Apple');
            expect(defaultProps.onSearchItemSelect).toHaveBeenCalledWith(mockSuggestions[0]);
        });

        it('updates input value when suggestion is selected', () => {
            renderSearchBar();
            typeInInput('a');
            clickSuggestion('Apple');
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
        it.each(['', '   '])('calls onClear when Enter is pressed and the field contains %j', (query) => {
            const onClear = jest.fn();
            renderSearchBar({ onClear });

            if (query) {
                typeInInput(query);
            }
            pressKey('Enter');

            expect(onClear).toHaveBeenCalledTimes(1);
        });

        it('does not call onClear when the field has text', () => {
            const onClear = jest.fn();
            renderSearchBar({ onClear });

            typeInInput('abc');
            pressKey('Enter');

            expect(onClear).not.toHaveBeenCalled();
        });

        it('does not fail when onClear is not provided', () => {
            renderSearchBar({ onClear: undefined });

            expect(() => pressKey('Enter')).not.toThrow();
        });
    });
});
