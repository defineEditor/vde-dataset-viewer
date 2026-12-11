import React, { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Box, CircularProgress } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import LoadingSanta from '@components/Loading/LoadingSanta';
import LoadingCat from '@components/Loading/LoadingCat';
import LoadingDog from '@components/Loading/LoadingDog';
import { useAppSelector } from '@redux/hooks';

const getRandomLoadingComponent = () => {
    const now = new Date();
    const isHolidaySeason =
        now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 7);
    const components = isHolidaySeason
        ? [LoadingCat, LoadingDog, LoadingSanta]
        : [LoadingCat, LoadingDog];
    const randomIndex = Math.floor(Math.random() * components.length);
    return components[randomIndex];
};

const Loading: React.FC = () => {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const theme = useTheme();
    const palette = theme.vars?.palette || theme.palette;
    const loadingAnimation = useAppSelector(
        (state) => state.settings.other.loadingAnimation,
    );

    useEffect(() => {
        if (!iframeRef.current) {
            return undefined;
        }
        const iframeDoc =
            iframeRef.current.contentDocument ||
            iframeRef.current.contentWindow?.document;
        if (!iframeDoc) {
            return undefined;
        }

        iframeDoc.body.innerHTML = ''; // Clear existing content
        const root = iframeDoc.createElement('div');
        iframeDoc.body.style.margin = '0';
        iframeDoc.body.style.display = 'flex';
        iframeDoc.body.style.justifyContent = 'center';
        iframeDoc.body.style.alignItems = 'center';
        iframeDoc.body.style.height = '100vh';
        iframeDoc.body.style.backgroundColor = 'transparent';
        iframeDoc.body.style.color = palette.text.primary;
        iframeDoc.body.style.overflow = 'hidden'; // Hide scrollbars
        iframeDoc.body.appendChild(root);
        const reactRoot = createRoot(root);

        if (loadingAnimation === 'random') {
            const RandomLoadingComponent = getRandomLoadingComponent();
            reactRoot.render(<RandomLoadingComponent />);
        } else if (loadingAnimation === 'cat') {
            reactRoot.render(<LoadingCat />);
        } else if (loadingAnimation === 'dog') {
            reactRoot.render(<LoadingDog />);
        } else if (loadingAnimation === 'santa') {
            reactRoot.render(<LoadingSanta />);
        }

        return () => {
            setTimeout(() => {
                reactRoot.unmount();
            }, 0);
        };
    }, [loadingAnimation, palette.text.primary]);

    if (loadingAnimation === 'normal') {
        return (
            <Box
                sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                }}
            >
                <CircularProgress size={64} />
            </Box>
        );
    }

    return (
        <iframe
            ref={iframeRef}
            title="loading-content"
            style={{ border: 'none', width: '300px', height: '300px' }}
        />
    );
};

export default Loading;
