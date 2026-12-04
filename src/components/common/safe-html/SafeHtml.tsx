import React, { memo, useMemo } from 'react';
import classNames from 'classnames';
import { sanitizeWithSafeLinks } from '@/utils/functions/link-url/link-url';
import { PUBLIC_ALLOWED_ATTR, PUBLIC_ALLOWED_TAGS } from '@/utils/functions/rich-text-policy/rich-text-policy';
import styles from './SafeHtml.module.scss';

type SafeHtmlProps = Omit<React.HTMLAttributes<HTMLElement>, 'dangerouslySetInnerHTML' | 'children'> & {
    html: string;
    as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';
};

export const SafeHtml: React.FC<SafeHtmlProps> = memo(({ html, as: Component = 'div', className, ...props }) => {
    // Re-sanitized only when `html` changes, not on every render caused by other props.
    const sanitizedHtml = useMemo(() => sanitizeWithSafeLinks(html, PUBLIC_ALLOWED_TAGS, PUBLIC_ALLOWED_ATTR), [html]);

    return (
        <Component
            {...props}
            className={classNames(styles['safe-html'], className)}
            dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
        />
    );
});

SafeHtml.displayName = 'SafeHtml';
