import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BlockTitleEditor } from './BlockTitleEditor';
import { BlockTitlesApi } from '@/services/api/admin/block-titles/block-titles-api';
import { BLOCK_TITLE_MAX_LENGTH, BLOCK_TITLE_TEXT } from '@/const/admin/block-titles';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { BLOCK_TITLE_KEYS } from '@/const/common/block-titles';
import successEn from '@/locales/en/success.json';
import successUk from '@/locales/uk/success.json';
import { BlockTitle } from '@/types/admin/block-titles';
import { ToastType } from '@/types/admin/toast';
import { LocalizationLanguage, TranslationStatus } from '@/types/common/language';

const mockClient = {};
jest.mock('@/hooks/admin/use-admin-client/useAdminClient', () => ({
    useAdminClient: () => mockClient,
}));

const mockAddToast = jest.fn();
jest.mock('@/contexts/admin/toast-context-provider/ToastContextProvider', () => ({
    useToast: () => ({ addToast: mockAddToast }),
}));

jest.mock('@/services/api/admin/block-titles/block-titles-api', () => ({
    BlockTitlesApi: { getAll: jest.fn(), update: jest.fn() },
}));

const mockApi = BlockTitlesApi as jest.Mocked<typeof BlockTitlesApi>;

const blockKey = BLOCK_TITLE_KEYS.PUBLICATIONS_REVIEWS;
const ukrainian = { id: 1, code: 'uk', name: 'Українська' };
const polish = { id: 5, code: 'pl', name: 'Польська' };
const english = { id: 7, code: 'en', name: 'Англійська' };
const translationLanguages = [polish, english];

const createBlockTitle = (title: string, translations: [LocalizationLanguage, string][] = []): BlockTitle => ({
    id: 1,
    key: blockKey,
    title,
    localizations: translations.map(([{ id, code }, translation]) => ({
        language: { id, code },
        title: translation,
        translationStatus: TranslationStatus.Relevant,
    })),
});

const getButton = (name: string) => screen.getByRole('button', { name });
const getInput = () => screen.getByRole('textbox');
const queryInput = () => screen.queryByRole('textbox');
const type = (value: string) => fireEvent.change(getInput(), { target: { value } });

const renderEditor = (selectedLanguage: LocalizationLanguage = ukrainian) =>
    render(
        <BlockTitleEditor
            blockKey={blockKey}
            selectedLanguage={selectedLanguage}
            translationLanguages={translationLanguages}
        />,
    );

const openModal = async (name: string) => {
    renderEditor();
    await waitFor(() => expect(getButton(name)).toBeEnabled());
    fireEvent.click(getButton(name));
};

const selectLanguage = (from: LocalizationLanguage, to: LocalizationLanguage) => {
    fireEvent.click(getButton(from.name));
    fireEvent.click(screen.getByText(to.name));
};

