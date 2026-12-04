import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { ToolbarPlugin } from './ToolbarPlugin';

const TEXT = COMMON_TEXT_ADMIN.RICH_TEXT;
const mockGetSelectedLinkNode = jest.fn();

const mockRegisterCommand = jest.fn();
const mockRegisterUpdateListener = jest.fn();
const mockDispatchCommand = jest.fn();
const mockUpdate = jest.fn();

const mockEditor = {
    registerCommand: mockRegisterCommand,
    registerUpdateListener: mockRegisterUpdateListener,
    dispatchCommand: mockDispatchCommand,
    update: mockUpdate,
};

jest.mock('@lexical/react/LexicalComposerContext', () => ({
    useLexicalComposerContext: () => [mockEditor],
}));

jest.mock('lexical', () => ({
    $getSelection: jest.fn(),
    $isRangeSelection: jest.fn(() => false),
    $createLineBreakNode: jest.fn(() => ({ type: 'linebreak' })),
    FORMAT_TEXT_COMMAND: 'FORMAT_TEXT_COMMAND',
    SELECTION_CHANGE_COMMAND: 'SELECTION_CHANGE_COMMAND',
    COMMAND_PRIORITY_CRITICAL: 1,
}));

jest.mock('./LexicalEditPlugin/LinkEditorPlugin', () => ({
    TOGGLE_LINK_EDITOR_COMMAND: 'TOGGLE_LINK_EDITOR_COMMAND',
}));

jest.mock('./LexicalEditPlugin/link-commands', () => ({
    $getSelectedLinkNode: (selection: unknown) => mockGetSelectedLinkNode(selection),
}));

jest.mock('../RichTextInput.module.scss', () => ({
    toolbar: 'toolbar',
    'toolbar-btn': 'toolbar-btn',
    'toolbar-btn-active': 'toolbar-btn-active',
}));

