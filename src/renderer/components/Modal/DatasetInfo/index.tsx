import React, {
    useState,
    useEffect,
    useCallback,
    useContext,
    useRef,
} from 'react';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import { useAppDispatch, useAppSelector } from '@redux/hooks';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import {
    Tabs,
    Tab,
    Box,
    Stack,
    TextField,
    InputAdornment,
    Typography,
} from '@mui/material';
import { Theme } from '@mui/material/styles';
import SearchIcon from '@mui/icons-material/Search';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import AppContext from '@utils/AppContext';
import { IUiModal } from '@interfaces/common';
import MetadataInfo from '@components/Modal/DatasetInfo/MetadataInfo';
import ColumnsInfo from '@components/Modal/DatasetInfo/ColumnsInfo';
import { closeModal, setDatasetInfoTab } from '@redux/slices/ui';

const styles = {
    dialog: {
        minWidth: { xs: '95%', sm: '95%', md: '90%', lg: '80%', xl: '80%' },
        height: '80%',
    },
    tabs: {
        flexGrow: 1,
    },
    tab: (theme: Theme) => ({
        background: theme.vars?.palette.gradients.tabStrip,
    }),
    metadataPanel: {
        height: '100%',
        overflow: 'auto',
    },
    columnsPanel: {
        height: '100%',
        overflow: 'none',
    },
    title: {
        backgroundColor: 'primary.main',
        color: 'grey.100',
    },
    titleStack: {
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    label: {
        py: 0.5,
    },
    actions: {
        backgroundColor: 'grey.200',
    },
    content: {
        display: 'flex',
        flexDirection: 'column',
        p: 0,
    },
    searchInput: {
        color: 'white',
        '& .MuiOutlinedInput-notchedOutline': {
            borderColor: 'rgba(255, 255, 255, 0.5)',
        },
        '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: 'white',
        },
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: 'white',
        },
        '&::placeholder': {
            color: 'rgba(255, 255, 255, 0.7)',
        },
    },
    closeButton: {
        color: 'inherit',
    },
    searchIcon: { color: 'white' },
};

const DatasetInfo: React.FC<IUiModal> = (props: IUiModal) => {
    const { type } = props;
    const dispatch = useAppDispatch();
    const currentFileId = useAppSelector((state) => state.ui.currentFileId);
    const datasetInfoTab = useAppSelector(
        (state) => state.ui.viewer.datasetInfoTab,
    );
    const { apiService } = useContext(AppContext);
    const currentMetadata = apiService.getOpenedFileMetadata(currentFileId);
    const currentFile = apiService.getOpenedFiles(currentFileId);
    const extraInfo = {
        path: currentFile[0]?.path || '',
        size: currentFile[0]?.size,
    };
    const [searchTerm, setSearchTerm] = useState('');
    const searchInputRef = useRef<HTMLInputElement>(null);

    const handleClose = useCallback(() => {
        dispatch(closeModal({ type }));
    }, [dispatch, type]);

    const handleTabChange = (_event: React.SyntheticEvent, newValue: 0 | 1) => {
        dispatch(setDatasetInfoTab(newValue));
    };

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                handleClose();
            }
            // Focus search input when Ctrl+F is pressed and Columns tab is active
            if (event.ctrlKey && event.key === 'f' && datasetInfoTab === 1) {
                event.preventDefault();
                if (searchInputRef.current) {
                    searchInputRef.current.focus();
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [handleClose, datasetInfoTab]);

    return (
        <Dialog
            open
            onClose={handleClose}
            slotProps={{ paper: { sx: { ...styles.dialog } } }}
        >
            <DialogTitle sx={styles.title}>
                <Stack direction="row" sx={styles.titleStack}>
                    <Typography variant="h6" sx={styles.label}>
                        Dataset Information
                    </Typography>
                    <Stack direction="row" spacing={1}>
                        {datasetInfoTab === 1 && (
                            <TextField
                                placeholder="Ctrl + F to search"
                                size="small"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                variant="outlined"
                                inputRef={searchInputRef}
                                slotProps={{
                                    input: {
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <SearchIcon
                                                    sx={styles.searchIcon}
                                                />
                                            </InputAdornment>
                                        ),
                                        sx: styles.searchInput,
                                    },
                                }}
                            />
                        )}
                        <Tooltip title="Close">
                            <IconButton
                                aria-label="Close"
                                onClick={handleClose}
                                sx={styles.closeButton}
                            >
                                <CloseOutlinedIcon />
                            </IconButton>
                        </Tooltip>
                    </Stack>
                </Stack>
            </DialogTitle>
            <DialogContent sx={styles.content}>
                <Tabs
                    value={datasetInfoTab}
                    onChange={handleTabChange}
                    sx={styles.tabs}
                    variant="fullWidth"
                >
                    <Tab label="Metadata" sx={styles.tab} />
                    <Tab label="Columns" sx={styles.tab} />
                </Tabs>
                <Box hidden={datasetInfoTab !== 0} sx={styles.metadataPanel}>
                    <MetadataInfo
                        metadata={currentMetadata}
                        extraInfo={extraInfo}
                    />
                </Box>
                <Box hidden={datasetInfoTab !== 1} sx={styles.columnsPanel}>
                    {datasetInfoTab === 1 && (
                        <ColumnsInfo
                            metadata={currentMetadata}
                            onClose={handleClose}
                            searchTerm={searchTerm}
                        />
                    )}
                </Box>
            </DialogContent>
        </Dialog>
    );
};

export default DatasetInfo;
