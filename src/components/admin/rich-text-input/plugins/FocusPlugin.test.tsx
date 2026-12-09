import { fireEvent, render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { FocusPlugin, getRichTextField, IS_FIELD_FOCUS_HELD_COMMAND } from './FocusPlugin';

const mockRegisterCommand = jest.fn();
const mockDispatchCommand = jest.fn();
const mockGetRootElement = jest.fn();
const mockGetAllTextNodes = jest.fn();
const mockEditor = {
    registerCommand: mockRegisterCommand,
    dispatchCommand: mockDispatchCommand,
    getRootElement: mockGetRootElement,
    update: jest.fn((cb: () => void) => cb()),
};

jest.mock('@lexical/react/LexicalComposerContext', () => ({
    useLexicalComposerContext: () => [mockEditor],
}));

jest.mock('lexical', () => ({
    BLUR_COMMAND: 'BLUR_COMMAND',
    FOCUS_COMMAND: 'FOCUS_COMMAND',
    COMMAND_PRIORITY_LOW: 0,
    createCommand: (type: string) => type,
    $getRoot: () => ({ getAllTextNodes: mockGetAllTextNodes }),
}));

describe('FocusPlugin', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockRegisterCommand.mockReturnValue(jest.fn());
        mockDispatchCommand.mockReturnValue(false);
        mockGetRootElement.mockReturnValue(null);
        mockGetAllTextNodes.mockReturnValue([]);
    });

    it('renders without crashing', () => {
        const { container } = render(<FocusPlugin />);
        expect(container).toBeEmptyDOMElement();
    });

    it('registers FOCUS_COMMAND listener on mount', () => {
        render(<FocusPlugin />);

        const calls = mockRegisterCommand.mock.calls;
        const focusCall = calls.find((call) => call[0] === 'FOCUS_COMMAND');

        expect(focusCall).toBeDefined();
        expect(focusCall[1]).toEqual(expect.any(Function));
        expect(focusCall[2]).toBe(0);
    });

    it('registers BLUR_COMMAND listener on mount', () => {
        render(<FocusPlugin />);

        const calls = mockRegisterCommand.mock.calls;
        const blurCall = calls.find((call) => call[0] === 'BLUR_COMMAND');

        expect(blurCall).toBeDefined();
        expect(blurCall[1]).toEqual(expect.any(Function));
        expect(blurCall[2]).toBe(0);
    });

    it('calls onFocus when FOCUS_COMMAND is dispatched', () => {
        const onFocus = jest.fn();
        render(<FocusPlugin onFocus={onFocus} />);

        const calls = mockRegisterCommand.mock.calls;
        const focusCall = calls.find((call) => call[0] === 'FOCUS_COMMAND');
        const focusHandler = focusCall[1];

        const result = focusHandler();

        expect(onFocus).toHaveBeenCalled();
        expect(result).toBe(false);
    });

    it('calls onBlur when BLUR_COMMAND is dispatched', () => {
        const onBlur = jest.fn();
        render(<FocusPlugin onBlur={onBlur} />);

        const calls = mockRegisterCommand.mock.calls;
        const blurCall = calls.find((call) => call[0] === 'BLUR_COMMAND');
        const blurHandler = blurCall[1];

        const result = blurHandler();

        expect(onBlur).toHaveBeenCalled();
        expect(result).toBe(false);
    });

    it('calls onFocusChange(true) on focus', () => {
        const onFocusChange = jest.fn();
        render(<FocusPlugin onFocusChange={onFocusChange} />);

        const calls = mockRegisterCommand.mock.calls;
        const focusCall = calls.find((call) => call[0] === 'FOCUS_COMMAND');
        const focusHandler = focusCall[1];

        focusHandler();

        expect(onFocusChange).toHaveBeenCalledWith(true);
    });

    it('calls onFocusChange(false) on blur', () => {
        const onFocusChange = jest.fn();
        render(<FocusPlugin onFocusChange={onFocusChange} />);

        const calls = mockRegisterCommand.mock.calls;
        const blurCall = calls.find((call) => call[0] === 'BLUR_COMMAND');
        const blurHandler = blurCall[1];

        blurHandler();

        expect(onFocusChange).toHaveBeenCalledWith(false);
    });

    it('calls both onFocus and onFocusChange on focus', () => {
        const onFocus = jest.fn();
        const onFocusChange = jest.fn();
        render(<FocusPlugin onFocus={onFocus} onFocusChange={onFocusChange} />);

        const calls = mockRegisterCommand.mock.calls;
        const focusCall = calls.find((call) => call[0] === 'FOCUS_COMMAND');
        const focusHandler = focusCall[1];

        focusHandler();

        expect(onFocus).toHaveBeenCalled();
        expect(onFocusChange).toHaveBeenCalledWith(true);
    });

    it('calls both onBlur and onFocusChange on blur', () => {
        const onBlur = jest.fn();
        const onFocusChange = jest.fn();
        render(<FocusPlugin onBlur={onBlur} onFocusChange={onFocusChange} />);

        const calls = mockRegisterCommand.mock.calls;
        const blurCall = calls.find((call) => call[0] === 'BLUR_COMMAND');
        const blurHandler = blurCall[1];

        blurHandler();

        expect(onBlur).toHaveBeenCalled();
        expect(onFocusChange).toHaveBeenCalledWith(false);
    });

    it('handles missing optional callbacks gracefully', () => {
        render(<FocusPlugin />);

        const calls = mockRegisterCommand.mock.calls;
        const focusCall = calls.find((call) => call[0] === 'FOCUS_COMMAND');
        const blurCall = calls.find((call) => call[0] === 'BLUR_COMMAND');

        expect(() => focusCall[1]()).not.toThrow();
        expect(() => blurCall[1]()).not.toThrow();
    });

    it('unregisters commands on unmount', () => {
        const unregisterFocus = jest.fn();
        const unregisterBlur = jest.fn();

        mockRegisterCommand.mockReturnValueOnce(unregisterFocus).mockReturnValueOnce(unregisterBlur);

        const { unmount } = render(<FocusPlugin />);

        expect(unregisterFocus).not.toHaveBeenCalled();
        expect(unregisterBlur).not.toHaveBeenCalled();

        unmount();

        expect(unregisterFocus).toHaveBeenCalled();
        expect(unregisterBlur).toHaveBeenCalled();
    });
});

