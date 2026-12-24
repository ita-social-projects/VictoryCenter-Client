import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { HIPPOTHERAPY_PAGE_CHAR_LIMITS as LIMITS, HIPPOTHERAPY_PAGE_TEXT } from '@/const/admin/hippotherapy-page';
import { HippotherapyPageLocalizationBlock as Block } from '@/types/admin/hippotherapy-page';
import {
    TranslateHippotherapySectionModal,
    TranslateHippotherapySectionModalProps,
} from './TranslateHippotherapySectionModal';
import { useTranslateHippotherapySection } from '@/hooks/admin/use-translate-hippotherapy-section/useTranslateHippotherapySection';

jest.mock('@/components/admin/input-groups/rich-text-input-group/RichTextInputGroup');

jest.mock('@/components/admin/confirmation-modal/ConfirmationModal', () => ({
    ConfirmationModal: ({ isOpen, title, onConfirm, onCancel }: any) =>
        isOpen ? (
            <div data-testid="confirmation-modal">
                <span data-testid="confirmation-title">{title}</span>
                <button onClick={onConfirm}>Так</button>
                <button onClick={onCancel}>Ні</button>
            </div>
        ) : null,
}));

jest.mock('@/hooks/admin/use-translate-hippotherapy-section/useTranslateHippotherapySection');
const mockedUseTranslateHippotherapySection = useTranslateHippotherapySection as jest.Mock;
const mockTranslateHippotherapySection = jest.fn();

const ENGLISH = { id: 2, code: 'en', name: 'Англійська' };
const FRENCH = { id: 3, code: 'fr', name: 'Французька' };
const VALID_TEXT = 'Valid translated quote';
const TICKET_TITLE = 'Small steps every day lead to big changes in life.';

const buildImages = (prefix: string) => [1, 2, 3, 4].map((index) => `${prefix}-${index}.webp`);
const buildCards = () => [1, 2, 3, 4].map((id) => ({ id, description: '', image: null, imageId: null }));

const PAGE_CONTENT = {
    advantagesSection: { cards: buildCards() },
    participantsSection: { cards: buildCards() },
    ethicsSection: { principles: [{ id: 1, text: '' }] },
    scientificReferencesSection: {
        scientificReferences: [{ localId: 'ref-1', id: 1, name: 'Ref 1', url: 'https://example.com' }],
    },
} as any;

const richInput = (sectionKey: string, field: string) =>
    screen.getByTestId(`mock-rich-input-hippotherapy-translation-${sectionKey}-${field}`);
const quoteInput = () => richInput('quoteSection', 'quoteText');
const authorInput = () => richInput('quoteSection', 'authorName');
const titleByLabel = () => screen.getByLabelText(COMMON_TEXT_ADMIN.TYPE.TITLE, { exact: false });
const descriptionByLabel = () => screen.getByLabelText(COMMON_TEXT_ADMIN.TYPE.DESCRIPTION);
const saveButton = () => screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.SAVE_TRANSLATION });
const closeButton = () => screen.getByLabelText('Close modal');

const type = (element: HTMLElement, value: string) => fireEvent.change(element, { target: { value } });
const expectMaxLength = (element: HTMLElement, limit: number) =>
    expect(element).toHaveAttribute('maxLength', String(limit));
const expectEmptyWithLimit = (element: HTMLElement, limit: number) => {
    expect(element).toHaveValue('');
    expectMaxLength(element, limit);
};
const expectAddTitle = () =>
    expect(screen.getByText(COMMON_TEXT_ADMIN.LOCALIZATION.FORM.TITLE.ADD_TRANSLATION)).toBeInTheDocument();

const mockHookState = (overrides: { isSubmitting?: boolean; error?: string } = {}) =>
    mockedUseTranslateHippotherapySection.mockReturnValue({
        translateHippotherapySection: mockTranslateHippotherapySection,
        isSubmitting: false,
        error: '',
        clearError: jest.fn(),
        ...overrides,
    });

const renderModal = (overrides: Partial<TranslateHippotherapySectionModalProps> = {}) => {
    let props: TranslateHippotherapySectionModalProps = {
        isOpen: true,
        onClose: jest.fn(),
        block: Block.Quote,
        pageContent: PAGE_CONTENT,
        translatedLanguages: [ENGLISH],
        onTranslate: jest.fn(),
        ...overrides,
    };
    const view = render(<TranslateHippotherapySectionModal {...props} />);
    const rerenderModal = (changes: Partial<TranslateHippotherapySectionModalProps>) => {
        props = { ...props, ...changes };
        view.rerender(<TranslateHippotherapySectionModal {...props} />);
    };

    return { onClose: props.onClose, rerenderModal };
};

