import React, { useState } from 'react';
import { Box, styled, Tooltip } from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';

const getPawColor = (speed: number) => {
    if (speed >= 1 / 3) {
        return '#FBF1F8';
    }

    const normalizedSpeed = 1 - speed * 3;

    // Start color: white (#FBF1F8)
    const white = { r: 251, g: 241, b: 248 };
    // End color: #f57059
    const target = { r: 245, g: 112, b: 89 }; // #f57059

    // Interpolate between white and target color
    const r = Math.round(white.r + (target.r - white.r) * normalizedSpeed);
    const g = Math.round(white.g + (target.g - white.g) * normalizedSpeed);
    const b = Math.round(white.b + (target.b - white.b) * normalizedSpeed);

    return `rgb(${r}, ${g}, ${b})`;
};

const styles = {
    icon: {
        color: 'grey.100',
        fontSize: 64,
    },
};

const RotatingGears = styled(Box)<{ speed: number }>(({ speed }) => ({
    position: 'absolute',
    top: 11,
    left: 38,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transformOrigin: 'center',
    animation: `rotate ${speed}s linear infinite`,
    '@keyframes rotate': {
        '0%': {
            transform:
                'perspective(600px) rotateX(145deg) rotateY(-15deg) rotateZ(0deg)',
        },
        '100%': {
            transform:
                'perspective(600px) rotateX(145deg) rotateY(-15deg) rotateZ(360deg)',
        },
    },
}));

const Dog = styled(Box)({
    position: 'relative',
    scale: 0.6,
    height: '150px',
    width: '150px',
    cursor: 'pointer',
});

const BackEar = styled(Box)<{ speed?: number }>(({ speed = 1 }) => ({
    position: 'absolute',
    top: 30,
    left: 161,
    width: 32,
    height: 50,
    zIndex: 1,
    borderRadius: '45% 55% 55% 45% / 30% 35% 65% 70%',
    background: '#834625',
    transformOrigin: 'top center',
    animation: `dogRightEar ${speed}s ease-in-out infinite`,
    '@keyframes dogRightEar': {
        '0%, 100%': { transform: 'rotate(-18deg)' },
        '50%': { transform: 'rotate(-10deg)' },
    },
}));

const FrontEar = styled(Box)<{ speed?: number }>(({ speed = 1 }) => ({
    position: 'absolute',
    top: 30,
    left: 53,
    width: 34,
    height: 56,
    zIndex: 4,
    borderRadius: '48% 52% 45% 55% / 28% 28% 72% 72%',
    background: '#9C5A34',
    boxShadow: 'inset -4px -3px 0 #7D4322',
    transformOrigin: 'top center',
    animation: `dogLeftEar ${speed}s ease-in-out infinite`,
    '@keyframes dogLeftEar': {
        '0%, 100%': { transform: 'rotate(14deg)' },
        '50%': { transform: 'rotate(22deg)' },
    },
}));

const Head = styled(Box)({
    position: 'absolute',
    top: 24,
    left: 68,
    height: 80,
    width: 118,
    zIndex: 3,
    boxShadow: '-8px 0 0 #D99B58',
    borderRadius: '44px 44px 36px 38px',
    background: '#F2C07E',
});

const EyePatch = styled(Box)({
    position: 'absolute',
    top: 19,
    left: 33,
    width: 34,
    height: 32,
    borderRadius: '52% 48% 55% 45% / 48% 52% 48% 52%',
    background: '#9C5A34',
    transform: 'rotate(-8deg)',
});

const Eyebrows = styled(Box)({
    position: 'absolute',
    top: 21,
    left: 46,
    width: 10,
    height: 5,
    borderRadius: 5,
    background: '#FFF7E9',
    transform: 'rotate(-8deg)',
    '&::after': {
        content: '""',
        position: 'absolute',
        top: 5,
        left: 35,
        width: 10,
        height: 5,
        borderRadius: 5,
        background: '#C98A43',
        transform: 'rotate(16deg)',
    },
});

const Eyes = styled(Box)<{ speed?: number }>(({ speed = 1 }) => ({
    position: 'absolute',
    top: 30,
    left: 46,
    display: 'flex',
    gap: 22,
    animation: `dogRead ${speed}s ease-in-out infinite`,
    '@keyframes dogRead': {
        '0%': { transform: 'none' },
        '20%': { transform: 'translateX(-2px)' },
        '40%': { transform: 'translateX(3px)' },
        '60%': { transform: 'translateX(-2px)' },
        '80%': { transform: 'translateX(3px)' },
        '100%': { transform: 'none' },
    },
}));

