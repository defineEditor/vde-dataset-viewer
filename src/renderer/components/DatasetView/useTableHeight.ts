import { useState, useCallback, useEffect, useRef } from 'react';

const useTableHeight = () => {
    const [tableHeight, setTableHeight] = useState(0);
    const viewContainerRef = useRef<HTMLDivElement>(null);
    const resizeTimeoutRef = useRef<ReturnType<typeof setTimeout>>(null);

    const measureHeight = useCallback(() => {
        if (viewContainerRef.current) {
            const rect = viewContainerRef.current.getBoundingClientRect();
            setTableHeight(rect.height);
        }
    }, []);

    // When resize starts, reset height to 0 with debouncing
    useEffect(() => {
        const handleResizeWindow = () => {
            // Clear any existing timeout
            if (resizeTimeoutRef.current) {
                clearTimeout(resizeTimeoutRef.current);
            }

            // Set a timeout to reset height
            resizeTimeoutRef.current = setTimeout(() => {
                setTableHeight(0);
            }, 200);
        };

        window.addEventListener('resize', handleResizeWindow);

        return () => {
            window.removeEventListener('resize', handleResizeWindow);
            // Clean up timeout on unmount
            if (resizeTimeoutRef.current) {
                clearTimeout(resizeTimeoutRef.current);
            }
        };
    }, [measureHeight]);

    // When height becomes 0 measure the element
    useEffect(() => {
        if (tableHeight === 0 && viewContainerRef.current) {
            measureHeight();
        }
    }, [tableHeight, measureHeight]);

    // Track container resizes (e.g. animated compare pane expansion/collapse)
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
