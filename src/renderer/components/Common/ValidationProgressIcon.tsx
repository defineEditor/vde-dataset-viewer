import React from 'react';
import { Badge, Box } from '@mui/material';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import { useAppSelector } from '@redux/hooks';

interface ValidationProgressIconProps {
    validationId: string;
    idleColor?: string;
}

const ValidationProgressIcon: React.FC<ValidationProgressIconProps> = ({
    validationId,
    idleColor = 'grey.600',
}) => {
    const validation = useAppSelector(
        (state) => state.ui.validation[validationId],
    );

    const isValidating = validation?.status === 'validating';

    if (!isValidating) {
        return <FactCheckIcon sx={{ color: idleColor }} />;
    }

    const isConverting =
        validation.conversionProgress !== null &&
        validation.validationProgress === 0;
    const rawProgress = isConverting
        ? (validation.conversionProgress ?? 0)
        : validation.validationProgress;
    const progress = Math.max(0, Math.min(100, rawProgress));
    const activeColor = isConverting ? 'warning.main' : 'primary.main';
    const badgeColor = isConverting ? 'warning' : 'primary';

    return (
        <Badge
            badgeContent={`${Math.round(progress)}%`}
            color={badgeColor}
            showZero
            overlap="circular"
            anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'right',
            }}
            sx={{
                '& .MuiBadge-badge': {
                    fontSize: '0.625rem',
                    height: 14,
                    minWidth: 14,
                    padding: '0 3px',
                    lineHeight: 1,
                    borderRadius: '7px',
                    pointerEvents: 'none',
                },
            }}
        >
            <Box
                sx={{
                    position: 'relative',
                    display: 'inline-flex',
                    width: 24,
                    height: 24,
                }}
            >
                <FactCheckIcon
                    sx={{
                        color: 'grey.400',
                    }}
                />
                <FactCheckIcon
                    data-testid="validation-progress-fill"
                    sx={{
                        position: 'absolute',
                        inset: 0,
                        color: activeColor,
                        clipPath: `inset(${100 - progress}% 0 0 0)`,
                        transition: 'clip-path 0.3s ease',
                    }}
                />
            </Box>
        </Badge>
    );
};

export default ValidationProgressIcon;
