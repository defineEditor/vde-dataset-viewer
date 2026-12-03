import React, { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import {
    Box,
    CircularProgress,
    CssBaseline,
    Stack,
    Typography,
} from '@mui/material';
import { ThemeProvider, useTheme } from '@mui/material/styles';
import LoadingSanta from '@components/Loading/LoadingSanta';
import LoadingCat from '@components/Loading/LoadingCat';
import LoadingDog from '@components/Loading/LoadingDog';
import CatWorker from '@components/Loading/CatWorker';
import DogWorker from '@components/Loading/DogWorker';
import { ISettings } from '@interfaces/common';

type AnimationOption = ISettings['other']['loadingAnimation'];
type CharacterAnimation = 'cat' | 'dog' | 'santa';

const IFRAME_BASE_SIZE = 300;

const styles = {
    previewContainer: {
        alignItems: 'center',
    },
    frameWrapper: (size: number) => ({
        width: size,
        height: size,
        overflow: 'hidden',
        borderRadius: 1,
        backgroundColor: 'background.paper',
        flexShrink: 0,
    }),
    workerWrapper: {
        width: 170,
        height: 116,
        borderRadius: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        pointerEvents: 'none',
    },
    workerScale: {
        transform: 'translate(-28px, -6px) scale(0.72)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    },
    normalWrapper: {
        width: 120,
        height: 96,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    },
    caption: {
        color: 'text.secondary',
        textAlign: 'center',
    },
};

const renderCharacterAnimation = (animation: CharacterAnimation) => {
    if (animation === 'cat') {
        return <LoadingCat />;
    }
    if (animation === 'dog') {
        return <LoadingDog />;
    }
    return <LoadingSanta />;
};

const AnimationIframe: React.FC<{
    animation: CharacterAnimation;
    size?: number;
}> = ({ animation, size = 132 }) => {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const theme = useTheme();
    const palette = theme.vars?.palette || theme.palette;

    useEffect(() => {
        const iframe = iframeRef.current;
        const iframeDoc =
            iframe?.contentDocument || iframe?.contentWindow?.document;
        if (!iframeDoc) {
            return undefined;
        }

        iframeDoc.body.innerHTML = '';
        const root = iframeDoc.createElement('div');
        iframeDoc.body.style.margin = '0';
        iframeDoc.body.style.display = 'flex';
        iframeDoc.body.style.justifyContent = 'center';
        iframeDoc.body.style.alignItems = 'center';
        iframeDoc.body.style.height = '100vh';
        iframeDoc.body.style.backgroundColor = palette.background.paper;
        iframeDoc.body.style.color = palette.text.primary;
        iframeDoc.body.style.overflow = 'hidden';
        iframeDoc.body.appendChild(root);

        const reactRoot = createRoot(root);
        reactRoot.render(
            <ThemeProvider theme={theme}>
                <CssBaseline />
                {renderCharacterAnimation(animation)}
            </ThemeProvider>,
        );

        return () => {
            setTimeout(() => {
                reactRoot.unmount();
            }, 0);
        };
    }, [animation, theme, palette.background.paper, palette.text.primary]);

    const scale = size / IFRAME_BASE_SIZE;

    return (
        <Box sx={styles.frameWrapper(size)}>
            <iframe
                ref={iframeRef}
                title={`animation-preview-${animation}`}
                style={{
                    border: 'none',
                    width: `${IFRAME_BASE_SIZE}px`,
                    height: `${IFRAME_BASE_SIZE}px`,
                    transform: `scale(${scale})`,
                    transformOrigin: 'top left',
                    pointerEvents: 'none',
                    display: 'block',
                }}
            />
        </Box>
    );
};

const WorkerPreview: React.FC<{ type: 'cat' | 'dog' }> = ({ type }) => (
    <Box sx={styles.workerWrapper}>
        <Box sx={styles.workerScale}>
            {type === 'cat' ? <CatWorker /> : <DogWorker />}
        </Box>
    </Box>
);

export const AnimationPreview: React.FC<{ animation: AnimationOption }> = ({
    animation,
}) => {
    if (animation === 'normal') {
        return (
            <Stack spacing={0.5} sx={styles.previewContainer}>
                <Box sx={styles.normalWrapper}>
                    <CircularProgress size={44} />
                </Box>
                <Typography variant="caption" sx={styles.caption}>
                    Standard spinner
                </Typography>
            </Stack>
        );
    }

    if (animation === 'santa') {
        return (
            <Stack spacing={0.5} sx={styles.previewContainer}>
                <AnimationIframe animation="santa" size={140} />
                <Typography variant="caption" sx={styles.caption}>
                    Loading
                </Typography>
            </Stack>
        );
    }

    if (animation === 'random') {
        return null;
    }

    return (
        <Stack direction="row" spacing={1.5} sx={styles.previewContainer}>
            <Stack spacing={0.5} sx={styles.previewContainer}>
                <AnimationIframe animation={animation} size={132} />
                <Typography variant="caption" sx={styles.caption}>
                    Loading
                </Typography>
            </Stack>
            <Stack spacing={0.5} sx={styles.previewContainer}>
                <WorkerPreview type={animation} />
                <Typography variant="caption" sx={styles.caption}>
                    Processing
                </Typography>
            </Stack>
        </Stack>
    );
};

export default AnimationPreview;