const Eye = styled(Box)({
    position: 'relative',
    height: 14,
    width: 13,
    borderRadius: '50%',
    background: '#231A17',
    animation: 'dogBlink 4.2s ease-in-out infinite',
    '&::before': {
        content: '""',
        position: 'absolute',
        top: 2,
        left: 3,
        width: 4.5,
        height: 4.5,
        borderRadius: '50%',
        background: '#FFFFFF',
    },
    '&::after': {
        content: '""',
        position: 'absolute',
        bottom: 3,
        right: 3,
        width: 2,
        height: 2,
        borderRadius: '50%',
        background: 'rgba(255, 255, 255, 0.75)',
    },
    '@keyframes dogBlink': {
        '0%, 92%, 100%': { transform: 'scaleY(1)' },
        '96%': { transform: 'scaleY(0.1)' },
    },
});

const Muzzle = styled(Box)({
    position: 'absolute',
    top: 43,
    left: 49,
    height: 32,
    width: 52,
    borderRadius: '22px 22px 20px 20px',
    background: '#FFF7E9',
    boxShadow: '0 2px 0 rgba(180, 125, 70, 0.2)',
});

const ButtonNose = styled(Box)({
    position: 'absolute',
    top: 3,
    left: 16,
    width: 20,
    height: 13,
    borderRadius: '50% 50% 45% 45% / 38% 38% 62% 62%',
    background: '#2A1D19',
    '&::before': {
        content: '""',
        position: 'absolute',
        top: 2,
        left: 4,
        width: 6,
        height: 3,
        borderRadius: '50%',
        background: 'rgba(255, 255, 255, 0.45)',
    },
});

const Mouth = styled(Box)({
    position: 'absolute',
    top: 16,
    left: 15,
    width: 11,
    height: 8,
    borderBottom: '2.5px solid #5C3A28',
    borderRight: '2px solid #5C3A28',
    borderRadius: '0 0 10px 10px',
    '&::after': {
        content: '""',
        position: 'absolute',
        top: 0,
        left: 9,
        width: 11,
        height: 8,
        borderBottom: '2.5px solid #5C3A28',
        borderLeft: '2px solid #5C3A28',
        borderRadius: '0 0 10px 10px',
    },
});

const Tongue = styled(Box)({
    position: 'absolute',
    top: 22,
    left: 21,
    width: 10,
    height: 8,
    borderRadius: '3px 3px 6px 6px',
    background: '#FF85A1',
    boxShadow: 'inset 0 -2px 0 #E66785',
    '&::before': {
        content: '""',
        position: 'absolute',
        top: 1,
        left: 4.5,
        width: 1,
        height: 6,
        background: 'rgba(180, 50, 80, 0.3)',
    },
});

const Collar = styled(Box)({
    position: 'absolute',
    top: 96,
    left: 84,
    width: 92,
    height: 14,
    zIndex: 2,
    borderRadius: 10,
    background: '#E05252',
    boxShadow: 'inset 0 -3px 0 #BA3B3B',
    transform: 'rotate(-3deg)',
    '&::after': {
        content: '""',
        position: 'absolute',
        right: 14,
        top: 9,
        width: 14,
        height: 14,
        borderRadius: '50%',
        background: '#FFD166',
        border: '2px solid #E0A830',
        boxShadow: '0 2px 2px rgba(0, 0, 0, 0.12)',
    },
});

const Body = styled(Box)({
    position: 'absolute',
    top: 90,
    left: 4,
    height: 91,
    width: 186,
    zIndex: 1,
    borderRadius: '52px 58px 46px 50px',
    background: '#F2C07E',
    boxShadow: 'inset 8px -6px 0 rgba(201, 138, 67, 0.35)',
    overflow: 'hidden',
});

const ChestFluff = styled(Box)({
    position: 'absolute',
    top: 12,
    left: 112,
    width: 58,
    height: 56,
    borderRadius: '50% 45% 45% 50%',
    background: '#FFF7E9',
});

const BackSpot = styled(Box)({
    position: 'absolute',
    top: 14,
    left: 26,
    width: 42,
    height: 28,
    borderRadius: '50%',
    transform: 'rotate(-15deg)',
    background: '#9C5A34',
    opacity: 0.9,
});

const pawToeStyles = {
    '&::before': {
        content: '""',
        position: 'absolute',
        right: 8,
        bottom: 2,
        width: 2,
        height: 8,
        borderRadius: 2,
        background: 'rgba(130, 90, 65, 0.32)',
    },
    '&::after': {
        content: '""',
        position: 'absolute',
        right: 15,
        bottom: 2,
        width: 2,
        height: 8,
        borderRadius: 2,
        background: 'rgba(130, 90, 65, 0.32)',
    },
};

const LeftPaw = styled(Box)<{ speed?: number }>(({ speed = 1 }) => ({
    position: 'absolute',
    top: 155,
    left: 98,
    height: 22,
    width: 37,
    zIndex: 1,
    borderRadius: '12px 14px 10px 10px',
    animation: `dogLeftType ${speed}s ease-in-out infinite`,
    background: getPawColor(speed),
    boxShadow: 'inset 0 -3px 0 rgba(0, 0, 0, 0.08)',
    ...pawToeStyles,
    '@keyframes dogLeftType': {
        '0%': { transform: 'none' },
        '25%': { transform: 'translateY(-8px)' },
        '50%': { transform: 'none' },
        '75%': { transform: 'translateY(-8px)' },
        '100%': { transform: 'none' },
    },
}));

