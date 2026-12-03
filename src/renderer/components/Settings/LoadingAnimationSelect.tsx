import React, { useState } from 'react';
import { TextField, MenuItem, MenuItemProps, Tooltip } from '@mui/material';
import { ISettings } from '@interfaces/common';
import { styles } from '@components/Settings/styles';
import { AnimationPreview } from '@components/Loading/AnimationPreview';

type LoadingAnimationOption = ISettings['other']['loadingAnimation'];

const LOADING_ANIMATION_OPTIONS: Array<{
    value: LoadingAnimationOption;
    label: string;
}> = [
    { value: 'santa', label: 'Santa' },
    { value: 'cat', label: 'Cat' },
    { value: 'dog', label: 'Dog' },
    { value: 'normal', label: 'Normal' },
    { value: 'random', label: 'Random' },
];

const previewTooltipSlotProps = {
    tooltip: {
        sx: {
            backgroundColor: 'background.paper',
            color: 'text.primary',
            border: 1,
            borderColor: 'divider',
            boxShadow: 4,
            p: 1.5,
            maxWidth: 'none',
        },
    },
    arrow: {
        sx: {
            color: 'background.paper',
            '&::before': {
                border: 1,
                borderColor: 'divider',
            },
        },
    },
};

const AnimationMenuItem = React.forwardRef<
    HTMLLIElement,
    MenuItemProps & {
        animation: LoadingAnimationOption;
        open: boolean;
        onPreviewChange: (animation: LoadingAnimationOption | null) => void;
    }
>(
    (
        {
            animation,
            open,
            onPreviewChange,
            onMouseEnter,
            onMouseLeave,
            onFocus,
            ...props
        },
        ref,
    ) => {
        if (animation === 'random')
            return (
                <MenuItem ref={ref} {...props}>
                    Random
                </MenuItem>
            );
        return (
            <Tooltip
                title={<AnimationPreview animation={animation} />}
                placement="right"
                arrow
                open={open}
                describeChild
                disableInteractive
                slotProps={previewTooltipSlotProps}
            >
                <MenuItem
                    ref={ref}
                    {...props}
                    onMouseEnter={(event) => {
                        onPreviewChange(animation);
                        onMouseEnter?.(event);
                    }}
                    onMouseLeave={(event) => {
                        onPreviewChange(null);
                        onMouseLeave?.(event);
                    }}
                    onFocus={(event) => {
                        onPreviewChange(animation);
                        onFocus?.(event);
                    }}
                />
            </Tooltip>
        );
    },
);

AnimationMenuItem.displayName = 'AnimationMenuItem';

interface LoadingAnimationSelectProps {
    value: LoadingAnimationOption;
    onChange: (
        event: React.ChangeEvent<
            HTMLInputElement | { name?: string; value: unknown }
        >,
    ) => void;
}

export const LoadingAnimationSelect: React.FC<LoadingAnimationSelectProps> = ({
    value,
    onChange,
}) => {
    const [previewAnimation, setPreviewAnimation] =
        useState<LoadingAnimationOption | null>(null);

    return (
        <TextField
            label="Loading Animation"
            helperText="A loading animation to be displayed when data is being loaded"
            name="other.loadingAnimation"
            value={value}
            select
            onChange={(event) =>
                onChange(event as React.ChangeEvent<HTMLInputElement>)
            }
            slotProps={{
                select: {
                    onClose: () => setPreviewAnimation(null),
                },
            }}
            sx={styles.inputField}
        >
            {LOADING_ANIMATION_OPTIONS.map((option) => (
                <AnimationMenuItem
                    key={option.value}
                    value={option.value}
                    animation={option.value}
                    open={previewAnimation === option.value}
                    onPreviewChange={(next) =>
                        setPreviewAnimation((prev) => {
                            if (next === null && prev !== option.value) {
                                return prev;
                            }
                            return next;
                        })
                    }
                >
                    {option.label}
                </AnimationMenuItem>
            ))}
        </TextField>
    );
};

export default LoadingAnimationSelect;
