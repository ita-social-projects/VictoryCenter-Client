import { AxiosInstance } from 'axios';
import { VisibilityStatus } from '@/types/admin/common';
import { TranslationStatusFilter } from '@/types/common/language';
import {
    createAxiosClientMock,
    createPdfFile,
    createPublicationDto,
} from '@/utils/mock-data/admin/scientific-research';
import { ScientificPublicationsApi } from './scientific-research-api';

jest.mock('@/const/common/api-routes/main-api', () => ({
    API_ROUTES: { SCIENTIFIC_PUBLICATIONS: { BASE: '/api/ScientificPublications' } },
}));

const BASE = '/api/ScientificPublications';
const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };

describe('ScientificPublicationsApi', () => {
    let client: ReturnType<typeof createAxiosClientMock>;
    const asClient = () => client as unknown as AxiosInstance;
    const dto = createPublicationDto();

    beforeEach(() => {
        client = createAxiosClientMock();
        client.get.mockResolvedValue({ data: dto });
        client.post.mockResolvedValue({ data: dto });
        client.put.mockResolvedValue({ data: dto });
        client.delete.mockResolvedValue({ data: undefined });
    });

    it('fetchAll sends the translation status filter and returns the list', async () => {
        client.get.mockResolvedValue({ data: [dto] });

        await expect(ScientificPublicationsApi.fetchAll(asClient(), TranslationStatusFilter.Missing)).resolves.toEqual([
            dto,
        ]);
        expect(client.get).toHaveBeenCalledWith(BASE, {
            params: { translationStatusFilter: TranslationStatusFilter.Missing },
        });
    });

    it('fetchById requests the publication by id', async () => {
        await expect(ScientificPublicationsApi.fetchById(5, asClient())).resolves.toEqual(dto);
        expect(client.get).toHaveBeenCalledWith(`${BASE}/5`);
    });

    describe('create', () => {
        it('posts multipart form data with the backend field names', async () => {
            const file = createPdfFile();
            await ScientificPublicationsApi.create(asClient(), {
                title: 'T',
                description: 'D',
                externalUrl: 'https://example.com',
                status: VisibilityStatus.Published,
                file,
            });

            const [url, body, config] = client.post.mock.calls[0];
            expect(url).toBe(BASE);
            expect(config).toEqual(MULTIPART);
            expect(Object.fromEntries((body as FormData).entries())).toEqual({
                Title: 'T',
                Description: 'D',
                ExternalUrl: 'https://example.com',
                Status: String(VisibilityStatus.Published),
                File: file,
            });
        });

        it('omits File when there is none and never sends RemovePdf', async () => {
            await ScientificPublicationsApi.create(asClient(), {
                title: 'T',
                description: 'D',
                externalUrl: 'https://example.com',
                status: VisibilityStatus.Draft,
                file: null,
            });

            const body = client.post.mock.calls[0][1] as FormData;
            expect(body.has('File')).toBe(false);
            expect(body.has('RemovePdf')).toBe(false);
            expect(body.get('ExternalUrl')).toBe('https://example.com');
        });
    });

    describe('update', () => {
        it('puts multipart form data to the publication url including RemovePdf', async () => {
            await ScientificPublicationsApi.update(asClient(), {
                id: 9,
                title: 'T',
                description: 'D',
                externalUrl: 'https://example.com',
                status: VisibilityStatus.Draft,
                file: null,
                removePdf: true,
            });

            const [url, body, config] = client.put.mock.calls[0];
            expect(url).toBe(`${BASE}/9`);
            expect(config).toEqual(MULTIPART);
            expect((body as FormData).get('RemovePdf')).toBe('true');
            expect((body as FormData).get('Status')).toBe(String(VisibilityStatus.Draft));
        });
    });

    it('setStatus puts the new status', async () => {
        await ScientificPublicationsApi.setStatus(asClient(), 4, VisibilityStatus.Published);
        expect(client.put).toHaveBeenCalledWith(`${BASE}/4/status`, { status: VisibilityStatus.Published });
    });

    it('delete removes the publication', async () => {
        await ScientificPublicationsApi.delete(3, asClient());
        expect(client.delete).toHaveBeenCalledWith(`${BASE}/3`);
    });

    it('reorder puts the ordered ids', async () => {
        await ScientificPublicationsApi.reorder(asClient(), { orderedIds: [3, 1, 2] });
        expect(client.put).toHaveBeenCalledWith(`${BASE}/reorder`, { orderedIds: [3, 1, 2] });
    });

    describe('openPdfInNewTab', () => {
        const originalOpen = window.open;
        const originalCreate = URL.createObjectURL;
        const originalRevoke = URL.revokeObjectURL;
        let pdfWindow: { location: { href: string }; close: jest.Mock; opener: unknown };

        beforeEach(() => {
            jest.useFakeTimers();
            URL.createObjectURL = jest.fn(() => 'blob:pdf');
            URL.revokeObjectURL = jest.fn();
            pdfWindow = { location: { href: '' }, close: jest.fn(), opener: {} };
            window.open = jest.fn(() => pdfWindow) as unknown as typeof window.open;
            client.get.mockResolvedValue({ data: new Blob(['%PDF']) });
        });

        afterEach(() => {
            jest.useRealTimers();
            window.open = originalOpen;
            URL.createObjectURL = originalCreate;
            URL.revokeObjectURL = originalRevoke;
        });

        it('opens the window synchronously, before the download starts', () => {
            client.get.mockReturnValue(new Promise(() => undefined));
            void ScientificPublicationsApi.openPdfInNewTab(asClient(), 8);

            expect(window.open).toHaveBeenCalledWith('', '_blank');
            expect((window.open as jest.Mock).mock.invocationCallOrder[0]).toBeLessThan(
                client.get.mock.invocationCallOrder[0],
            );
        });

        it('detaches the opener of the new window', async () => {
            await ScientificPublicationsApi.openPdfInNewTab(asClient(), 8);

            expect(pdfWindow.opener).toBeNull();
        });

        it('downloads the admin file as a blob, navigates the window to it and revokes the url later', async () => {
            await ScientificPublicationsApi.openPdfInNewTab(asClient(), 8);

            expect(client.get).toHaveBeenCalledWith(`${BASE}/admin/8/file`, { responseType: 'blob' });
            expect(pdfWindow.location.href).toBe('blob:pdf');
            expect(URL.revokeObjectURL).not.toHaveBeenCalled();

            jest.advanceTimersByTime(60_000);
            expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:pdf');
        });

        it('closes the window and rethrows when the download fails', async () => {
            client.get.mockRejectedValue(new Error('404'));

            await expect(ScientificPublicationsApi.openPdfInNewTab(asClient(), 8)).rejects.toThrow('404');
            expect(pdfWindow.close).toHaveBeenCalledTimes(1);
            expect(pdfWindow.location.href).toBe('');
        });

        it('throws without downloading when the browser blocks the new window', async () => {
            window.open = jest.fn(() => null) as unknown as typeof window.open;

            await expect(ScientificPublicationsApi.openPdfInNewTab(asClient(), 8)).rejects.toThrow();
            expect(client.get).not.toHaveBeenCalled();
        });
    });
});
