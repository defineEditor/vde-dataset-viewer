import React from 'react';
import {
    TextField,
    Stack,
    Typography,
    MenuItem,
    FormControlLabel,
    Checkbox,
} from '@mui/material';
import { ISettings } from '@interfaces/common';
import { styles } from '@components/Settings/styles';
import { LoadingAnimationSelect } from '@components/Settings/LoadingAnimationSelect';
import { themePalettes } from '@/misc/constants';

interface OtherProps {
    settings: ISettings;
    onSettingChange: (
        event: React.ChangeEvent<
            HTMLInputElement | { name?: string; value: unknown }
        >,
    ) => void;
}

export const Other: React.FC<OtherProps> = ({ settings, onSettingChange }) => (
    <Stack spacing={2}>
        <Typography variant="h6">Appearance</Typography>
        <TextField
            label="Color mode"
            helperText="Select the light or dark mode, or follow the system setting"
            name="other.colorMode"
            value={settings.other.colorMode}
            select
            onChange={(event) =>
                onSettingChange(event as React.ChangeEvent<HTMLInputElement>)
            }
            sx={styles.inputField}
        >
            <MenuItem value="system">System</MenuItem>
            <MenuItem value="light">Light</MenuItem>
            <MenuItem value="dark">Dark</MenuItem>
        </TextField>
        <TextField
            label="Theme palette"
            helperText="Choose the palette family applied to the current color mode"
            name="other.themePalette"
            value={settings.other.themePalette}
            select
            onChange={(event) =>
                onSettingChange(event as React.ChangeEvent<HTMLInputElement>)
            }
            sx={styles.inputField}
        >
            {Object.entries(themePalettes).map(([value, label]) => (
                <MenuItem key={value} value={value}>
                    {label}
                </MenuItem>
            ))}
        </TextField>
        <Stack spacing={0}>
            <FormControlLabel
                control={
                    <Checkbox
                        checked={settings.other.compactMode}
                        onChange={onSettingChange}
                        name="other.compactMode"
                    />
                }
                label="Compact mode"
            />
            <Typography variant="caption" sx={styles.helperText}>
                Use a compact layout to show more information on the screen.
            </Typography>
        </Stack>
        <Typography variant="h6">Miscellaneous Settings</Typography>
        <TextField
            label="Input encoding"
            helperText={
                settings.other.inEncoding === 'default'
                    ? 'Encoding used when reading files'
                    : 'Be sure the correct encoding is specified, in most situations you should use UTF8'
            }
            name="other.inEncoding"
            color={settings.other.inEncoding !== 'utf8' ? 'warning' : 'primary'}
            value={settings.other.inEncoding}
            select
            onChange={(event) =>
                onSettingChange(event as React.ChangeEvent<HTMLInputElement>)
            }
            sx={styles.inputField}
        >
            <MenuItem value="default">Default</MenuItem>
            <MenuItem value="utf8">UTF8</MenuItem>
            <MenuItem value="utf16le">UTF16LE</MenuItem>
            <MenuItem value="base64">Base64</MenuItem>
            <MenuItem value="ucs2">UCS2</MenuItem>
            <MenuItem value="latin1">Latin1</MenuItem>
            <MenuItem value="ascii">ASCII</MenuItem>
        </TextField>
        <Stack spacing={0}>
            <FormControlLabel
                control={
                    <Checkbox
                        checked={settings.other.checkForUpdates}
                        onChange={onSettingChange}
                        name="other.checkForUpdates"
                    />
                }
                label="Check for updates on startup"
            />
            <Typography variant="caption" sx={styles.helperText}>
                Check for new versions of the application on startup.
            </Typography>
            <FormControlLabel
                control={
                    <Checkbox
                        checked={settings.other.createLockFile}
                        onChange={onSettingChange}
                        name="other.createLockFile"
                    />
                }
                label="Create Lock File"
            />
            <Typography variant="caption" sx={styles.helperText}>
                Create a lock file to indicate when a dataset is open.
            </Typography>
            <TextField
                label="Lock File Path Filter"
                helperText="Lock files are created for paths matching this regex. Keep blank to create lock files for all paths."
                name="other.lockFilePathFilter"
                type="text"
                value={settings.other.lockFilePathFilter}
                error={(() => {
                    if (!settings.other.createLockFile) {
                        return false;
                    }
                    try {
                        RegExp(settings.other.lockFilePathFilter);
                        return false;
                    } catch {
                        return true;
                    }
                })()}
                disabled={!settings.other.createLockFile}
                onChange={onSettingChange}
                sx={styles.lockFilePathFilter}
            />
            <FormControlLabel
                control={
                    <Checkbox
                        checked={settings.other.useReadStatForXptV5}
                        onChange={onSettingChange}
                        name="other.useReadStatForXptV5"
                    />
                }
                label="Use ReadStat for XPTv5"
                sx={{ mt: 1 }}
            />
            <Typography variant="caption" sx={styles.helperText}>
                Use ReadStat for all XPT files instead of xport-js for XPT v5.
            </Typography>
        </Stack>
        <Typography variant="h6">Animations</Typography>
        <LoadingAnimationSelect
            value={settings.other.loadingAnimation}
            onChange={onSettingChange}
        />
        <Stack spacing={0}>
            <FormControlLabel
                control={
                    <Checkbox
                        checked={settings.other.dragoverAnimation}
                        onChange={onSettingChange}
                        name="other.dragoverAnimation"
                    />
                }
                label="File dragging animation"
            />
            <Typography variant="caption" sx={styles.helperText}>
                Show an animation when dragging files over the application
                window.
            </Typography>
            <FormControlLabel
                control={
                    <Checkbox
                        checked={settings.other.disableUiAnimation}
                        onChange={onSettingChange}
                        name="other.disableUiAnimation"
                    />
                }
                label="Disable UI Animation"
            />
            <Typography variant="caption" sx={styles.helperText}>
                Disable all UI animations, such as menu or modal transitions and
                button. Can improve experience on a remote desktop or low
                performance machines.
            </Typography>
        </Stack>
    </Stack>
);
