import React, { useState, useContext, useEffect, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@redux/hooks';
import { openDataset, closeDataset } from '@redux/slices/ui';
import AppContext from '@utils/AppContext';
import handleOpenDatasetFile from '@utils/handleOpenDataset';
import getFolderName from '@utils/getFolderName';
import { FileInfo } from '@interfaces/common';
import {
    TextField,
    List,
    ListItem,
    ListItemButton,
    ListItemText,
    IconButton,
    Drawer,
    Stack,
    Tooltip,
    Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';

const styles = {
    drawer: {
        zIndex: 9001,
    },
    paper: {
        minWidth: '400px',
    },
    filter: {
        m: 0,
    },
    item: {
        p: 0,
    },
    type: {
        display: 'inline-block',
        backgroundColor: 'primary.main',
        fontFamily: 'monospace',
        fontWeight: '500',
        color: 'grey.300',
        borderRadius: 8,
        height: 20,
        pl: 1,
        pr: 1,
        mb: 1,
    },
    folder: {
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
    actionIcon: {
        fontSize: '24px',
    },
};

const DatasetSidebar: React.FC<{
    open: boolean;
    onClose: () => void;
}> = ({ open, onClose }) => {
    const dispatch = useAppDispatch();
    const { apiService } = useContext(AppContext);
    const [filterText, setFilterText] = useState('');
    const [folderFiles, setFolderFiles] = useState<FileInfo[]>([]);
    // Used to force re-reading of opened files after a dataset is closed
    const [version, setVersion] = useState(0);

    const loadedRecords = useAppSelector((state) => state.data.loadedRecords);
    const currentFileId = useAppSelector((state) => state.ui.currentFileId);

    const [selectedIndex, setSelectedIndex] = useState(0);

    const currentFile = apiService
        .getOpenedFiles()
        .find((file) => file.fileId === currentFileId);
    // Sidebar works only for locally opened datasets
    const isLocal = currentFile?.mode === 'local';
    const currentPath = isLocal ? currentFile.path : '';
    const folderPath = currentPath ? getFolderName(currentPath) : '';
    const folderLabel = folderPath
        ? folderPath.split(window.electron.isWindows ? '\\' : '/').at(-1) ||
          folderPath
        : '';

    // Datasets which are opened in the current window, by path
    const openedByPath = useMemo(() => {
        const map = new Map<string, string>();
        apiService
            .getOpenedFiles()
            .filter(
                (file) =>
                    file.mode === 'local' &&
                    !file.compareId &&
                    Object.prototype.hasOwnProperty.call(
                        loadedRecords,
                        file.fileId,
                    ),
            )
            .forEach((file) => map.set(file.path, file.fileId));
        return map;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [apiService, loadedRecords, currentFileId, version]);

    // Load datasets located in the same folder as the current dataset
    useEffect(() => {
        if (!open || !folderPath) {
            return undefined;
        }
        let cancelled = false;
        const loadFolderFiles = async () => {
            let files: FileInfo[] = [];
            try {
                files = await apiService.getFolderFiles(folderPath);
            } catch (error) {
                files = [];
            }
            if (!cancelled) {
                setFolderFiles(files);
            }
        };
        loadFolderFiles();
        return () => {
            cancelled = true;
        };
    }, [apiService, open, folderPath]);

    const filteredFiles = folderFiles.filter((file) =>
        file.filename.toLowerCase().includes(filterText.toLowerCase()),
    );

    // When sidebar is open, set the current file as selected
    useEffect(() => {
        if (open) {
            setFilterText('');
        }
    }, [open]);

    useEffect(() => {
        const currentIndex = filteredFiles.findIndex(
            (file) => file.fullPath === currentPath,
        );
        if (filterText === '' && currentIndex >= 0) {
            setSelectedIndex(currentIndex);
        } else {
            setSelectedIndex(filteredFiles.length > 0 ? 0 : -1);
        }
        // Reset only when the list or filter changes
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filteredFiles.length, filterText, folderFiles, open]);

    const handleOpenDataset = (file: FileInfo) => {
        onClose();
        setFilterText('');
        if (file.fullPath === currentPath) {
            return;
        }
        const openedFileId = openedByPath.get(file.fullPath);
        if (openedFileId) {
            dispatch(openDataset({ fileId: openedFileId, currentFileId }));
        } else {
            handleOpenDatasetFile(
                file.fullPath,
                currentFileId,
                dispatch,
                apiService,
            );
        }
    };

    const handleCloseDataset = (
        event: React.MouseEvent<HTMLElement>,
        fileId: string,
    ) => {
        event.stopPropagation();
        dispatch(
            closeDataset({
                fileId,
            }),
        );
        apiService.close(fileId);
        setVersion((prev) => prev + 1);
    };

    const handleOpenInNewWindow = (
        event: React.MouseEvent<HTMLElement>,
        file: FileInfo,
    ) => {
        event.stopPropagation();
        // Close the dataset in the current window if it is opened there
        const openedFileId = openedByPath.get(file.fullPath);
        if (openedFileId) {
            handleCloseDataset(event, openedFileId);
        }
        // If Shift key is pressed, resize the current window to the left half of the screen and the new window to the right half
        // If Ctrl key is pressed, resize the current window to the top half of the screen and the new window to the bottom half
        if (event.shiftKey) {
            apiService.openInNewWindow(file.fullPath, 'right');
            apiService.resizeWindow('left');
        } else if (event.ctrlKey) {
            apiService.openInNewWindow(file.fullPath, 'bottom');
            apiService.resizeWindow('top');
        } else {
            apiService.openInNewWindow(file.fullPath);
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
                    handleOpenDataset(filteredFiles[selectedIndex]);
                }
                break;
            default:
                break;
        }
    };

    // Not available for remote datasets
    if (!isLocal) {
        return null;
    }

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
                    placeholder="Filter by name"
                    sx={styles.filter}
                    slotProps={{ input: { sx: styles.filterInput } }}
                />
                <Tooltip title={folderPath} placement="right">
                    <Typography variant="body2" sx={styles.folder}>
                        {folderLabel}
                    </Typography>
                </Tooltip>
                <List>
                    {filteredFiles.length === 0 && (
                        <Typography variant="body2" sx={styles.empty}>
                            No datasets found
                        </Typography>
                    )}
                    {filteredFiles.map((file, index) => {
                        const openedFileId = openedByPath.get(file.fullPath);
                        return (
                            <ListItem
                                key={file.fullPath}
                                sx={styles.item}
                                secondaryAction={
                                    <Stack direction="row" spacing={1}>
                                        {openedFileId && (
                                            <IconButton
                                                aria-label="Close dataset"
                                                onClick={(event) =>
                                                    handleCloseDataset(
                                                        event,
                                                        openedFileId,
                                                    )
                                                }
                                            >
                                                <CloseIcon
                                                    fontSize="small"
                                                    sx={styles.actionIcon}
                                                />
                                            </IconButton>
                                        )}
                                        <IconButton
                                            aria-label="Open in new window"
                                            onClick={(event) =>
                                                handleOpenInNewWindow(
                                                    event,
                                                    file,
                                                )
                                            }
                                        >
                                            <OpenInNewIcon
                                                fontSize="small"
                                                sx={styles.actionIcon}
                                            />
                                        </IconButton>
                                    </Stack>
                                }
                            >
                                <ListItemButton
                                    onClick={() => handleOpenDataset(file)}
                                    onMouseEnter={() => setSelectedIndex(index)}
                                    selected={index === selectedIndex}
                                >
                                    <ListItemText
                                        primary={file.filename}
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
                                            secondary: { sx: styles.type },
                                        }}
                                    />
                                </ListItemButton>
                            </ListItem>
                        );
                    })}
                </List>
            </Stack>
        </Drawer>
    );
};

export default DatasetSidebar;