describe('FocusPlugin inside a rich text field', () => {
    let field: HTMLElement;
    let editorRoot: HTMLElement;
    let toolbarButton: HTMLButtonElement;
    let outside: HTMLInputElement;

    const getHandler = (command: string) => mockRegisterCommand.mock.calls.find((call) => call[0] === command)[1];
    const blurTo = (relatedTarget: EventTarget | null) => getHandler('BLUR_COMMAND')({ relatedTarget });
    const focusEditor = () => getHandler('FOCUS_COMMAND')();

    const createTextNode = (initialText: string) => {
        let text = initialText;
        return {
            getTextContent: () => text,
            setTextContent: (value: string) => {
                text = value;
            },
        };
    };

    beforeEach(() => {
        jest.clearAllMocks();
        mockRegisterCommand.mockReturnValue(jest.fn());
        mockDispatchCommand.mockReturnValue(false);
        mockGetAllTextNodes.mockReturnValue([]);
        mockEditor.update.mockImplementation((cb: () => void) => cb());

        field = document.createElement('div');
        field.setAttribute('data-rich-text-root', 'true');
        toolbarButton = document.createElement('button');
        editorRoot = document.createElement('div');
        field.append(toolbarButton, editorRoot);
        outside = document.createElement('input');
        document.body.append(field, outside);
        mockGetRootElement.mockReturnValue(editorRoot);
    });

    afterEach(() => {
        field.remove();
        outside.remove();
    });

    it('finds the field that wraps the editor', () => {
        expect(getRichTextField(mockEditor as never)).toBe(field);
    });

    it('falls back to the editor root without a field', () => {
        const standalone = document.createElement('div');
        mockGetRootElement.mockReturnValue(standalone);

        expect(getRichTextField(mockEditor as never)).toBe(standalone);
    });

    it('defers the blur while the focus moves to the toolbar of the field', () => {
        const onBlur = jest.fn();
        const onFocusChange = jest.fn();
        render(<FocusPlugin onBlur={onBlur} onFocusChange={onFocusChange} trimOnBlur />);

        expect(blurTo(toolbarButton)).toBe(false);

        expect(onBlur).not.toHaveBeenCalled();
        expect(onFocusChange).not.toHaveBeenCalled();
        expect(mockEditor.update).not.toHaveBeenCalled();
        expect(mockDispatchCommand).not.toHaveBeenCalled();
    });

    it('trims and blurs once when the focus finally moves outside the field', () => {
        const onBlur = jest.fn();
        const onFocusChange = jest.fn();
        const textNode = createTextNode('Visit ');
        mockGetAllTextNodes.mockReturnValue([textNode]);
        render(<FocusPlugin onBlur={onBlur} onFocusChange={onFocusChange} trimOnBlur />);
        blurTo(toolbarButton);

        fireEvent.focusIn(toolbarButton);
        expect(onBlur).not.toHaveBeenCalled();
        expect(textNode.getTextContent()).toBe('Visit ');

        fireEvent.focusIn(outside);
        fireEvent.focusIn(outside);
        fireEvent.mouseDown(outside);

        expect(onBlur).toHaveBeenCalledTimes(1);
        expect(onFocusChange).toHaveBeenCalledTimes(1);
        expect(onFocusChange).toHaveBeenCalledWith(false);
        expect(textNode.getTextContent()).toBe('Visit');
    });

    it('runs the deferred blur on a mousedown outside the field, but not inside it', () => {
        const onBlur = jest.fn();
        render(<FocusPlugin onBlur={onBlur} />);
        blurTo(toolbarButton);

        fireEvent.mouseDown(editorRoot);
        expect(onBlur).not.toHaveBeenCalled();

        fireEvent.mouseDown(document.body);
        expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it('defers the blur without a related target while a plugin holds the focus in the field', () => {
        const onBlur = jest.fn();
        mockDispatchCommand.mockReturnValue(true);
        render(<FocusPlugin onBlur={onBlur} />);

        blurTo(null);

        expect(mockDispatchCommand).toHaveBeenCalledWith(IS_FIELD_FOCUS_HELD_COMMAND, undefined);
        expect(onBlur).not.toHaveBeenCalled();

        fireEvent.mouseDown(outside);
        expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it('blurs at once when the focus leaves the field and no plugin holds it', () => {
        const onBlur = jest.fn();
        render(<FocusPlugin onBlur={onBlur} />);

        blurTo(outside);

        expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it('treats the focus coming back to the editor as never having left', () => {
        const onFocus = jest.fn();
        const onBlur = jest.fn();
        const onFocusChange = jest.fn();
        render(<FocusPlugin onFocus={onFocus} onBlur={onBlur} onFocusChange={onFocusChange} />);
        blurTo(toolbarButton);

        focusEditor();
        fireEvent.mouseDown(outside);

        expect(onFocus).not.toHaveBeenCalled();
        expect(onBlur).not.toHaveBeenCalled();
        expect(onFocusChange).not.toHaveBeenCalled();

        focusEditor();
        expect(onFocus).toHaveBeenCalledTimes(1);
    });

    it('defers a second blur only once', () => {
        const onBlur = jest.fn();
        render(<FocusPlugin onBlur={onBlur} />);
        blurTo(toolbarButton);
        blurTo(toolbarButton);

        fireEvent.mouseDown(outside);

        expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it('uses the latest callbacks for a deferred blur', () => {
        const firstOnBlur = jest.fn();
        const secondOnBlur = jest.fn();
        const { rerender } = render(<FocusPlugin onBlur={firstOnBlur} />);
        blurTo(toolbarButton);

        rerender(<FocusPlugin onBlur={secondOnBlur} />);
        fireEvent.focusIn(outside);

        expect(firstOnBlur).not.toHaveBeenCalled();
        expect(secondOnBlur).toHaveBeenCalledTimes(1);
    });

    it('removes the document listeners of a pending blur on unmount', () => {
        const onBlur = jest.fn();
        const { unmount } = render(<FocusPlugin onBlur={onBlur} />);
        blurTo(toolbarButton);

        unmount();
        fireEvent.focusIn(outside);

        expect(onBlur).not.toHaveBeenCalled();
    });
});