describe('BlockTitleEditor', () => {
    beforeEach(() => {
        jest.resetAllMocks();
        mockApi.getAll.mockResolvedValue([]);
    });

    it('shows the title in the selected language and a status for every translation language', async () => {
        mockApi.getAll.mockResolvedValue([createBlockTitle('Відгуки', [[english, 'Reviews']])]);

        renderEditor(english);

        expect(await screen.findByText('Reviews')).toBeInTheDocument();
        expect(screen.getByText('EN')).toHaveClass('relevant');
        expect(screen.getByText('PL')).not.toHaveClass('relevant');
    });

    it('does not allow translating until the languages are loaded', async () => {
        render(<BlockTitleEditor blockKey={blockKey} translationLanguages={[]} />);

        expect(await screen.findByText(successUk.REVIEWS.TITLE)).toBeInTheDocument();
        expect(getButton(BLOCK_TITLE_TEXT.TRANSLATE)).toBeDisabled();
        expect(getButton(BLOCK_TITLE_TEXT.EDIT)).toBeEnabled();
    });

    it('hides both actions when saved titles fail to load, and recovers after a retry', async () => {
        mockApi.getAll.mockRejectedValueOnce(new Error('network'));
        mockApi.getAll.mockResolvedValueOnce([createBlockTitle('Відгуки')]);

        renderEditor();

        expect(await screen.findByText(BLOCK_TITLE_TEXT.MESSAGE.FAIL_TO_FETCH)).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: BLOCK_TITLE_TEXT.EDIT })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: BLOCK_TITLE_TEXT.TRANSLATE })).not.toBeInTheDocument();

        fireEvent.click(getButton(COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN));

        expect(await screen.findByText('Відгуки')).toBeInTheDocument();
        expect(getButton(BLOCK_TITLE_TEXT.EDIT)).toBeEnabled();
    });

    describe('editing the Ukrainian title', () => {
        it('starts with the default and disables saving until it changes', async () => {
            await openModal(BLOCK_TITLE_TEXT.EDIT);

            expect(getInput()).toHaveValue(successUk.REVIEWS.TITLE);
            expect(getButton(COMMON_TEXT_ADMIN.BUTTON.SAVE)).toBeDisabled();
        });

        it('saves only the Ukrainian title, shows it and closes the modal', async () => {
            mockApi.getAll.mockResolvedValue([createBlockTitle('Відгуки', [[english, 'Reviews']])]);
            mockApi.update.mockResolvedValue(createBlockTitle('Нові відгуки', [[english, 'Reviews']]));
            await openModal(BLOCK_TITLE_TEXT.EDIT);

            type('Нові  відгуки ');
            fireEvent.click(getButton(COMMON_TEXT_ADMIN.BUTTON.SAVE));

            expect(await screen.findByText('Нові відгуки')).toBeInTheDocument();
            expect(mockApi.update).toHaveBeenCalledWith(mockClient, blockKey, {
                title: 'Нові відгуки',
                localizations: [],
            });
            expect(queryInput()).not.toBeInTheDocument();
            expect(mockAddToast).toHaveBeenCalledWith(BLOCK_TITLE_TEXT.MESSAGE.SUCCESS_SAVE, ToastType.Success);
        });

        it('keeps the modal open with the entered text when saving fails', async () => {
            mockApi.update.mockRejectedValue(new Error('network'));
            await openModal(BLOCK_TITLE_TEXT.EDIT);

            type('Відгуки');
            fireEvent.click(getButton(COMMON_TEXT_ADMIN.BUTTON.SAVE));

            await waitFor(() =>
                expect(mockAddToast).toHaveBeenCalledWith(BLOCK_TITLE_TEXT.MESSAGE.FAIL_TO_SAVE, ToastType.Error),
            );
            expect(getInput()).toHaveValue('Відгуки');
            await waitFor(() => expect(getButton(COMMON_TEXT_ADMIN.BUTTON.SAVE)).toBeEnabled());
        });

        it('requires a title', async () => {
            await openModal(BLOCK_TITLE_TEXT.EDIT);

            type('   ');

            expect(await screen.findByText(COMMON_TEXT_ADMIN.VALIDATION_MESSAGE.FIELD_REQUIRED)).toBeInTheDocument();
            expect(getButton(COMMON_TEXT_ADMIN.BUTTON.SAVE)).toBeDisabled();
        });

        it('limits the title length', async () => {
            await openModal(BLOCK_TITLE_TEXT.EDIT);

            type('а'.repeat(BLOCK_TITLE_MAX_LENGTH + 1));

            await waitFor(() => expect(getInput()).toHaveValue('а'.repeat(BLOCK_TITLE_MAX_LENGTH)));
        });

        it('asks for confirmation before closing with unsaved changes', async () => {
            await openModal(BLOCK_TITLE_TEXT.EDIT);

            type('Відгуки');
            fireEvent.keyDown(document, { key: 'Escape' });

            expect(await screen.findByText(/Бажаєте продовжити/)).toBeInTheDocument();
            expect(getInput()).toHaveValue('Відгуки');
        });

        it('closes without confirmation when nothing changed', async () => {
            await openModal(BLOCK_TITLE_TEXT.EDIT);

            fireEvent.keyDown(document, { key: 'Escape' });

            await waitFor(() => expect(queryInput()).not.toBeInTheDocument());
        });
    });

    describe('translating the title', () => {
        it('selects English first and shows its default as a hint', async () => {
            await openModal(BLOCK_TITLE_TEXT.TRANSLATE);

            expect(getButton(english.name)).toBeInTheDocument();
            expect(getInput()).toHaveValue('');
            expect(getInput()).toHaveAttribute('placeholder', successEn.REVIEWS.TITLE);
        });

        it('saves a translation into another language with the latest Ukrainian title', async () => {
            mockApi.getAll.mockResolvedValueOnce([createBlockTitle('Відгуки', [[english, 'Reviews']])]);
            mockApi.getAll.mockResolvedValueOnce([createBlockTitle('Змінено іншим', [[english, 'Reviews']])]);
            mockApi.update.mockResolvedValue(
                createBlockTitle('Змінено іншим', [
                    [english, 'Reviews'],
                    [polish, 'Opinie'],
                ]),
            );
            await openModal(BLOCK_TITLE_TEXT.TRANSLATE);
            expect(getInput()).toHaveValue('Reviews');

            selectLanguage(english, polish);
            expect(getInput()).toHaveValue('');
            type('Opinie');
            fireEvent.click(getButton(COMMON_TEXT_ADMIN.BUTTON.SAVE_TRANSLATION));

            expect(await screen.findByText('Змінено іншим')).toBeInTheDocument();
            expect(mockApi.update).toHaveBeenCalledWith(mockClient, blockKey, {
                title: 'Змінено іншим',
                localizations: [{ languageId: polish.id, title: 'Opinie' }],
            });
            expect(screen.getByText('PL')).toHaveClass('relevant');
            expect(queryInput()).not.toBeInTheDocument();
        });

        it('asks for confirmation before switching the language with unsaved changes', async () => {
            await openModal(BLOCK_TITLE_TEXT.TRANSLATE);

            type('Reviews');
            selectLanguage(english, polish);
            expect(screen.getByText(/Бажаєте змінити мову/)).toBeInTheDocument();

            fireEvent.click(getButton(COMMON_TEXT_ADMIN.BUTTON.NO));
            expect(getInput()).toHaveValue('Reviews');

            selectLanguage(english, polish);
            fireEvent.click(getButton(COMMON_TEXT_ADMIN.BUTTON.YES));
            expect(getInput()).toHaveValue('');
            expect(getButton(polish.name)).toBeInTheDocument();
        });

        it('keeps the modal open with the entered text when saving fails', async () => {
            mockApi.update.mockRejectedValue(new Error('network'));
            await openModal(BLOCK_TITLE_TEXT.TRANSLATE);

            type('Reviews');
            fireEvent.click(getButton(COMMON_TEXT_ADMIN.BUTTON.SAVE_TRANSLATION));

            await waitFor(() =>
                expect(mockAddToast).toHaveBeenCalledWith(BLOCK_TITLE_TEXT.MESSAGE.FAIL_TO_TRANSLATE, ToastType.Error),
            );
            expect(getInput()).toHaveValue('Reviews');
        });
    });
});
