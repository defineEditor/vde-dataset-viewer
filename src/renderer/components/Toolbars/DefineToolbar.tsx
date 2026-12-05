import React, {
    useEffect,
    useContext,
    useCallback,
    useState,
    useRef,
} from 'react';
import { Tooltip, IconButton, Stack } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import FileOpenOutlinedIcon from '@mui/icons-material/FileOpenOutlined';
import HistoryIcon from '@mui/icons-material/History';
import { useAppDispatch, useAppSelector } from '@redux/hooks';
import {
    openSnackbar,
    setDefineFileId,
    resetDefineUi,
    toggleDefineSidebar,
} from '@redux/slices/ui';
import { addRecentDefine } from '@redux/slices/data';
import AppContext from '@utils/AppContext';
import DefineSearch, {
    DefineSearchHandle,
} from '@components/DefineXmlStylesheet/DefineSearch';

const styles = {
    main: {
        width: '100%',
        paddingLeft: 2,
        justifyContent: 'flex-start',
    },
};

const DefineToolbar: React.FC = () => {
    const dispatch = useAppDispatch();
    const { apiService } = useContext(AppContext);
    const currentFileId = useAppSelector(
        (state) => state.ui.define.currentFileId,
    );
    const defineSidebarOpen = useAppSelector(
        (state) => state.ui.viewer.defineSidebarOpen,
    );

    const [searchOpen, setSearchOpen] = useState(false);
    const defineSearchRef = useRef<DefineSearchHandle>(null);

    const handleHistoryToggle = useCallback(() => {
        dispatch(toggleDefineSidebar());
    }, [dispatch]);

    const handleSearchToggle = useCallback(() => {
        setSearchOpen((prev) => !prev);
    }, []);

    const handleSearchClose = useCallback(() => {
        setSearchOpen(false);
    }, []);

    const handleSearchOpen = useCallback(() => {
        if (searchOpen) {
            defineSearchRef.current?.focus();
        } else {
            setSearchOpen(true);
        }
    }, [searchOpen]);

    const handleOpenClick = useCallback(async () => {
        const fileInfo = await apiService.openDefineXml();

        if (fileInfo === null) {
            // User cancelled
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
    }, [apiService, dispatch]);

    const handleClose = () => {
        dispatch(resetDefineUi());
    };

    // Close search when switching or closing Define-XML
    useEffect(() => {
        setSearchOpen(false);
    }, [currentFileId]);

    // Open or focus search on Ctrl+F / Cmd+F
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (
                (event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === 'f'
            ) {
                if (!currentFileId) {
                    return;
                }
                event.preventDefault();
                handleSearchOpen();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [currentFileId, handleSearchOpen]);

    return (
        <Stack sx={styles.main} direction="row" spacing={1}>
            <DefineSearch
                ref={defineSearchRef}
                open={searchOpen}
                onClose={handleSearchClose}
            />
            <Tooltip title="Open Define-XML" enterDelay={1000}>
                <IconButton
                    onClick={handleOpenClick}
                    id="openDefine"
                    size="small"
                >
                    <FileOpenOutlinedIcon
                        sx={{
                            color: 'grey.600',
                        }}
                    />
                </IconButton>
            </Tooltip>
            <Tooltip title="Recent Define-XML Files" enterDelay={1000}>
                <IconButton
                    onClick={handleHistoryToggle}
                    id="defineHistory"
                    aria-label="Recent Define-XML Files"
                    size="small"
                >
                    <HistoryIcon
                        sx={{
                            color: defineSidebarOpen
                                ? 'primary.main'
                                : 'grey.600',
                        }}
                    />
                </IconButton>
            </Tooltip>
            <Tooltip title="Search in Define-XML" enterDelay={1000}>
                <span>
                    <IconButton
                        onClick={handleSearchToggle}
                        id="searchDefine"
                        aria-label="Search in Define-XML"
                        size="small"
                        disabled={!currentFileId}
                    >
                        <SearchIcon
                            sx={{
                                color: searchOpen ? 'primary.main' : 'grey.600',
                            }}
                        />
                    </IconButton>
                </span>
            </Tooltip>
            <Tooltip title="Close define" enterDelay={1000}>
                <IconButton onClick={handleClose} size="small">
                    <CloseIcon sx={{ color: 'grey.600' }} />
                </IconButton>
            </Tooltip>
        </Stack>
    );
};

export default DefineToolbar;