describe('ToolbarPlugin', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockRegisterCommand.mockReturnValue(jest.fn());
        mockRegisterUpdateListener.mockReturnValue(jest.fn());
        mockGetSelectedLinkNode.mockReturnValue(null);
    });

    const triggerSelectionChange = () => {
        const calls = mockRegisterCommand.mock.calls;
        const selectionCall = calls.find((call) => call[0] === 'SELECTION_CHANGE_COMMAND');
        const selectionHandler = selectionCall[1];

        act(() => {
            selectionHandler();
        });
    };

    it('renders toolbar with formatting buttons', () => {
        render(<ToolbarPlugin />);

        expect(screen.getByLabelText(TEXT.BOLD)).toBeInTheDocument();
        expect(screen.getByLabelText(TEXT.ITALIC)).toBeInTheDocument();
        expect(screen.getByLabelText(TEXT.LINE_BREAK)).toBeInTheDocument();
    });

    it('returns null and does not render when hidden prop is true', () => {
        const { container } = render(<ToolbarPlugin hidden={true} />);

        expect(container).toBeEmptyDOMElement();
        expect(screen.queryByLabelText(TEXT.BOLD)).not.toBeInTheDocument();
    });

    it('Bold button is disabled when disabled prop is true', () => {
        render(<ToolbarPlugin disabled={true} />);
        expect(screen.getByLabelText(TEXT.BOLD)).toBeDisabled();
    });

    it('Italic button is disabled when disabled prop is true', () => {
        render(<ToolbarPlugin disabled={true} />);
        expect(screen.getByLabelText(TEXT.ITALIC)).toBeDisabled();
    });

    it('Line break button is disabled when disabled prop is true', () => {
        render(<ToolbarPlugin disabled={true} />);
        expect(screen.getByLabelText(TEXT.LINE_BREAK)).toBeDisabled();
    });

    it('buttons are enabled when disabled prop is false', () => {
        render(<ToolbarPlugin disabled={false} />);

        expect(screen.getByLabelText(TEXT.BOLD)).not.toBeDisabled();
        expect(screen.getByLabelText(TEXT.ITALIC)).not.toBeDisabled();
        expect(screen.getByLabelText(TEXT.LINE_BREAK)).not.toBeDisabled();
    });

    it('registers SELECTION_CHANGE_COMMAND listener', () => {
        render(<ToolbarPlugin />);

        const calls = mockRegisterCommand.mock.calls;
        const selectionCall = calls.find((call) => call[0] === 'SELECTION_CHANGE_COMMAND');

        expect(selectionCall).toBeDefined();
        expect(selectionCall[1]).toEqual(expect.any(Function));
        expect(selectionCall[2]).toBe(1);
    });

    it('registers update listener', () => {
        render(<ToolbarPlugin />);

        expect(mockRegisterUpdateListener).toHaveBeenCalledWith(expect.any(Function));
    });

    it('updates isBold state when selection has bold format', () => {
        const { $getSelection, $isRangeSelection } = require('lexical');

        const mockSelection = {
            hasFormat: jest.fn((format) => format === 'bold'),
        };
        $getSelection.mockReturnValue(mockSelection);
        $isRangeSelection.mockReturnValue(true);

        render(<ToolbarPlugin />);

        triggerSelectionChange();

        const boldButton = screen.getByLabelText(TEXT.BOLD);
        expect(boldButton).toHaveClass('toolbar-btn-active');
    });

    it('updates isItalic state when selection has italic format', () => {
        const { $getSelection, $isRangeSelection } = require('lexical');

        const mockSelection = {
            hasFormat: jest.fn((format) => format === 'italic'),
        };
        $getSelection.mockReturnValue(mockSelection);
        $isRangeSelection.mockReturnValue(true);

        render(<ToolbarPlugin />);

        triggerSelectionChange();

        const italicButton = screen.getByLabelText(TEXT.ITALIC);
        expect(italicButton).toHaveClass('toolbar-btn-active');
    });

    it('does not apply active class when text is not bold', () => {
        const { $getSelection, $isRangeSelection } = require('lexical');

        const mockSelection = {
            hasFormat: jest.fn(() => false),
        };
        $getSelection.mockReturnValue(mockSelection);
        $isRangeSelection.mockReturnValue(true);

        render(<ToolbarPlugin />);

        triggerSelectionChange();

        const boldButton = screen.getByLabelText(TEXT.BOLD);
        expect(boldButton).not.toHaveClass('toolbar-btn-active');
    });

    it('clicking Bold button dispatches FORMAT_TEXT_COMMAND with bold', () => {
        render(<ToolbarPlugin />);

        const boldButton = screen.getByLabelText(TEXT.BOLD);
        fireEvent.click(boldButton);

        expect(mockDispatchCommand).toHaveBeenCalledWith('FORMAT_TEXT_COMMAND', 'bold');
    });

    it('clicking Italic button dispatches FORMAT_TEXT_COMMAND with italic', () => {
        render(<ToolbarPlugin />);

        const italicButton = screen.getByLabelText(TEXT.ITALIC);
        fireEvent.click(italicButton);

        expect(mockDispatchCommand).toHaveBeenCalledWith('FORMAT_TEXT_COMMAND', 'italic');
    });

    it('clicking Line break button inserts line break node', () => {
        const { $getSelection, $isRangeSelection, $createLineBreakNode } = require('lexical');

        const mockLineBreakNode = { type: 'linebreak' };
        $createLineBreakNode.mockReturnValue(mockLineBreakNode);

        const mockSelection = {
            insertNodes: jest.fn(),
        };
        $getSelection.mockReturnValue(mockSelection);
        $isRangeSelection.mockReturnValue(true);

        render(<ToolbarPlugin />);

        const lineBreakButton = screen.getByLabelText(TEXT.LINE_BREAK);
        fireEvent.click(lineBreakButton);

        expect(mockUpdate).toHaveBeenCalled();

        const updateCallback = mockUpdate.mock.calls[0][0];

        updateCallback();

        expect($createLineBreakNode).toHaveBeenCalled();
        expect(mockSelection.insertNodes).toHaveBeenCalledWith([mockLineBreakNode]);
    });

    it('line break button does nothing when selection is not range', () => {
        const { $getSelection, $isRangeSelection } = require('lexical');

        $getSelection.mockReturnValue({});
        $isRangeSelection.mockReturnValue(false);

        render(<ToolbarPlugin />);

        const lineBreakButton = screen.getByLabelText(TEXT.LINE_BREAK);
        fireEvent.click(lineBreakButton);

        expect(mockUpdate).toHaveBeenCalled();

        const updateCallback = mockUpdate.mock.calls[0][0];
        updateCallback();

        expect($getSelection).toHaveBeenCalled();
    });

    it('unregisters listeners on unmount', () => {
        const unregisterCommand = jest.fn();
        const unregisterUpdate = jest.fn();

        mockRegisterCommand.mockReturnValue(unregisterCommand);
        mockRegisterUpdateListener.mockReturnValue(unregisterUpdate);

        const { unmount } = render(<ToolbarPlugin />);

        expect(unregisterCommand).not.toHaveBeenCalled();
        expect(unregisterUpdate).not.toHaveBeenCalled();

        unmount();

        expect(unregisterCommand).toHaveBeenCalled();
        expect(unregisterUpdate).toHaveBeenCalled();
    });

    it('has correct button titles and aria-labels', () => {
        render(<ToolbarPlugin />);

        const boldButton = screen.getByLabelText(TEXT.BOLD);
        const italicButton = screen.getByLabelText(TEXT.ITALIC);
        const lineBreakButton = screen.getByLabelText(TEXT.LINE_BREAK);

        const linkButton = screen.getByLabelText(TEXT.LINK.BUTTON);

        expect(boldButton).toHaveAttribute('title', TEXT.BOLD_HINT);
        expect(italicButton).toHaveAttribute('title', TEXT.ITALIC_HINT);
        expect(lineBreakButton).toHaveAttribute('title', TEXT.LINE_BREAK);
        expect(linkButton).toHaveAttribute('title', TEXT.LINK.BUTTON_HINT);
    });

    it('buttons have type="button" to prevent form submission', () => {
        render(<ToolbarPlugin />);

        const boldButton = screen.getByLabelText(TEXT.BOLD);
        const italicButton = screen.getByLabelText(TEXT.ITALIC);
        const lineBreakButton = screen.getByLabelText(TEXT.LINE_BREAK);

        expect(boldButton).toHaveAttribute('type', 'button');
        expect(italicButton).toHaveAttribute('type', 'button');
        expect(lineBreakButton).toHaveAttribute('type', 'button');
        expect(screen.getByLabelText(TEXT.LINK.BUTTON)).toHaveAttribute('type', 'button');
    });

    it.each([TEXT.BOLD, TEXT.ITALIC, TEXT.LINE_BREAK, TEXT.LINK.BUTTON])(
        'prevents the mousedown default of the %s button so the editor keeps the focus',
        (label) => {
            render(<ToolbarPlugin />);

            const notPrevented = fireEvent.mouseDown(screen.getByLabelText(label));

            expect(notPrevented).toBe(false);
        },
    );

    describe('Link button', () => {
        it('renders the link button with the Ukrainian Ctrl+K hint', () => {
            render(<ToolbarPlugin />);

            const linkButton = screen.getByRole('button', { name: TEXT.LINK.BUTTON });
            expect(linkButton).toHaveAttribute('title', TEXT.LINK.BUTTON_HINT);
            expect(linkButton).toHaveAttribute('aria-pressed', 'false');
            expect(linkButton).not.toHaveClass('toolbar-btn-active');
        });

        it('dispatches TOGGLE_LINK_EDITOR_COMMAND on click', () => {
            render(<ToolbarPlugin />);

            fireEvent.click(screen.getByLabelText(TEXT.LINK.BUTTON));

            expect(mockDispatchCommand).toHaveBeenCalledWith('TOGGLE_LINK_EDITOR_COMMAND', undefined);
        });

        it('is marked as the link panel toggle', () => {
            render(<ToolbarPlugin />);

            expect(screen.getByLabelText(TEXT.LINK.BUTTON)).toHaveAttribute('data-link-editor-toggle');
        });

        it('is disabled when the toolbar is disabled', () => {
            render(<ToolbarPlugin disabled={true} />);

            expect(screen.getByLabelText(TEXT.LINK.BUTTON)).toBeDisabled();
        });

        it('is hidden together with the toolbar', () => {
            render(<ToolbarPlugin hidden={true} />);

            expect(screen.queryByLabelText(TEXT.LINK.BUTTON)).not.toBeInTheDocument();
        });

        it('shows the active state when the selection is inside a link', () => {
            const { $getSelection, $isRangeSelection } = require('lexical');
            const mockSelection = { hasFormat: jest.fn(() => false) };
            $getSelection.mockReturnValue(mockSelection);
            $isRangeSelection.mockReturnValue(true);
            mockGetSelectedLinkNode.mockReturnValue({ type: 'link' });

            render(<ToolbarPlugin />);
            triggerSelectionChange();

            const linkButton = screen.getByLabelText(TEXT.LINK.BUTTON);
            expect(mockGetSelectedLinkNode).toHaveBeenCalledWith(mockSelection);
            expect(linkButton).toHaveClass('toolbar-btn-active');
            expect(linkButton).toHaveAttribute('aria-pressed', 'true');
        });

        it('updates the active state from the update listener', () => {
            const { $getSelection, $isRangeSelection } = require('lexical');
            $getSelection.mockReturnValue(null);
            $isRangeSelection.mockReturnValue(false);
            mockGetSelectedLinkNode.mockReturnValue({ type: 'link' });

            render(<ToolbarPlugin />);

            const listener = mockRegisterUpdateListener.mock.calls[0][0];
            act(() => {
                listener({ editorState: { read: (fn: () => void) => fn() } });
            });

            expect(screen.getByLabelText(TEXT.LINK.BUTTON)).toHaveAttribute('aria-pressed', 'true');

            mockGetSelectedLinkNode.mockReturnValue(null);
            act(() => {
                listener({ editorState: { read: (fn: () => void) => fn() } });
            });

            expect(screen.getByLabelText(TEXT.LINK.BUTTON)).toHaveAttribute('aria-pressed', 'false');
        });
    });
});
