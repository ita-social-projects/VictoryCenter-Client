import { InputWithCharacterLimitGroup } from '@/components/admin/input-groups/input-with-character-limit-group/InputWithCharacterLimitGroup';
import styles from './ReportsMetricsBlock.module.scss';

const METRIC_INPUT_MAX_LENGTH = 10;

export interface ReportsMetricField<TId extends string = string> {
    id: TId;
    label: string;
    value: string;
    error?: string;
}

export interface ReportsMetricsBlockProps<TId extends string = string> {
    windowTitle: string;
    description: string;
    fields: ReportsMetricField<TId>[];
    onChange: (id: TId, value: string) => void;
    onBlur: (id: TId, value: string) => void;
}

export const ReportsMetricsBlock = <TId extends string>({
    windowTitle,
    description,
    fields,
    onChange,
    onBlur,
}: ReportsMetricsBlockProps<TId>) => (
    <div className={styles.root}>
        <div className={styles.header}>
            <p className={styles.title}>{windowTitle}</p>
            <p className={styles.description}>{description}</p>
        </div>
        {fields.map((field) => (
            <div key={field.id} className={styles.field}>
                <InputWithCharacterLimitGroup
                    label={field.label}
                    id={`program-outcome-${field.id}`}
                    name={`program-outcome-${field.id}`}
                    value={field.value}
                    onChange={(e) => onChange(field.id, e.target.value)}
                    onBlur={(e) => onBlur(field.id, e.target.value)}
                    maxLength={METRIC_INPUT_MAX_LENGTH}
                    showCounter={false}
                    error={field.error}
                />
            </div>
        ))}
    </div>
);
