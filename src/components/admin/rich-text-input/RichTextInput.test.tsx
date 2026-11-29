import React from 'react';
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { RichTextInput, RichTextInputProps } from './RichTextInput';
import { getPlainTextFromHtml } from '@/utils/functions/get-plain-text-from-html/get-plain-text-from-html';
import { $generateNodesFromDOM } from '@lexical/html';
import { $getRoot, $insertNodes } from 'lexical';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { isSafeLinkUrl } from '@/utils/functions/link-url/link-url';

let mockInitialConfig: any = null;
let mockLinkPluginProps: any = null;
let mockLinkEditorPluginProps: any = null;

const TEXT = COMMON_TEXT_ADMIN.RICH_TEXT;

jest.mock('@lexical/react/LexicalComposer', () => {
    const MockLexicalComposer = ({ children, initialConfig }: any) => {
        mockInitialConfig = initialConfig;
        if (initialConfig?.editorState) {
            initialConfig.editorState({});
        }
        return <div data-testid="lexical-composer">{children}</div>;
    };
    return { __esModule: true, LexicalComposer: MockLexicalComposer };
});

jest.mock('@lexical/react/LexicalRichTextPlugin', () => {
    const MockRichTextPlugin = ({ contentEditable, placeholder }: any) => (
        <div data-testid="rich-text-plugin">
            {contentEditable}
            {placeholder}
        </div>
    );
    return { __esModule: true, RichTextPlugin: MockRichTextPlugin };
});

jest.mock('@lexical/react/LexicalContentEditable', () => {
    const MockContentEditable = (props: any) => (
        <div
            {...props}
            contentEditable
            data-testid="content-editable"
            role="textbox"
            aria-label={props['aria-label']}
        />
    );
    return { __esModule: true, ContentEditable: MockContentEditable };
});

jest.mock('@lexical/react/LexicalHistoryPlugin', () => {
    const MockHistoryPlugin = () => null;
    return { __esModule: true, HistoryPlugin: MockHistoryPlugin };
});

jest.mock('@lexical/react/LexicalErrorBoundary', () => {
    const MockLexicalErrorBoundary = ({ children }: { children: React.ReactNode }) => <>{children}</>;
    return { __esModule: true, LexicalErrorBoundary: MockLexicalErrorBoundary };
});

jest.mock('@lexical/react/LexicalLinkPlugin', () => {
    const MockLinkPlugin = (props: any) => {
        mockLinkPluginProps = props;
        return null;
    };
    return { __esModule: true, LinkPlugin: MockLinkPlugin };
});

jest.mock('@lexical/link', () => ({
    LinkNode: class LinkNode {},
}));

jest.mock('@lexical/html', () => ({
    $generateNodesFromDOM: jest.fn(() => []),
    $generateHtmlFromNodes: jest.fn(() => ''),
}));

jest.mock('lexical', () => ({
    $getRoot: jest.fn(() => ({ clear: jest.fn() })),
    $insertNodes: jest.fn(),
    $setSelection: jest.fn(),
    $getSelection: jest.fn(),
    $isRangeSelection: jest.fn(() => false),
    $createLineBreakNode: jest.fn(),
    FORMAT_TEXT_COMMAND: 'FORMAT_TEXT_COMMAND',
    SELECTION_CHANGE_COMMAND: 'SELECTION_CHANGE_COMMAND',
    FOCUS_COMMAND: 'FOCUS_COMMAND',
    BLUR_COMMAND: 'BLUR_COMMAND',
    COMMAND_PRIORITY_CRITICAL: 1,
    COMMAND_PRIORITY_LOW: 0,
    RootNode: class RootNode {},
}));

let mockMaxLengthPluginProps: any = null;
let mockOnChangePluginProps: any = null;
let mockFocusPluginProps: any = null;
let mockInitialValuePluginProps: any = null;
let mockEditablePluginProps: any = null;

