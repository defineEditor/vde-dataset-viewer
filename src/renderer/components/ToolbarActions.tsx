import React, { useCallback, useContext } from 'react';
import { Tooltip, IconButton, Stack } from '@mui/material';
import ZoomInMapIcon from '@mui/icons-material/ZoomInMap';
import Brightness4Icon from '@mui/icons-material/Brightness4';
import Brightness6Icon from '@mui/icons-material/Brightness6';
import Brightness7Icon from '@mui/icons-material/Brightness7';
import ViewCompact from '@mui/icons-material/ViewCompact';
import ViewCozy from '@mui/icons-material/ViewCozy';
import SaveIcon from '@mui/icons-material/Save';
import PaletteIcon from '@mui/icons-material/Palette';
import store from '@redux/store';
import { setZoomLevel } from '@redux/slices/ui';
import {
    setSettings,
    toggleColorMode,
    toggleCompactMode,
} from '@redux/slices/settings';
import { useAppDispatch, useAppSelector } from '@redux/hooks';
import { dehydrateState } from '@redux/stateUtils';
import AppContext from '@utils/AppContext';
import { themePalettes } from '@/misc/constants';
import { ThemePalette } from '@interfaces/theme';

const styles = {
    main: {
        width: 'auto',
        justifyContent: 'flex-start',
        pr: 1,
    },
    iconColor: {
        color: 'grey.600',
    },
};

const ToolbarActions: React.FC = () => {
    const dispatch = useAppDispatch();
    const { apiService } = useContext(AppContext);
    const isDevelopment = apiService?.isDevelopment?.() ?? false;
    const currentZoomLevel = useAppSelector((state) => state.ui.zoomLevel);
    const colorMode = useAppSelector((state) => state.settings.other.colorMode);
    const themePalette = useAppSelector(
        (state) => state.settings.other.themePalette,
    );
    const compactMode = useAppSelector(
        (state) => state.settings.other.compactMode,
    );

    const themeKeys = Object.keys(themePalettes) as ThemePalette[];
    const currentThemeIndex = themeKeys.indexOf(themePalette);
    const nextTheme =
        themeKeys[(currentThemeIndex + 1) % themeKeys.length] ?? themeKeys[0];

    const handleSave = useCallback(() => {
        const state = dehydrateState(store.getState());
        apiService.saveLocalStore({ reduxStore: state });
    }, [apiService]);

    const handleNextTheme = useCallback(() => {
        dispatch(setSettings({ other: { themePalette: nextTheme } }));
    }, [dispatch, nextTheme]);

    const handleToggleCompactMode = useCallback(() => {
        dispatch(toggleCompactMode());
    }, [dispatch]);

    const handleResetZoom = useCallback(() => {
        dispatch(setZoomLevel(0));
    }, [dispatch]);

    const handleToggleTheme = useCallback(() => {
        dispatch(toggleColorMode());
    }, [dispatch]);

    return (
        <Stack sx={styles.main} direction="row" spacing={1}>
            {isDevelopment && (
                <>
                    <Tooltip title="Save" enterDelay={1000} placement="left">
                        <IconButton onClick={handleSave}>
                            <SaveIcon sx={styles.iconColor} />
                        </IconButton>
                    </Tooltip>
                    <Tooltip
                        title={`Switch theme to ${themePalettes[nextTheme]}`}
                        enterDelay={1000}
                        placement="left"
                    >
                        <IconButton onClick={handleNextTheme}>
                            <PaletteIcon sx={styles.iconColor} />
                        </IconButton>
                    </Tooltip>
                </>
            )}
            {currentZoomLevel !== 0 && (
                <Tooltip title="Reset Zoom" enterDelay={1000}>
                    <IconButton
                        onClick={handleResetZoom}
                        id="resetZoom"
                        size="small"
                    >
                        <ZoomInMapIcon
                            sx={{
                                color: 'primary.main',
                            }}
                        />
                    </IconButton>
                </Tooltip>
            )}
            <Tooltip
                title="Toggle compact mode"
                enterDelay={1000}
                placement="left"
            >
                <IconButton onClick={handleToggleCompactMode}>
                    {compactMode ? (
                        <ViewCozy sx={styles.iconColor} />
                    ) : (
                        <ViewCompact sx={styles.iconColor} />
                    )}
                </IconButton>
            </Tooltip>
            <Tooltip
                title={`Change color mode to ${colorMode === 'dark' ? 'light' : colorMode === 'light' ? 'system' : 'dark'}`}
                enterDelay={1000}
                placement="left"
            >
                <IconButton onClick={handleToggleTheme}>
                    {colorMode === 'dark' ? (
                        <Brightness4Icon sx={styles.iconColor} />
                    ) : colorMode === 'system' ? (
                        <Brightness6Icon sx={styles.iconColor} />
                    ) : (
                        <Brightness7Icon sx={styles.iconColor} />
                    )}
                </IconButton>
            </Tooltip>
        </Stack>
    );
};

export default ToolbarActions;