describe('TranslateHippotherapySectionModal', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockHookState();
    });

    it('renders nothing when closed', () => {
        renderModal({ isOpen: false });

        expect(screen.queryByText(COMMON_TEXT_ADMIN.LOCALIZATION.FORM.TITLE.ADD_TRANSLATION)).not.toBeInTheDocument();
    });

    it.each([
        ['Quote', Block.Quote, 'quoteSection'],
        ['AnotherQuote', Block.AnotherQuote, 'anotherQuoteSection'],
    ])('opens "Додати переклад" with empty review fields for the %s section', (_name, block, sectionKey) => {
        renderModal({ block });

        expectAddTitle();
        expect(descriptionByLabel()).toBe(richInput(sectionKey, 'quoteText'));
        expect(screen.getByLabelText(HIPPOTHERAPY_PAGE_TEXT.LABEL.ADDITIONAL_DESCRIPTION)).toBe(
            richInput(sectionKey, 'authorName'),
        );
        expectEmptyWithLimit(richInput(sectionKey, 'quoteText'), LIMITS.QUOTE_TEXT);
        expectEmptyWithLimit(richInput(sectionKey, 'authorName'), LIMITS.QUOTE_AUTHOR);
    });

    it.each([
        ['Intro', Block.Intro, 'introSection', LIMITS.INTRO_TITLE, LIMITS.INTRO_DESCRIPTION],
        ['Description', Block.Description, 'descriptionSection', LIMITS.TEXT_CARD_TITLE, LIMITS.TEXT_CARD_DESCRIPTION],
        [
            'Hippovention',
            Block.Hippovention,
            'hippoventionSection',
            LIMITS.TEXT_CARD_TITLE,
            LIMITS.TEXT_CARD_DESCRIPTION,
        ],
        ['Analysis', Block.Analysis, 'analysisSection', LIMITS.TEXT_CARD_TITLE, LIMITS.TEXT_CARD_DESCRIPTION],
    ])(
        'opens "Додати переклад" with empty fields and correct limits for %s section (Set #1)',
        (_name, block, sectionKey, titleLimit, descriptionLimit) => {
            renderModal({ block });

            expectAddTitle();
            expect(screen.getByLabelText(COMMON_TEXT_ADMIN.TYPE.TITLE)).toBe(richInput(sectionKey, 'title'));
            expect(descriptionByLabel()).toBe(richInput(sectionKey, 'description'));
            expectEmptyWithLimit(richInput(sectionKey, 'title'), titleLimit);
            expectEmptyWithLimit(richInput(sectionKey, 'description'), descriptionLimit);
            expect(saveButton()).toBeDisabled();
            expect(closeButton()).toBeEnabled();
        },
    );

    it('enables the save button for Set #1 section when both title and description are valid', () => {
        renderModal({ block: Block.Intro });

        type(richInput('introSection', 'title'), 'Valid Title');
        expect(saveButton()).toBeDisabled();

        type(richInput('introSection', 'description'), 'Valid translation description');
        expect(saveButton()).toBeEnabled();
    });

    describe.each([
        ['Advantages', Block.Advantages, buildImages('advantage')],
        ['Participants', Block.Participants, buildImages('participant')],
    ])('%s section', (_name, block, descriptionImages) => {
        it('opens with one title and four empty, required image-backed descriptions', () => {
            renderModal({ block, descriptionImages });

            const descriptions = screen.getAllByLabelText(COMMON_TEXT_ADMIN.TYPE.DESCRIPTION);

            expect(titleByLabel()).toHaveValue('');
            expect(screen.getByText(`0/${LIMITS.GALLERY_TITLE}`)).toBeInTheDocument();
            expect(descriptions).toHaveLength(4);
            descriptions.forEach((input) => expectEmptyWithLimit(input, LIMITS.GALLERY_CARD_DESCRIPTION));
            expect(screen.getAllByRole('img').map((image) => image.getAttribute('src'))).toEqual(descriptionImages);
            expect(saveButton()).toBeDisabled();
        });

        it('does not count edge spaces toward the title limit', () => {
            renderModal({ block, descriptionImages });

            type(titleByLabel(), `  ${TICKET_TITLE}  `);

            expect(titleByLabel()).toHaveValue(TICKET_TITLE);
            expect(screen.getByText(`${LIMITS.GALLERY_TITLE}/${LIMITS.GALLERY_TITLE}`)).toBeInTheDocument();
        });

        it('cuts a title that is longer than the limit', () => {
            renderModal({ block, descriptionImages });

            type(titleByLabel(), 'a'.repeat(LIMITS.GALLERY_TITLE + 1));

            expect(titleByLabel()).toHaveValue('a'.repeat(LIMITS.GALLERY_TITLE));
        });
    });

    it('selects English by default and keeps the save button disabled on open', () => {
        renderModal();

        expect(screen.getByText(ENGLISH.name)).toBeInTheDocument();
        expect(saveButton()).toBeDisabled();
        expect(closeButton()).toBeEnabled();
    });

    it('enables the save button once the required field is valid', () => {
        renderModal();

        type(quoteInput(), VALID_TEXT);

        expect(saveButton()).toBeEnabled();
        expect(quoteInput()).toHaveValue(VALID_TEXT);
    });

    it('closes immediately when X is clicked and all fields are empty', () => {
        const { onClose } = renderModal();

        fireEvent.click(closeButton());

        expect(onClose).toHaveBeenCalledTimes(1);
        expect(screen.queryByTestId('confirmation-modal')).not.toBeInTheDocument();
    });

    it('asks for confirmation and closes without saving when "Так" is clicked after input', () => {
        const { onClose } = renderModal();

        type(authorInput(), 'Some author');
        fireEvent.click(closeButton());

        expect(screen.getByTestId('confirmation-title').textContent).toBe(
            COMMON_TEXT_ADMIN.QUESTION.CHANGES_WILL_BE_LOST_WISH_TO_CONTINUE,
        );
        expect(onClose).not.toHaveBeenCalled();

        fireEvent.click(screen.getByText('Так'));

        expect(onClose).toHaveBeenCalledTimes(1);
        expect(mockTranslateHippotherapySection).not.toHaveBeenCalled();
    });

    it('keeps the modal open with the input preserved when "Ні" is clicked', () => {
        const { onClose } = renderModal();

        type(quoteInput(), VALID_TEXT);
        fireEvent.click(closeButton());
        fireEvent.click(screen.getByText('Ні'));

        expect(onClose).not.toHaveBeenCalled();
        expect(screen.queryByTestId('confirmation-modal')).not.toBeInTheDocument();
        expect(quoteInput()).toHaveValue(VALID_TEXT);
    });

    it('selects a language once the languages load while the modal is open', async () => {
        const { rerenderModal } = renderModal({ translatedLanguages: [] });
        expect(screen.queryByText(ENGLISH.name)).not.toBeInTheDocument();

        rerenderModal({ translatedLanguages: [ENGLISH] });

        expect(await screen.findByText(ENGLISH.name)).toBeInTheDocument();
    });

    it('restricts the language options to English only even when other languages are provided', () => {
        renderModal({ translatedLanguages: [ENGLISH, FRENCH] });

        expect(screen.getByText(ENGLISH.name)).toBeInTheDocument();
        expect(screen.queryByText(FRENCH.name)).not.toBeInTheDocument();
    });

    it('resets the language selection to English on reopen', () => {
        const { rerenderModal } = renderModal();

        rerenderModal({ isOpen: false });
        rerenderModal({ isOpen: true });

        expect(screen.getByText(ENGLISH.name)).toBeInTheDocument();
    });

    it('enables save for the ScientificReferences general subBlock when valid', () => {
        renderModal({ block: Block.ScientificReferences, subBlock: 'general' });
        const title = screen.getByLabelText(COMMON_TEXT_ADMIN.TYPE.TITLE);

        expectMaxLength(title, LIMITS.RESEARCH_TITLE);
        expectMaxLength(descriptionByLabel(), LIMITS.RESEARCH_DESCRIPTION);
        expect(saveButton()).toBeDisabled();

        type(title, 'Valid scientific title');
        expect(saveButton()).toBeDisabled();

        type(descriptionByLabel(), 'Valid scientific description');
        expect(saveButton()).toBeEnabled();
    });

    it('enables save for the ScientificReferences research subBlock when valid', () => {
        renderModal({
            block: Block.ScientificReferences,
            subBlock: 'research',
            targetResearchLocalId: 'ref-1',
        });
        const name = screen.getByLabelText(HIPPOTHERAPY_PAGE_TEXT.LABEL.CITATION_NAME, { exact: false });

        expect(name.tagName).toBe('TEXTAREA');
        expectMaxLength(name, LIMITS.RESEARCH_CITATION_NAME);
        expect(saveButton()).toBeDisabled();

        type(name, 'Valid research item citation name');
        expect(saveButton()).toBeEnabled();
    });

    it('submits form values to translateHippotherapySection when clicking save button', async () => {
        renderModal();

        type(quoteInput(), VALID_TEXT);
        fireEvent.click(saveButton());

        await waitFor(() => {
            expect(mockTranslateHippotherapySection).toHaveBeenCalledWith(
                expect.objectContaining({ quoteText: VALID_TEXT }),
            );
        });
    });

    it('displays error text returned from the translation hook', () => {
        mockHookState({ error: 'Save failed error message' });
        renderModal();

        expect(screen.getByText('Save failed error message')).toBeInTheDocument();
    });

    it('disables the save button and form inputs when isSubmitting is true', () => {
        mockHookState({ isSubmitting: true });
        renderModal();

        expect(saveButton()).toBeDisabled();
        expect(quoteInput()).toBeDisabled();
    });
});
