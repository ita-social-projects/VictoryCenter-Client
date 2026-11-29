import { HTMLAttributes, ReactNode, useLayoutEffect, useRef, useState } from 'react';
import cn from 'classnames';
import styles from './ScaledPreview.module.scss';

export const DEFAULT_DESIGN_WIDTH = 1440;

export interface ScaledPreviewProps extends HTMLAttributes<HTMLDivElement> {
    children: ReactNode;
    designWidth?: number;
    designHeight?: number;
    onFrameHeightChange?: (height: number) => void;
}

interface PreviewScaleParams {
    availableWidth: number;
    availableHeight: number;
    designWidth: number;
    designHeight: number;
}

export const getPreviewScale = ({
    availableWidth,
    availableHeight,
    designWidth,
    designHeight,
}: PreviewScaleParams): number => {
    if (availableWidth <= 0 || designWidth <= 0) {
        return 1;
    }

    const widthRatio = availableWidth / designWidth;
    const heightRatio = availableHeight > 0 && designHeight > 0 ? availableHeight / designHeight : widthRatio;

    return Math.min(widthRatio, heightRatio, 1);
};

export const ScaledPreview = ({
    children,
    designWidth = DEFAULT_DESIGN_WIDTH,
    designHeight = 0,
    onFrameHeightChange,
    className,
    ...rest
}: ScaledPreviewProps) => {
    const viewportRef = useRef<HTMLDivElement>(null);
    const frameRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(1);
    const onFrameHeightChangeRef = useRef(onFrameHeightChange);
    onFrameHeightChangeRef.current = onFrameHeightChange;

    useLayoutEffect(() => {
        const viewport = viewportRef.current;
        const frame = frameRef.current;

        if (!viewport || !frame) {
            return;
        }

        const update = () => {
            onFrameHeightChangeRef.current?.(frame.offsetHeight);
            setScale(
                getPreviewScale({
                    availableWidth: viewport.clientWidth,
                    availableHeight: viewport.clientHeight,
                    designWidth,
                    designHeight: Math.max(designHeight, frame.offsetHeight),
                }),
            );
        };

        update();

        if (typeof ResizeObserver === 'undefined') {
            return;
        }

        const observer = new ResizeObserver(update);
        observer.observe(viewport);
        observer.observe(frame);

        return () => observer.disconnect();
    }, [designWidth, designHeight]);

    return (
        <div ref={viewportRef} className={cn(styles.viewport, className)} data-testid="scaled-preview" {...rest}>
            <div
                ref={frameRef}
                className={styles.frame}
                style={{ width: designWidth, transform: `translate(-50%, -50%) scale(${scale})` }}
                data-testid="scaled-preview-frame"
            >
                {children}
            </div>
        </div>
    );
};