const RightPaw = styled(Box)<{ speed?: number }>(({ speed = 1 }) => ({
    position: 'absolute',
    top: 155,
    left: 141,
    height: 22,
    width: 37,
    zIndex: 1,
    borderRadius: '12px 14px 10px 10px',
    animation: `dogRightType ${speed}s ease-in-out infinite`,
    background: getPawColor(speed),
    boxShadow: 'inset 0 -3px 0 rgba(0, 0, 0, 0.08)',
    ...pawToeStyles,
    '@keyframes dogRightType': {
        '0%': { transform: 'translateY(-8px)' },
        '25%': { transform: 'none' },
        '50%': { transform: 'translateY(-8px)' },
        '75%': { transform: 'none' },
        '100%': { transform: 'translateY(-8px)' },
    },
}));

const Tail = styled(Box)<{ speed: number }>(({ speed }) => ({
    position: 'absolute',
    top: 136,
    left: -26,
    height: 22,
    width: 62,
    zIndex: 0,
    borderRadius: '18px 8px 8px 18px',
    background:
        'linear-gradient(90deg, #FFF7E9 0%, #FFF7E9 34%, #9C5A34 34%, #9C5A34 100%)',
    transformOrigin: '92% 55%',
    animation: `dogTail ${speed}s ease-in-out infinite`,
    '@keyframes dogTail': {
        '0%, 100%': { transform: 'rotate(24deg)' },
        '50%': { transform: 'rotate(48deg)' },
    },
}));

const Laptop = styled(Box)({
    position: 'absolute',
    top: 84,
    left: 170,
    width: 150,
    zIndex: 2,
});

const Screen = styled(Box)({
    height: 85,
    width: 130,
    borderRadius: 8,
    transform: 'skew(-18deg)',
    background: '#354F6B',
});

const Keyboard = styled(Box)({
    height: 12,
    width: 132,
    position: 'relative',
    left: -14,
    borderRadius: '0 6px 6px 0',
    background: '#527294',
    '&::before': {
        display: 'block',
        content: '""',
        height: 12,
        width: 72,
        position: 'relative',
        left: -68,
        borderRadius: 6,
        background: '#354F6B',
    },
});

const dogPhrases = ['Woof', 'Woooof', 'Woooooof!!!!', 'Woof'];

const DogWorker: React.FC = () => {
    const [speed, setSpeed] = useState(1);
    const [annoyedLevel, setAnnoyedLevel] = useState(0);
    const [itIsTalking, setIsTalking] = useState(false);

    const handleSpeedChange = () => {
        setSpeed((prevSpeed) => {
            if (prevSpeed * 0.8 > 0.2) {
                return Math.round(prevSpeed * 0.8 * 100) / 100;
            }
            setIsTalking(true);
            // Close the tooltip after some time
            setTimeout(() => {
                setIsTalking(false);
            }, 1000);
            setAnnoyedLevel((level) => level + 1);
            return Math.round(1 * ((annoyedLevel + 1) / 2));
        });
    };

    let tailSpeed = Math.max(speed * 0.6, 0.18);
    if (speed > 1.5) {
        tailSpeed = Math.min(speed * 0.9, 2.5);
    }

    return (
        <Dog onClick={() => handleSpeedChange()}>
            <BackEar speed={speed} />
            <FrontEar speed={speed} />
            <Head>
                <EyePatch />
                <Eyebrows />
                <Eyes speed={speed}>
                    <Eye />
                    <Eye />
                </Eyes>
                <Tooltip
                    title={
                        <Box sx={{ userSelect: 'none' }}>
                            {annoyedLevel >= 100 && annoyedLevel < 110
                                ? 'Woof'
                                : dogPhrases[
                                      Math.min(
                                          annoyedLevel,
                                          dogPhrases.length,
                                      ) - 1
                                  ]}
                        </Box>
                    }
                    arrow
                    open={itIsTalking}
                    onClose={() => setIsTalking(false)}
                >
                    <Muzzle>
                        <ButtonNose />
                        <Mouth />
                        <Tongue />
                    </Muzzle>
                </Tooltip>
            </Head>
            <Collar />
            <Body>
                <BackSpot />
                <ChestFluff />
            </Body>
            <LeftPaw speed={speed / 3} />
            <RightPaw speed={speed / 3} />
            <Tail speed={tailSpeed} />
            <Laptop>
                <Screen />
                <RotatingGears speed={speed * 2}>
                    <SettingsIcon sx={styles.icon} />
                </RotatingGears>

                <Keyboard />
            </Laptop>
        </Dog>
    );
};

export default DogWorker;
