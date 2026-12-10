import React, { useContext, useCallback } from 'react';
import {
    TextField,
    Stack,
    Typography,
    MenuItem,
    FormControlLabel,
    Checkbox,
    Switch,
    Alert,
    Box,
    Tooltip,
} from '@mui/material';
import { ISettings } from '@interfaces/common';
import HelpOutlineIcon from '@mui/icons-material/HelpOutlined';
import FontDownloadIcon from '@mui/icons-material/FontDownload';
import LooksOneIcon from '@mui/icons-material/LooksOne';
import AccessTimeIcon from '@mui/icons-material/HourglassFull';
import ExposureIcon from '@mui/icons-material/Exposure';
import AppContext from '@utils/AppContext';
import { useAppDispatch } from '@redux/hooks';
import { openSnackbar } from '@redux/slices/ui';
import SettingsFileSelector from '@components/Settings/SettingsFileSelector';
import { styles } from '@components/Settings/styles';

interface ViewerProps {
    settings: ISettings;
    onSettingChange: (
        event: React.ChangeEvent<
            HTMLInputElement | { name?: string; value: unknown }
        >,
    ) => void;
    isDevelopment?: boolean;
}

export const Viewer: React.FC<ViewerProps> = ({
    settings,
    onSettingChange,
    isDevelopment = false,
}) => {
    const { apiService } = useContext(AppContext);
    const dispatch = useAppDispatch();

    const handleSelectStylesheet = useCallback(
        (
            destinationPath: string,
            _type: 'folder' | 'file',
            name: string,
            onChange: (
                event: React.ChangeEvent<
                    HTMLInputElement | { name?: string; value: unknown }
                >,
            ) => void,
            reset?: boolean,
        ) => {
            if (reset) {
                onChange({
                    target: {
                        name,
                        value: '',
                    },
                } as unknown as React.ChangeEvent<HTMLInputElement>);
                return;
            }

            const selectStylesheet = async () => {
                const fileInfo = await apiService.openFileDialog({
                    initialFolder: destinationPath,
                    filters: [
                        {
                            name: 'XSLT Stylesheets',
                            extensions: ['xsl', 'xslt'],
                        },
                        { name: 'All Files', extensions: ['*'] },
                    ],
                });

                if (fileInfo === null) {
                    dispatch(
                        openSnackbar({
                            message: 'Error while selecting stylesheet file',
                            type: 'error',
                        }),
                    );
                } else if (fileInfo.length > 0) {
                    onChange({
                        target: {
                            name,
                            value: fileInfo[0].fullPath.trim(),
                        },
                    } as unknown as React.ChangeEvent<HTMLInputElement>);
                }
            };

            selectStylesheet();
        },
        [apiService, dispatch],
    );

    return (
        <Stack spacing={2}>
            <Typography variant="h6">Table Loading Settings</Typography>
            <TextField
                label="Page Size"
                name="viewer.pageSize"
                value={settings.viewer.pageSize}
                type="number"
                helperText="Number of rows visible at once, large values may cause performance issues"
                select
                onChange={(event) =>
                    onSettingChange(
                        event as React.ChangeEvent<HTMLInputElement>,
                    )
                }
                fullWidth
                sx={styles.inputField}
            >
                <MenuItem value="1000">1000</MenuItem>
                <MenuItem value="10000">10000</MenuItem>
                <MenuItem value="20000">20000</MenuItem>
                <MenuItem value="50000">50000</MenuItem>
                <MenuItem value="100000">100000</MenuItem>
            </TextField>
            <TextField
                label="Number of Rows Used for Width Estimation"
                name="viewer.estimateWidthRows"
                helperText="When table is loaded, this many rows are used to estimate column width"
                type="number"
                value={settings.viewer.estimateWidthRows}
                onChange={onSettingChange}
                sx={styles.inputField}
                slotProps={{ htmlInput: { min: 1 } }}
            />
            <TextField
                label="Max Column Width"
                helperText="Maximum width in characters used for column width estimation"
                name="viewer.maxColWidth"
                type="number"
                value={settings.viewer.maxColWidth}
                onChange={onSettingChange}
                sx={styles.inputField}
                slotProps={{ htmlInput: { min: 1 } }}
            />
            <Typography variant="h6">Value Representation Settings</Typography>
            <Stack spacing={0}>
                <FormControlLabel
                    control={
                        <Checkbox
                            checked={settings.viewer.dynamicRowHeight}
                            onChange={onSettingChange}
                            name="viewer.dynamicRowHeight"
                        />
                    }
                    label="Wrap Values"
                />
                <Typography variant="caption" sx={styles.helperText}>
                    When selected, long cell values are wrapped
                </Typography>
            </Stack>
            <Stack spacing={0}>
                {settings.viewer.dynamicRowHeight && (
                    <Alert severity="warning" sx={styles.alert}>
                        Warning: Value wrapping functionality is currently
                        unstable and may cause errors when scrolling with
                        scrollbar
                    </Alert>
                )}
                <FormControlLabel
                    control={
                        <Checkbox
                            checked={settings.viewer.applyDateFormat}
                            onChange={onSettingChange}
                            name="viewer.applyDateFormat"
                        />
                    }
                    label="Apply Date Format"
                />
                <Typography variant="caption" sx={styles.helperText}>
                    For XPT/SAS7BDAT files, apply datetime/date/time format if
                    assigned to a column. The list of formats is taken from
                    Settings -&gt; Converter.
                </Typography>
            </Stack>
            <TextField
                label="Date Format"
                name="viewer.dateFormat"
                value={settings.viewer.dateFormat}
                helperText="Format used to show date/datetime values"
                select
                onChange={(event) =>
                    onSettingChange(
                        event as React.ChangeEvent<HTMLInputElement>,
                    )
                }
                sx={styles.inputField}
            >
                <MenuItem value="ISO8601">ISO8601 (1992-01-01)</MenuItem>
                <MenuItem value="DDMONYEAR">DYMONYEAR (01JAN1992)</MenuItem>
            </TextField>
            <Stack spacing={0}>
                <FormControlLabel
                    control={
                        <Checkbox
                            checked={settings.viewer.roundNumbers}
                            onChange={onSettingChange}
                            name="viewer.roundNumbers"
                        />
                    }
                    label="Round Numbers"
                />
                <Typography variant="caption" sx={styles.helperText}>
                    When selected, float, double and decimal numbers will be
                    rounded
                </Typography>
            </Stack>
            <TextField
                label="Max Precision"
                helperText="Precision used when number rounding is enabled"
                name="viewer.maxPrecision"
                type="number"
                disabled={!settings.viewer.roundNumbers}
                value={settings.viewer.maxPrecision}
                onChange={onSettingChange}
                sx={styles.inputField}
                slotProps={{ htmlInput: { min: 1, max: 32 } }}
            />
            <Typography variant="h6">Miscellaneous</Typography>
            <TextField
                label="Copied Values Format"
                helperText="A format used when selected cells are copied into a buffer (Ctrl+C)"
                name="viewer.copyFormat"
                value={settings.viewer.copyFormat}
                select
                onChange={(event) =>
                    onSettingChange(
                        event as React.ChangeEvent<HTMLInputElement>,
                    )
                }
                sx={styles.inputField}
            >
                <MenuItem value="tab">Tab-delimited</MenuItem>
                <MenuItem value="csv">CSV</MenuItem>
                <MenuItem value="json">JSON</MenuItem>
            </TextField>
            <Stack spacing={0}>
                <FormControlLabel
                    control={
                        <Checkbox
                            checked={settings.viewer.showTypeIcons}
                            onChange={onSettingChange}
                            name="viewer.showTypeIcons"
                        />
                    }
                    label={
                        <Stack direction="row" sx={styles.rowAlignCenter}>
                            <Box>Show Type Icons</Box>
                            <Tooltip
                                title={
                                    <Stack>
                                        <Box>
                                            <LooksOneIcon
                                                sx={styles.typeIcon}
                                            />
                                            numeric
                                        </Box>
                                        <Box>
                                            <FontDownloadIcon
                                                sx={styles.typeIcon}
                                            />
                                            text
                                        </Box>
                                        <Box>
                                            <AccessTimeIcon
                                                sx={styles.typeIcon}
                                            />
                                            date
                                        </Box>
                                        <Box>
                                            <ExposureIcon
                                                sx={styles.typeIcon}
                                            />
                                            boolean
                                        </Box>
                                    </Stack>
                                }
                                sx={styles.helperIcon}
                            >
                                <HelpOutlineIcon />
                            </Tooltip>
                        </Stack>
                    }
                />
                <Typography variant="caption" sx={styles.helperText}>
                    When enabled, type icons are shown in the header of the
                    table
                </Typography>
            </Stack>
            <Stack spacing={0}>
                <FormControlLabel
                    control={
                        <Checkbox
                            checked={settings.viewer.showLabels}
                            onChange={onSettingChange}
                            name="viewer.showLabels"
                        />
                    }
                    label="Show Labels"
                />
                <Typography variant="caption" sx={styles.helperText}>
                    When enabled, column labels are shown in the header of the
                    table instead of names
                </Typography>
            </Stack>
            <Stack spacing={0}>
                <FormControlLabel
                    control={
                        <Checkbox
                            checked={settings.viewer.showColumnTooltips}
                            onChange={onSettingChange}
                            name="viewer.showColumnTooltips"
                        />
                    }
                    label="Show Column Tooltips"
                />
                <Typography variant="caption" sx={styles.helperText}>
                    When enabled, column tooltips are shown when hovering over
                    column headers, displaying basic column information
                </Typography>
            </Stack>
            <Stack spacing={0}>
                <FormControlLabel
                    control={
                        <Checkbox
                            checked={settings.viewer.copyWithHeaders}
                            onChange={onSettingChange}
                            name="viewer.copyWithHeaders"
                        />
                    }
                    label="Copy with Headers by Default"
                />
                <Typography variant="caption" sx={styles.helperText}>
                    When enabled, selected values are copied with headers by
                    default (inverts Ctrl + C and Ctrl + Alt + C behavior)
                </Typography>
            </Stack>
            <Stack spacing={0}>
                <FormControlLabel
                    control={
                        <Checkbox
                            checked={settings.viewer.autoReload}
                            onChange={onSettingChange}
                            name="viewer.autoReload"
                        />
                    }
                    label="Auto Reload"
                />
                <Typography variant="caption" sx={styles.helperText}>
                    When enabled, the table will automatically reload when
                    changes are detected
                </Typography>
            </Stack>
            <Typography variant="h6">Define-XML</Typography>
            <Stack spacing={0}>
                <FormControlLabel
                    control={
                        <Switch
                            checked={settings.define.useCustomStylesheet}
                            onChange={onSettingChange}
                            name="define.useCustomStylesheet"
                        />
                    }
                    label="Use custom stylesheet for HTML rendering"
                />
                <Typography variant="caption" sx={styles.helperText}>
                    When enabled, the selected XSLT stylesheet will be used when
                    saving Define-XML as HTML
                </Typography>
            </Stack>
            <SettingsFileSelector
                name="define.customStylesheetPath"
                label="Custom Stylesheet Path"
                helperText="Path to custom XSLT stylesheet (.xslt) for HTML rendering"
                type="file"
                value={
                    settings.define.useCustomStylesheet
                        ? settings.define.customStylesheetPath
                        : 'Standard industry stylesheet developed by Lex Jansen'
                }
                disabled={!settings.define.useCustomStylesheet}
                onSelectDestination={handleSelectStylesheet}
                onChange={onSettingChange}
            />
            {(isDevelopment ||
                settings.viewer.estimateWidthRows === 31415926 ||
                settings.viewer.debug) && (
                <>
                    <Typography variant="h6">Developer Settings</Typography>
                    <Stack spacing={0}>
                        <FormControlLabel
                            control={
                                <Checkbox
                                    checked={settings.viewer.debug}
                                    onChange={onSettingChange}
                                    name="viewer.debug"
                                />
                            }
                            label="Enable Debug Mode"
                        />
                        <Typography variant="caption" sx={styles.helperText}>
                            When enabled, debug mode is active with more
                            messages
                        </Typography>
                    </Stack>
                </>
            )}
        </Stack>
    );
};
