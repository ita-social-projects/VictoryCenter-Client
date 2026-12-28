import { TEAM_CATEGORY_TRANSLATION_VALIDATION, TEAM_CATEGORY_VALIDATION } from '@/const/admin/team';
import * as Yup from 'yup';
import {
    requiredNotWhitespaceOnlyTest,
    noLeadingTrailingSpacesTest,
} from '@/utils/functions/yup-string-validation-helper/yup-string-validation-helper';

const buildNameSchema = (min: number, getMinError: () => string) =>
    Yup.string()
        .required(TEAM_CATEGORY_VALIDATION.name.getRequiredError())
        .test(...requiredNotWhitespaceOnlyTest(TEAM_CATEGORY_VALIDATION.name.getRequiredError))
        .test(...noLeadingTrailingSpacesTest(TEAM_CATEGORY_VALIDATION.name.getNoSpacesError))
        .min(min, getMinError())
        .max(TEAM_CATEGORY_VALIDATION.name.max, TEAM_CATEGORY_VALIDATION.name.getMaxError());

const buildDescriptionSchema = (min: number, getMinError: () => string) =>
    Yup.string()
        .required(TEAM_CATEGORY_VALIDATION.description.getRequiredError())
        .test(...requiredNotWhitespaceOnlyTest(TEAM_CATEGORY_VALIDATION.description.getRequiredError))
        .test(...noLeadingTrailingSpacesTest(TEAM_CATEGORY_VALIDATION.description.getNoSpacesError))
        .min(min, getMinError())
        .max(TEAM_CATEGORY_VALIDATION.description.max, TEAM_CATEGORY_VALIDATION.description.getMaxError());

export const TeamCategoryValidationSchema = Yup.object({
    name: buildNameSchema(TEAM_CATEGORY_VALIDATION.name.min, TEAM_CATEGORY_VALIDATION.name.getMinError),
    description: buildDescriptionSchema(
        TEAM_CATEGORY_VALIDATION.description.min,
        TEAM_CATEGORY_VALIDATION.description.getMinError,
    ),
});

export const TeamCategoryTranslationValidationSchema = Yup.object({
    name: buildNameSchema(
        TEAM_CATEGORY_TRANSLATION_VALIDATION.name.min,
        TEAM_CATEGORY_TRANSLATION_VALIDATION.name.getMinError,
    ),
    description: buildDescriptionSchema(
        TEAM_CATEGORY_TRANSLATION_VALIDATION.description.min,
        TEAM_CATEGORY_TRANSLATION_VALIDATION.description.getMinError,
    ),
});

const validateField =
    (schema: typeof TeamCategoryValidationSchema, field: 'name' | 'description') =>
    (value: string): string | undefined => {
        try {
            schema.validateSyncAt(field, { [field]: value });
            return undefined;
        } catch (error: any) {
            return error.message;
        }
    };

export const TEAM_CATEGORY_VALIDATION_FUNCTIONS = {
    validateName: validateField(TeamCategoryValidationSchema, 'name'),
    validateDescription: validateField(TeamCategoryValidationSchema, 'description'),
};

export const TEAM_CATEGORY_TRANSLATION_VALIDATION_FUNCTIONS = {
    validateName: validateField(TeamCategoryTranslationValidationSchema, 'name'),
    validateDescription: validateField(TeamCategoryTranslationValidationSchema, 'description'),
};
