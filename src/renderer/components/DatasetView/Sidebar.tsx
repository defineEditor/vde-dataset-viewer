import React, { useState, useContext, useEffect, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@redux/hooks';
import { openDataset, closeDataset } from '@redux/slices/ui';
import AppContext from '@utils/AppContext';
import handleOpenDatasetFile from '@utils/handleOpenDataset';
import getFolderName from '@utils/getFolderName';
import { FileInfo, FolderContents } from '@interfaces/common';
import {
    Breadcrumbs,
    TextField,
    List,
    ListItem,
    ListItemButton,
    ListItemText,
    ListItemIcon,
    IconButton,
    Drawer,
    Stack,
    Tooltip,
    Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';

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
    breadcrumbs: {
        px: 2,
        py: 1,
    },
    breadcrumbLink: {
        background: 'none',
        border: 'none',
        p: 0,
        color: 'inherit',
        cursor: 'pointer',
        '&:hover': {
            textDecoration: 'underline',
        },
    },
    breadcrumbCurrent: {
        background: 'none',
        border: 'none',
        p: 0,
        fontWeight: 'bold',
        color: 'grey.700',
        cursor: 'pointer',
        '&:hover': {
            textDecoration: 'underline',
        },
    },
    empty: {
        px: 2,
        py: 1,
        color: 'grey.600',
    },
    folderIcon: {
        minWidth: 32,
        color: 'grey.600',
    },
    filterInput: {
        py: 1,
    },
    actionIcon: {
        fontSize: '24px',
    },
};

type SidebarItem =
    | { kind: 'parent'; name: string; fullPath: string }
    | { kind: 'folder'; name: string; fullPath: string }
    | { kind: 'file'; name: string; fullPath: string; file: FileInfo };

type FolderBreadcrumb = {
    label: string;
    fullPath: string;
};

const getFolderBreadcrumbs = (
    folderPath: string,
    isWindows: boolean,
): FolderBreadcrumb[] => {
    if (!folderPath) {
        return [];
    }

    const crumbs: FolderBreadcrumb[] = [];

    if (isWindows) {
        const isUnc = folderPath.startsWith('\\\\');
        const parts = folderPath.split('\\').filter(Boolean);
        if (parts.length === 0) {
            return [{ label: folderPath, fullPath: folderPath }];
        }
        if (isUnc && parts.length >= 2) {
            const shareRoot = `\\\\${parts[0]}\\${parts[1]}`;
            crumbs.push({ label: shareRoot, fullPath: shareRoot });
            for (let i = 2; i < parts.length; i += 1) {
                crumbs.push({
                    label: parts[i],
                    fullPath: `${crumbs[crumbs.length - 1].fullPath}\\${parts[i]}`,
                });
            }
        } else {
            const hasDrive = /^[A-Za-z]:$/.test(parts[0]);
            const firstLabel = hasDrive ? `${parts[0]}\\` : parts[0];
            crumbs.push({
                label: firstLabel,
                fullPath: firstLabel,
            });
            for (let i = 1; i < parts.length; i += 1) {
                const prev = crumbs[crumbs.length - 1].fullPath;
                const sep = prev.endsWith('\\') ? '' : '\\';
                crumbs.push({
                    label: parts[i],
                    fullPath: `${prev}${sep}${parts[i]}`,
                });
            }
        }
    } else {
        const isAbsolute = folderPath.startsWith('/');
        const parts = folderPath.split('/').filter(Boolean);
        if (isAbsolute) {
            crumbs.push({ label: '/', fullPath: '/' });
            parts.forEach((part, index) => {
                crumbs.push({
                    label: part,
                    fullPath: `/${parts.slice(0, index + 1).join('/')}`,
                });
            });
        } else {
            parts.forEach((part, index) => {
                crumbs.push({
                    label: part,
                    fullPath: parts.slice(0, index + 1).join('/'),
                });
            });
        }
    }

    const lastCrumbs = crumbs.slice(-4);
    if (crumbs.length > 4) {
        lastCrumbs[0] = {
            ...lastCrumbs[0],
            label: '..',
        };
    }

    return lastCrumbs;
};

const DatasetSidebar: React.FC<{
    open: boolean;
    onClose: () => void;
}> = ({ open, onClose }) => {
    const dispatch = useAppDispatch();
    const { apiService } = useContext(AppContext);
    const [filterText, setFilterText] = useState('');
    const [contents, setContents] = useState<FolderContents | null>(null);
    // Folder which is currently browsed, empty means the current dataset folder
    const [browsedPath, setBrowsedPath] = useState('');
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
    const currentFolderPath = currentPath ? getFolderName(currentPath) : '';
    const folderPath = browsedPath || currentFolderPath;
    const isWindows = Boolean(window.electron?.isWindows);
    const breadcrumbs = useMemo(
        () => getFolderBreadcrumbs(folderPath, isWindows),
        [folderPath, isWindows],
    );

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

    // Start browsing from the current dataset folder
    useEffect(() => {
        if (open) {
            setBrowsedPath('');
            setFilterText('');
        }
    }, [open, currentFolderPath]);

    // Load content of the browsed folder
    useEffect(() => {
        if (!open || !folderPath) {
            return undefined;
        }
        let cancelled = false;
        const loadFolder = async () => {
            let result: FolderContents | null = null;
            try {
                result = await apiService.getFolderFiles(folderPath);
            } catch (error) {
                result = null;
            }
            if (!cancelled) {
                setContents(result);
            }
        };
        loadFolder();
        return () => {
            cancelled = true;
        };
    }, [apiService, open, folderPath]);

    const items: SidebarItem[] = useMemo(() => {
        const text = filterText.toLowerCase();
        const result: SidebarItem[] = [];
        if (!contents) {
            return result;
        }
        // Parent folder entry is hidden when filtering
        if (contents.parentPath !== null && text === '') {
            result.push({
                kind: 'parent',
                name: '..',
                fullPath: contents.parentPath,
            });
        }
        contents.folders
            .filter((folder) => folder.name.toLowerCase().includes(text))
            .forEach((folder) =>
                result.push({
                    kind: 'folder',
                    name: folder.name,
                    fullPath: folder.fullPath,
                }),
            );
        contents.files
            .filter((file) => file.filename.toLowerCase().includes(text))
            .forEach((file) =>
                result.push({
                    kind: 'file',
                    name: file.filename,
                    fullPath: file.fullPath,
                    file,
                }),
            );
        return result;
    }, [contents, filterText]);

    const hasContent =
        items.some((item) => item.kind !== 'parent') ||
        (contents !== null &&
            contents.folders.length + contents.files.length > 0 &&
            filterText === '');

    useEffect(() => {
        const currentIndex = items.findIndex(
            (item) => item.kind === 'file' && item.fullPath === currentPath,
        );
        if (filterText === '' && currentIndex >= 0) {
            setSelectedIndex(currentIndex);
        } else {
            // With a filter skip the parent entry (it is hidden in that case)
            setSelectedIndex(items.length > 0 ? 0 : -1);
        }
        // Reset only when the list or filter changes
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [items, open]);

    const handleOpenFolder = (fullPath: string) => {
        setBrowsedPath(fullPath);
        setFilterText('');
    };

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

    const handleItemClick = (item: SidebarItem) => {
        if (item.kind === 'file') {
            handleOpenDataset(item.file);
        } else {
            handleOpenFolder(item.fullPath);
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
        if (items.length === 0) return;

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                setSelectedIndex((prev) =>
                    prev < items.length - 1 ? prev + 1 : 0,
                );
                break;
            case 'ArrowUp':
                e.preventDefault();
                setSelectedIndex((prev) =>
                    prev > 0 ? prev - 1 : items.length - 1,
                );
                break;
            case 'Enter':
                if (selectedIndex >= 0 && selectedIndex < items.length) {
                    handleItemClick(items[selectedIndex]);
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
                    <Breadcrumbs
                        aria-label="Folder breadcrumbs"
                        separator={<NavigateNextIcon fontSize="small" />}
                        sx={styles.breadcrumbs}
                    >
                        {breadcrumbs.map((crumb, index) => {
                            const isLast = index === breadcrumbs.length - 1;
                            return (
                                <Typography
                                    key={crumb.fullPath}
                                    component="button"
                                    type="button"
                                    variant="body2"
                                    onClick={() =>
                                        handleOpenFolder(crumb.fullPath)
                                    }
                                    sx={
                                        isLast
                                            ? styles.breadcrumbCurrent
                                            : styles.breadcrumbLink
                                    }
                                >
                                    {crumb.label}
                                </Typography>
                            );
                        })}
                    </Breadcrumbs>
                </Tooltip>
                <List>
                    {!hasContent && (
                        <Typography variant="body2" sx={styles.empty}>
                            No datasets or folders found
                        </Typography>
                    )}
                    {items.map((item, index) => {
                        if (item.kind !== 'file') {
                            return (
                                <ListItem key={item.fullPath} sx={styles.item}>
                                    <ListItemButton
                                        aria-label={
                                            item.kind === 'parent'
                                                ? 'Parent folder'
                                                : `Folder ${item.name}`
                                        }
                                        onClick={() => handleItemClick(item)}
                                        onMouseEnter={() =>
                                            setSelectedIndex(index)
                                        }
                                        selected={index === selectedIndex}
                                    >
                                        <ListItemIcon sx={styles.folderIcon}>
                                            {item.kind === 'parent' ? (
                                                <ArrowUpwardIcon fontSize="small" />
                                            ) : (
                                                <FolderOutlinedIcon fontSize="small" />
                                            )}
                                        </ListItemIcon>
                                        <ListItemText primary={item.name} />
                                    </ListItemButton>
                                </ListItem>
                            );
                        }
                        const { file } = item;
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
                                    onClick={() => handleItemClick(item)}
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
