import * as Yup from 'yup';
import { MEDIA_COVERAGE_VALIDATION } from '@/const/admin/feedback';
import { Image, ImageValues } from '@/types/common/image';
import { isSafeExternalUrl } from '@/utils/functions/url';

export interface MediaCoverageFormValues {
    image: Image | ImageValues | null;
    externalUrl: string;
    altText: string;
}

export const MediaCoverageValidationSchema: Yup.ObjectSchema<MediaCoverageFormValues> = Yup.object({
    image: Yup.mixed<Image | ImageValues>()
        .nullable()
        .test(
            'required',
            MEDIA_COVERAGE_VALIDATION.image.getRequiredError(),
            (value) => value !== null && value !== undefined,
        )
        .defined(),
    externalUrl: Yup.string()
        .trim()
        .required(MEDIA_COVERAGE_VALIDATION.externalUrl.getRequiredError())
        .max(MEDIA_COVERAGE_VALIDATION.externalUrl.max, MEDIA_COVERAGE_VALIDATION.externalUrl.getMaxError())
        .test('is-safe-external-url', MEDIA_COVERAGE_VALIDATION.externalUrl.getFormatError(), (value) =>
            isSafeExternalUrl(value),
        ),
    altText: Yup.string()
        .trim()
        .required(MEDIA_COVERAGE_VALIDATION.altText.getRequiredError())
        .min(MEDIA_COVERAGE_VALIDATION.altText.min, MEDIA_COVERAGE_VALIDATION.altText.getMinError())
        .max(MEDIA_COVERAGE_VALIDATION.altText.max, MEDIA_COVERAGE_VALIDATION.altText.getMaxError()),
});
