import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProgramCard } from './ProgramCard';
import { PublishedProgramDto } from '@/types/public/programs-page';

jest.mock('@/assets/icons/arrow-up-right.svg', () => ({
    ReactComponent: (props: any) => <svg data-testid="arrow-up-right" {...props} />,
}));

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
    useNavigate: () => mockNavigate,
    useLocation: () => ({ pathname: '/', search: '' }),
}));

jest.mock('@/const/public/routes', () => ({
    PUBLIC_ROUTES: {
        PROGRAM_DETAIL: {
            getPath: (slug: string) => `/programs/${slug}`,
        },
    },
}));

const mockUseLocale = jest.fn(() => ({ currentLanguage: 'uk' }));
jest.mock('@/hooks/common/use-locale/useLocale', () => ({
    useLocale: () => mockUseLocale(),
}));

describe('ProgramCard', () => {
    beforeEach(() => {
        mockNavigate.mockClear();
        mockUseLocale.mockReturnValue({ currentLanguage: 'uk' });
    });
    const program: PublishedProgramDto = {
        id: 1,
        previewImage: {
            id: 1,
            url: 'mocked-image',
            mimeType: 'mocked-mime-type',
        },
        name: 'Program A',
        description: 'Description A',
        categories: [
            { id: 1, name: 'Category 1' },
            { id: 2, name: 'Category 2' },
        ],
        slug: 'program-a',
        localizations: [],
    };

    it('renders program name, categories, and description', () => {
        render(<ProgramCard program={program} variant={'whoWeAre'} />);
        expect(screen.getByText('Program A')).toBeInTheDocument();
        expect(screen.getByText('Category 1, Category 2')).toBeInTheDocument();
        expect(screen.getByText('Description A')).toBeInTheDocument();
    });

    it('renders program image using mapImageToBase64', () => {
        render(<ProgramCard program={program} variant={'whoWeAre'} />);
        const img = screen.getByAltText('Program A') as HTMLImageElement;
        expect(img).toHaveAttribute('src', 'mocked-image');
    });

    it('uses the localized program name as image alt text', () => {
        mockUseLocale.mockReturnValue({ currentLanguage: 'en' });
        const localizedProgram = {
            ...program,
            localizations: [
                {
                    entityId: 1,
                    localizationInfoDto: { id: 2, code: 'en' },
                    translationStatus: 1,
                    name: 'Program A EN',
                    description: 'Description A EN',
                },
            ],
        } as unknown as PublishedProgramDto;

        render(<ProgramCard program={localizedProgram} variant={'program'} />);

        expect(screen.getByAltText('Program A EN')).toBeInTheDocument();
        expect(screen.getByText('Description A EN')).toBeInTheDocument();
    });

    it('renders arrow icons', () => {
        render(<ProgramCard program={program} variant={'whoWeAre'} />);
        const arrows = screen.getAllByTestId('arrow-up-right');
        expect(arrows).toHaveLength(1);
    });

    it('navigates to program detail page when card is clicked and slug exists', async () => {
        const user = userEvent.setup();
        render(<ProgramCard program={program} variant={'whoWeAre'} />);

        const card = screen.getByRole('button');
        await user.click(card);

        expect(mockNavigate).toHaveBeenCalledWith('/programs/program-a');
        expect(mockNavigate).toHaveBeenCalledTimes(1);
    });

    it('does not navigate when card is clicked and slug is missing', async () => {
        const user = userEvent.setup();
        const programWithoutSlug = { ...program, slug: undefined } as unknown as PublishedProgramDto;
        render(<ProgramCard program={programWithoutSlug} variant={'whoWeAre'} />);

        const card = screen.getByRole('button');
        await user.click(card);

        expect(mockNavigate).not.toHaveBeenCalled();
    });

    describe('keyboard navigation', () => {
        const setupKeyboardTest = () => {
            const user = userEvent.setup();
            render(<ProgramCard program={program} variant={'whoWeAre'} />);
            const card = screen.getByRole('button');
            card.focus();
            return { user, card };
        };

        it.each([
            ['Enter', '{Enter}'],
            ['Space', ' '],
        ])('navigates when %s key is pressed on the card', async (_keyName, key) => {
            const { user } = setupKeyboardTest();
            await user.keyboard(key);

            expect(mockNavigate).toHaveBeenCalledWith('/programs/program-a');
            expect(mockNavigate).toHaveBeenCalledTimes(1);
        });

        it('does not navigate when other keys are pressed', async () => {
            const { user } = setupKeyboardTest();
            await user.keyboard('{Escape}');
            await user.keyboard('a');

            expect(mockNavigate).not.toHaveBeenCalled();
        });
    });

    it('has tabIndex 0 when slug exists', () => {
        render(<ProgramCard program={program} variant={'whoWeAre'} />);
        const card = screen.getByRole('button');
        expect(card).toHaveAttribute('tabIndex', '0');
    });

    it('has tabIndex -1 when slug is missing', () => {
        const programWithoutSlug = { ...program, slug: undefined } as unknown as PublishedProgramDto;
        render(<ProgramCard program={programWithoutSlug} variant={'whoWeAre'} />);
        const card = screen.getByRole('button');
        expect(card).toHaveAttribute('tabIndex', '-1');
    });
});
