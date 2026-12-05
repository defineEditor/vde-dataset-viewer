import React, { useState, useContext, useEffect, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@redux/hooks';
import { openSnackbar, setDefineFileId } from '@redux/slices/ui';
import { addRecentDefine } from '@redux/slices/data';
import AppContext from '@utils/AppContext';
import { IRecentDefineFile } from '@interfaces/common';
import {
    TextField,
    List,
    ListItem,
    ListItemButton,
    ListItemText,
    Drawer,
    Stack,
    Tooltip,
    Typography,
} from '@mui/material';

const styles = {
    drawer: {
        zIndex: 9001,
    },
    paper: {
        minWidth: '400px',
        maxWidth: '500px',
    },
    filter: {
        m: 0,
    },
    item: {
        p: 0,
    },
    header: {
        px: 2,
        py: 1,
        fontWeight: 'bold',
        color: 'grey.700',
        overflowX: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
    empty: {
        px: 2,
        py: 1,
        color: 'grey.600',
    },
    filterInput: {
        py: 1,
    },
    folderText: {
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
};

const DefineHistorySidebar: React.FC<{
    open: boolean;
    onClose: () => void;
}> = ({ open, onClose }) => {
    const dispatch = useAppDispatch();
    const { apiService } = useContext(AppContext);
    const [filterText, setFilterText] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);

    const recentDefineFiles = useAppSelector(
        (state) => state.data.recentDefineFiles,
    );
    const currentFileId = useAppSelector(
        (state) => state.ui.define.currentFileId,
    );

    const currentPath =
        apiService
            .getOpenedDefineFiles?.()
            .find((file) => file.fileId === currentFileId)?.fullPath || '';

    useEffect(() => {
        if (open) {
            setFilterText('');
        }
    }, [open]);

    const filteredFiles: IRecentDefineFile[] = useMemo(() => {
        const text = filterText.toLowerCase();
        if (!text) {
            return recentDefineFiles;
        }
        return recentDefineFiles.filter(
            (file) =>
                file.filename.toLowerCase().includes(text) ||
                file.fullPath.toLowerCase().includes(text),
        );
    }, [recentDefineFiles, filterText]);

    useEffect(() => {
        const currentIndex = filteredFiles.findIndex(
            (file) => file.fullPath === currentPath,
        );
        if (filterText === '' && currentIndex >= 0) {
            setSelectedIndex(currentIndex);
        } else {
            setSelectedIndex(filteredFiles.length > 0 ? 0 : -1);
        }
        // Reset only when the list or open state changes
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filteredFiles, open]);

    const handleOpenFile = async (file: IRecentDefineFile) => {
        onClose();
        setFilterText('');
        if (file.fullPath === currentPath && currentFileId) {
            return;
        }
        try {
            const fileInfo = await apiService.openDefineXml(file.fullPath);
            if (fileInfo === null) {
                return;
            }
            if (fileInfo.fullPath) {
                dispatch(
                    addRecentDefine({
                        filename: fileInfo.filename,
                        fullPath: fileInfo.fullPath,
                        folder: fileInfo.folder || '',
                    }),
                );
            }
            dispatch(
                openSnackbar({
                    type: 'info',
                    message: `Loaded ${fileInfo.filename}`,
                }),
            );
            dispatch(setDefineFileId(fileInfo.fileId));
        } catch (error) {
            dispatch(
                openSnackbar({
                    type: 'error',
                    message:
                        error instanceof Error
                            ? error.message
                            : `Failed to open ${file.filename}`,
                }),
            );
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (filteredFiles.length === 0) return;

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                setSelectedIndex((prev) =>
                    prev < filteredFiles.length - 1 ? prev + 1 : 0,
                );
                break;
            case 'ArrowUp':
                e.preventDefault();
                setSelectedIndex((prev) =>
                    prev > 0 ? prev - 1 : filteredFiles.length - 1,
                );
                break;
            case 'Enter':
                if (
                    selectedIndex >= 0 &&
                    selectedIndex < filteredFiles.length
                ) {
                    handleOpenFile(filteredFiles[selectedIndex]);
                }
                break;
            default:
                break;
        }
    };

    return (
        <Drawer
            open={open}
            onClose={onClose}
            sx={styles.drawer}
            slotProps={{ paper: { sx: styles.paper } }}
            anchor="left"
        >
            <Stack direction="column">
                <TextField
                    autoFocus
                    variant="filled"
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Filter by name or path"
                    sx={styles.filter}
                    slotProps={{ input: { sx: styles.filterInput } }}
                />
                <Typography variant="body2" sx={styles.header}>
                    Recent Define-XML Files
                </Typography>
                <List>
                    {filteredFiles.length === 0 && (
                        <Typography variant="body2" sx={styles.empty}>
                            {recentDefineFiles.length === 0
                                ? 'No recent Define-XML files'
                                : 'No matching Define-XML files'}
                        </Typography>
                    )}
                    {filteredFiles.map((file, index) => (
                        <ListItem key={file.fullPath} sx={styles.item}>
                            <Tooltip title={file.fullPath} placement="right">
                                <ListItemButton
                                    onClick={() => handleOpenFile(file)}
                                    onMouseEnter={() => setSelectedIndex(index)}
                                    selected={index === selectedIndex}
                                >
                                    <ListItemText
                                        primary={file.filename}
                                        secondary={file.folder}
                                        slotProps={{
                                            primary: {
                                                sx: {
                                                    fontWeight:
                                                        file.fullPath ===
                                                        currentPath
                                                            ? 'bold'
                                                            : 'normal',
                                                },
                                            },
                                            secondary: {
                                                sx: styles.folderText,
                                            },
                                        }}
                                    />
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                    ))}
                </List>
            </Stack>
        </Drawer>
    );
};

export default DefineHistorySidebar;