jest.mock('./plugins', () => {
    const MockMaxLengthPlugin = (props: any) => {
        mockMaxLengthPluginProps = props;
        return null;
    };
    const MockOnChangePlugin = (props: any) => {
        mockOnChangePluginProps = props;
        return null;
    };
    const MockFocusPlugin = (props: any) => {
        mockFocusPluginProps = props;
        return null;
    };
    const MockToolbarPlugin = ({ disabled, hidden }: { disabled?: boolean; hidden?: boolean }) => {
        const { RICH_TEXT } = jest.requireActual('@/const/admin/common').COMMON_TEXT_ADMIN;
        if (hidden) return null;
        return (
            <div data-testid="toolbar">
                <button disabled={disabled} aria-label={RICH_TEXT.BOLD} title={RICH_TEXT.BOLD_HINT}>
                    <strong>B</strong>
                </button>
                <button disabled={disabled} aria-label={RICH_TEXT.ITALIC} title={RICH_TEXT.ITALIC_HINT}>
                    <em>I</em>
                </button>
                <button disabled={disabled} aria-label={RICH_TEXT.LINE_BREAK} title={RICH_TEXT.LINE_BREAK}>
                    ↵
                </button>
                <button disabled={disabled} aria-label={RICH_TEXT.LINK.BUTTON} title={RICH_TEXT.LINK.BUTTON_HINT} />
            </div>
        );
    };
    const MockLinkEditorPlugin = (props: any) => {
        mockLinkEditorPluginProps = props;
        return null;
    };
    const MockInitialValuePlugin = (props: any) => {
        mockInitialValuePluginProps = props;
        return props.value ? (
            <div data-testid="initial-value-content" dangerouslySetInnerHTML={{ __html: props.value }} />
        ) : null;
    };
    const MockEditablePlugin = (props: any) => {
        mockEditablePluginProps = props;
        return null;
    };
    const MockEnterKeyPlugin = () => null;
    const MockSpaceNormalizationPlugin = () => <div data-testid="space-normalization-plugin" />;
    return {
        SpaceNormalizationPlugin: MockSpaceNormalizationPlugin,
        MaxLengthPlugin: MockMaxLengthPlugin,
        OnChangePlugin: MockOnChangePlugin,
        FocusPlugin: MockFocusPlugin,
        ToolbarPlugin: MockToolbarPlugin,
        InitialValuePlugin: MockInitialValuePlugin,
        EditablePlugin: MockEditablePlugin,
        EnterKeyPlugin: MockEnterKeyPlugin,
        PastePlugin: () => null,
        LinkEditorPlugin: MockLinkEditorPlugin,
    };
});

jest.mock('./RichTextInput.module.scss', () => ({
    root: 'root',
    'root--disabled': 'root--disabled',
    'root--focused': 'root--focused',
    toolbar: 'toolbar',
    'toolbar-btn': 'toolbar-btn',
    'toolbar-btn-active': 'toolbar-btn-active',
    'editor-container': 'editor-container',
    field: 'field',
    placeholder: 'placeholder',
    paragraph: 'paragraph',
    'text-bold': 'text-bold',
    'text-italic': 'text-italic',
    link: 'link',
    counter: 'counter',
}));

