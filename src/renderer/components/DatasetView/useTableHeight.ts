import { useState, useCallback, useEffect, useRef } from 'react';

const useTableHeight = () => {
    const [tableHeight, setTableHeight] = useState(0);
    const viewContainerRef = useRef<HTMLDivElement>(null);

    const measureHeight = useCallback(() => {
        if (viewContainerRef.current) {
            const rect = viewContainerRef.current.getBoundingClientRect();
            setTableHeight(rect.height);
        }
    }, []);

    // Measure initial height when height is not yet set
    useEffect(() => {
        if (tableHeight === 0 && viewContainerRef.current) {
            measureHeight();
        }
    }, [tableHeight, measureHeight]);

    // Track container resizes (e.g. window resize, animated compare pane expansion/collapse)
    useEffect(() => {
        const element = viewContainerRef.current;
        if (!element || typeof ResizeObserver === 'undefined') {
            return undefined;
        }

        const observer = new ResizeObserver((entries) => {
            const entry = entries[0];
            if (!entry) {
                return;
            }
            const nextHeight = entry.contentRect.height;
            if (nextHeight > 0) {
                setTableHeight((prev) =>
                    Math.abs(prev - nextHeight) >= 1 ? nextHeight : prev,
                );
            }
        });

        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return { tableHeight, viewContainerRef };
};

export default useTableHeight;