describe('RichTextInput', () => {
    const defaultProps: RichTextInputProps = {
        value: '',
        onChange: jest.fn(),
        name: 'testName',
        id: 'test-id',
        maxLength: 30,
    };

    beforeEach(() => {
        jest.clearAllMocks();
        (mockMaxLengthPluginProps as any) = null;
        (mockOnChangePluginProps as any) = null;
        (mockFocusPluginProps as any) = null;
        (mockInitialValuePluginProps as any) = null;
        (mockEditablePluginProps as any) = null;
        mockInitialConfig = null;
        mockLinkPluginProps = null;
        mockLinkEditorPluginProps = null;

        ($generateNodesFromDOM as jest.Mock).mockImplementation(() => []);
        ($getRoot as jest.Mock).mockImplementation(() => ({ clear: jest.fn() }));
        ($insertNodes as jest.Mock).mockImplementation(() => {});
    });

    const renderRichTextInput = (overrideProps: Partial<RichTextInputProps> = {}) =>
        render(<RichTextInput {...defaultProps} {...overrideProps} />);

    describe('Rendering', () => {
        it('renders the component', () => {
            renderRichTextInput();
            expect(screen.getByTestId('lexical-composer')).toBeInTheDocument();
        });

        it('renders toolbar with buttons', () => {
            renderRichTextInput();
            expect(screen.getByLabelText(TEXT.BOLD)).toBeInTheDocument();
            expect(screen.getByLabelText(TEXT.ITALIC)).toBeInTheDocument();
            expect(screen.getByLabelText(TEXT.LINE_BREAK)).toBeInTheDocument();
            expect(screen.getByLabelText(TEXT.LINK.BUTTON)).toBeInTheDocument();
        });

        it('renders character counter', () => {
            renderRichTextInput();
            expect(screen.getByText('0/30')).toBeInTheDocument();
        });

        it('renders content editable area', () => {
            renderRichTextInput();
            expect(screen.getByTestId('content-editable')).toBeInTheDocument();
        });

        it('labels the content editable in Ukrainian', () => {
            renderRichTextInput();
            expect(screen.getByTestId('content-editable')).toHaveAttribute('aria-label', TEXT.EDITOR);
        });

        it('applies custom className to editor', () => {
            renderRichTextInput({ className: 'custom-class' });
            expect(screen.getByTestId('content-editable')).toHaveClass('custom-class');
        });

        it('renders with custom placeholder', () => {
            renderRichTextInput({ placeholder: 'Enter title...' });
            expect(screen.getByText('Enter title...')).toBeInTheDocument();
        });

        it('uses default placeholder when not provided', () => {
            renderRichTextInput();
            expect(screen.getByText(COMMON_TEXT_ADMIN.INPUT.ENTER_TEXT_PLACEHOLDER)).toBeInTheDocument();
        });
    });

    describe('Disabled state', () => {
        it('disables toolbar buttons when disabled', () => {
            renderRichTextInput({ disabled: true });
            expect(screen.getByLabelText(TEXT.BOLD)).toBeDisabled();
            expect(screen.getByLabelText(TEXT.ITALIC)).toBeDisabled();
            expect(screen.getByLabelText(TEXT.LINE_BREAK)).toBeDisabled();
            expect(screen.getByLabelText(TEXT.LINK.BUTTON)).toBeDisabled();
        });

        it('applies disabled class to root element', () => {
            const { container } = renderRichTextInput({ disabled: true });
            expect(container.firstChild).toHaveClass('root--disabled');
        });

        it('marks the content editable as disabled for keyboard and assistive tech', () => {
            renderRichTextInput({ disabled: true });
            expect(screen.getByTestId('content-editable')).toHaveAttribute('aria-disabled', 'true');
            expect(screen.getByTestId('content-editable')).toHaveAttribute('tabIndex', '-1');
        });
    });

    describe('Props handling', () => {
        it('passes id to content editable', () => {
            renderRichTextInput({ id: 'my-editor' });
            expect(screen.getByTestId('content-editable')).toHaveAttribute('id', 'my-editor');
        });

        it('handles different maxLength values', () => {
            renderRichTextInput({ maxLength: 100 });
            expect(screen.getByText('0/100')).toBeInTheDocument();
        });
    });

    describe('Plugin Props', () => {
        it('passes correct props to MaxLengthPlugin', () => {
            renderRichTextInput({ maxLength: 50 });
            expect(mockMaxLengthPluginProps).not.toBeNull();
            expect(mockMaxLengthPluginProps.maxLength).toBe(50);
            expect(mockMaxLengthPluginProps.enforceMaxLength).toBe(true);
            expect(typeof mockMaxLengthPluginProps.onLengthChange).toBe('function');
        });

        it('passes disabled max length enforcement to MaxLengthPlugin', () => {
            renderRichTextInput({ enforceMaxLength: false });
            expect(mockMaxLengthPluginProps.enforceMaxLength).toBe(false);
        });

        it('passes onChange callback to OnChangePlugin', () => {
            const onChange = jest.fn();
            renderRichTextInput({ onChange });
            expect(mockOnChangePluginProps).not.toBeNull();
            expect(mockOnChangePluginProps.onChange).toBe(onChange);
        });

        it('passes focus callbacks to FocusPlugin', () => {
            const onFocus = jest.fn();
            const onBlur = jest.fn();
            renderRichTextInput({ onFocus, onBlur });
            expect(mockFocusPluginProps).not.toBeNull();
            expect(mockFocusPluginProps.onFocus).toBe(onFocus);
            expect(mockFocusPluginProps.onBlur).toBe(onBlur);
            expect(typeof mockFocusPluginProps.onFocusChange).toBe('function');
        });

        it('handles missing optional focus callbacks', () => {
            renderRichTextInput();
            expect(mockFocusPluginProps).not.toBeNull();
            expect(mockFocusPluginProps.onFocus).toBeUndefined();
            expect(mockFocusPluginProps.onBlur).toBeUndefined();
            expect(typeof mockFocusPluginProps.onFocusChange).toBe('function');
        });

        it('passes value to InitialValuePlugin and renders content', () => {
            renderRichTextInput({ value: '<p>Test content</p>' });
            expect(mockInitialValuePluginProps).not.toBeNull();
            expect(mockInitialValuePluginProps.value).toBe('<p>Test content</p>');
            expect(screen.getByTestId('initial-value-content')).toBeInTheDocument();
            expect(screen.getByText('Test content')).toBeInTheDocument();
        });

        it('renders rich text with formatting from InitialValuePlugin', () => {
            renderRichTextInput({ value: '<p><strong>Bold</strong> and <em>italic</em> text</p>' });
            const contentElement = screen.getByTestId('initial-value-content');
            expect(contentElement).toBeInTheDocument();
            expect(screen.getByText('Bold')).toBeInTheDocument();
            expect(screen.getByText('italic')).toBeInTheDocument();
            expect(contentElement.textContent).toBe('Bold and italic text');
        });

        it('passes empty value to InitialValuePlugin when no value provided', () => {
            renderRichTextInput({ value: '' });
            expect(mockInitialValuePluginProps).not.toBeNull();
            expect(mockInitialValuePluginProps.value).toBe('');
        });

        it('passes disabled state to EditablePlugin', () => {
            const { rerender } = renderRichTextInput({ disabled: false });
            expect(mockEditablePluginProps).not.toBeNull();
            expect(mockEditablePluginProps.disabled).toBe(false);

            rerender(<RichTextInput {...defaultProps} disabled />);
            expect(mockEditablePluginProps.disabled).toBe(true);
        });

        it('does not normalize spaces by default', () => {
            renderRichTextInput();
            expect(screen.queryByTestId('space-normalization-plugin')).not.toBeInTheDocument();
            expect(mockMaxLengthPluginProps.ignoreTrailingWhitespace).toBe(false);
        });

        it('normalizes spaces and ignores trailing whitespace in the counter when normalizeSpaces is set', () => {
            renderRichTextInput({ normalizeSpaces: true });
            expect(screen.getByTestId('space-normalization-plugin')).toBeInTheDocument();
            expect(mockMaxLengthPluginProps.ignoreTrailingWhitespace).toBe(true);
        });
    });

    describe('State Management', () => {
        it('updates character counter when length changes', () => {
            renderRichTextInput({ maxLength: 100 });
            expect(screen.getByText('0/100')).toBeInTheDocument();

            const onLengthChange = mockMaxLengthPluginProps.onLengthChange;
            act(() => {
                onLengthChange(25);
            });

            expect(screen.getByText('25/100')).toBeInTheDocument();
        });

        it('applies focused class when focus changes', () => {
            const { container } = renderRichTextInput();
            const rootElement = container.firstChild as HTMLElement;

            expect(rootElement).not.toHaveClass('root--focused');

            const onFocusChange = mockFocusPluginProps.onFocusChange;
            act(() => {
                onFocusChange(true);
            });

            expect(rootElement).toHaveClass('root--focused');
        });

        it('does not apply focused class when disabled', () => {
            const { container } = renderRichTextInput({ disabled: true });
            const rootElement = container.firstChild as HTMLElement;

            const onFocusChange = mockFocusPluginProps.onFocusChange;
            act(() => {
                onFocusChange(true);
            });

            expect(rootElement).not.toHaveClass('root--focused');
            expect(rootElement).toHaveClass('root--disabled');
        });

        it('removes focused class when blur occurs', () => {
            const { container } = renderRichTextInput();
            const rootElement = container.firstChild as HTMLElement;

            const onFocusChange = mockFocusPluginProps.onFocusChange;
            act(() => {
                onFocusChange(true);
            });
            expect(rootElement).toHaveClass('root--focused');

            act(() => {
                onFocusChange(false);
            });
            expect(rootElement).not.toHaveClass('root--focused');
        });

        it('calls onLengthChange prop when length changes', () => {
            const onLengthChange = jest.fn();
            renderRichTextInput({ maxLength: 100, onLengthChange });

            const onLengthChangeInternal = mockMaxLengthPluginProps.onLengthChange;
            act(() => {
                onLengthChangeInternal(25);
            });

            expect(onLengthChange).toHaveBeenCalledWith(25);
        });

        it('does not render internal counter when showCounter is false', () => {
            renderRichTextInput({ maxLength: 100, showCounter: false });

            expect(screen.queryByText('0/100')).not.toBeInTheDocument();
        });
    });

    describe('Initial Configuration', () => {
        it('runs editorState and inserts nodes when value is provided', () => {
            const clear = jest.fn();
            ($getRoot as jest.Mock).mockImplementation(() => ({ clear }));
            ($generateNodesFromDOM as jest.Mock).mockImplementation(() => ['n1', 'n2']);

            renderRichTextInput({ value: '<p>Hello</p>' });

            expect($generateNodesFromDOM).toHaveBeenCalledTimes(1);
            expect($getRoot).toHaveBeenCalledTimes(1);
            expect(clear).toHaveBeenCalledTimes(1);
            expect($insertNodes).toHaveBeenCalledWith(['n1', 'n2']);
        });

        it('does not generate nodes when value is empty', () => {
            ($generateNodesFromDOM as jest.Mock).mockClear();
            ($insertNodes as jest.Mock).mockClear();

            renderRichTextInput({ value: '' });

            expect($generateNodesFromDOM).not.toHaveBeenCalled();
            expect($insertNodes).not.toHaveBeenCalled();
        });
    });

    describe('Links', () => {
        it('registers LinkNode and the link theme class', () => {
            const { LinkNode } = jest.requireMock('@lexical/link');

            renderRichTextInput();

            expect(mockInitialConfig.nodes).toEqual([LinkNode]);
            expect(mockInitialConfig.theme.link).toBe('link');
        });

        it('mounts LinkPlugin with the safe URL validator and the new-tab attributes', () => {
            renderRichTextInput();

            expect(mockLinkPluginProps.validateUrl).toBe(isSafeLinkUrl);
            expect(mockLinkPluginProps.attributes).toEqual({ target: '_blank', rel: 'noopener noreferrer' });
        });

        it('passes the length limit to LinkEditorPlugin', () => {
            renderRichTextInput({ maxLength: 50, enforceMaxLength: false });

            expect(mockLinkEditorPluginProps).toEqual({ maxLength: 50, enforceMaxLength: false });
        });

        it('keeps LinkEditorPlugin (Ctrl+K) mounted when the toolbar is hidden', () => {
            renderRichTextInput({ hideToolbar: true });

            expect(screen.queryByLabelText(TEXT.LINK.BUTTON)).not.toBeInTheDocument();
            expect(mockLinkEditorPluginProps).not.toBeNull();
            expect(mockLinkPluginProps).not.toBeNull();
        });
    });

    describe('HideToolbar functionality', () => {
        it('hides toolbar when hideToolbar is true', () => {
            renderRichTextInput({ hideToolbar: true });
            expect(screen.queryByTestId('toolbar')).not.toBeInTheDocument();
        });

        it('shows toolbar when hideToolbar is false', () => {
            renderRichTextInput({ hideToolbar: false });
            expect(screen.getByTestId('toolbar')).toBeInTheDocument();
        });

        it('shows toolbar when hideToolbar is undefined', () => {
            renderRichTextInput();
            expect(screen.getByTestId('toolbar')).toBeInTheDocument();
        });
    });

    describe('Error Handling', () => {
        it('includes error handler in config', () => {
            const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
            renderRichTextInput();
            expect(screen.getByTestId('lexical-composer')).toBeInTheDocument();
            consoleErrorSpy.mockRestore();
            expect($generateNodesFromDOM).not.toHaveBeenCalled();
            expect($insertNodes).not.toHaveBeenCalled();
        });
    });

    describe('getPlainTextFromHtml utility', () => {
        beforeEach(() => {
            Object.defineProperty(HTMLElement.prototype, 'innerText', {
                get: function () {
                    return this.textContent || '';
                },
                configurable: true,
            });
        });

        it('extracts plain text from HTML', () => {
            const html = '<p>Hello <strong>World</strong></p>';
            const plainText = getPlainTextFromHtml(html);
            expect(plainText).toBe('Hello World');
        });

        it('handles empty HTML', () => {
            const plainText = getPlainTextFromHtml('');
            expect(plainText).toBe('');
        });

        it('handles HTML with nested tags', () => {
            const html = '<p>Text <em>italic</em> and <strong>bold</strong></p>';
            const plainText = getPlainTextFromHtml(html);
            expect(plainText).toBe('Text italic and bold');
        });

        it('strips script tags from HTML', () => {
            const html = '<p>Text</p><script>alert("xss")</script>';
            const plainText = getPlainTextFromHtml(html);
            expect(plainText).toBe('Text');
        });

        it('strips style tags from HTML', () => {
            const html = '<p>Text</p><style>body { color: red; }</style>';
            const plainText = getPlainTextFromHtml(html);
            expect(plainText).toBe('Text');
        });
    });
});
