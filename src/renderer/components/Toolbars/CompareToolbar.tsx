import React, { useEffect, useCallback } from 'react';
import { IconButton, Stack, Tooltip, Box, Divider } from '@mui/material';
import SvgIcon, { SvgIconProps } from '@mui/material/SvgIcon';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import CloseIcon from '@mui/icons-material/Close';
import FilterIcon from '@mui/icons-material/FilterAlt';
import FlipCameraAndroidIcon from '@mui/icons-material/FlipCameraAndroid';
import RefreshIcon from '@mui/icons-material/Refresh';
import ListAltIcon from '@mui/icons-material/ListAlt';
import StartIcon from '@mui/icons-material/Start';
import AppContext from '@utils/AppContext';
import { useAppDispatch, useAppSelector } from '@redux/hooks';
import {
    openModal,
    closeCompare,
    setCompareView,
    setComparePaneMode,
    setShowAllDifferences,
    restartCompare,
} from '@redux/slices/ui';
import { clearLoadedRecords } from '@redux/slices/data';
import { IUiCompare } from '@interfaces/common';
import { modals } from '@/misc/constants';
import store from '@redux/store';

const styles = {
    main: {
        width: '100%',
        paddingLeft: 2,
    },
    box: {
        display: 'flex',
        alignItems: 'center',
    },
};

const SplitHorizontalArrowsIcon: React.FC<SvgIconProps> = (
    props: SvgIconProps,
) => {
    return (
        <SvgIcon {...props} viewBox="0 0 24 24">
            {/* Center vertical line matching StartIcon */}
            <path d="M11 6v12h2V6z" />
            {/* Left arrow */}
            <path d="M6.41 9.41 4.83 11H9v2H4.83l1.59 1.59L5 16l-4-4 4-4z" />
            {/* Right arrow */}
            <path d="M17.59 9.41 19.17 11H15v2h4.17l-1.59 1.59L19 16l4-4-4-4z" />
        </SvgIcon>
    );
};

const CompareToolbar: React.FC = () => {
    const dispatch = useAppDispatch();
    const { apiService } = React.useContext(AppContext);
    const resultTab = useAppSelector((state) => state.ui.compare.resultTab);
    const currentCompareId = useAppSelector(
        (state) => state.ui.compare.currentCompareId,
    );

    const currentView = useAppSelector((state) => state.ui.compare.view);
    const paneMode = useAppSelector((state) => state.ui.compare.paneMode);
    const isFilterEnabled = useAppSelector(
        (state) =>
            state.data.filterData.currentFilter[currentCompareId] !== undefined,
    );
    const isModalOpen = useAppSelector((state) => state.ui.modals?.length > 0);

    const handleCompare = useCallback(() => {
        dispatch(openModal({ type: modals.SELECTCOMPARE, data: {} }));
    }, [dispatch]);

    const handleToggleView = useCallback(() => {
        dispatch(
            setCompareView(
                currentView === 'horizontal' ? 'vertical' : 'horizontal',
            ),
        );
    }, [dispatch, currentView]);

    const handleSetPaneMode = useCallback(
        (mode: IUiCompare['paneMode']) => {
            dispatch(setComparePaneMode(mode));
        },
        [dispatch],
    );

    const handleRefreshCompare = useCallback(() => {
        if (!currentCompareId) {
            return;
        }
        // Close loaded records for the files which are open
        // Using store.getState() to avoid an issue I could not resolve when use useAppSelector
        const state = store.getState();
        const fileBaseId = state.ui.compare.info[currentCompareId]?.fileBaseId;
        const fileCompId = state.ui.compare.info[currentCompareId]?.fileCompId;
        if (fileBaseId && fileCompId) {
            const fileIds = [fileBaseId, fileCompId];
            dispatch(clearLoadedRecords({ fileIds }));
        }
        dispatch(restartCompare({ compareId: currentCompareId }));
    }, [dispatch, currentCompareId]);

    const handleClose = () => {
        if (!currentCompareId) {
            return;
        }
        // Close loaded records for the files which are open
        // Using store.getState() to avoid an issue I could not resolve when use useAppSelector
        const state = store.getState();
        const fileBaseId = state.ui.compare.info[currentCompareId]?.fileBaseId;
        const fileCompId = state.ui.compare.info[currentCompareId]?.fileCompId;
        const isComparing =
            state.ui.compare.info[currentCompareId]?.isComparing;
        if (fileBaseId && fileCompId) {
            const fileIds = [fileBaseId, fileCompId];
            dispatch(clearLoadedRecords({ fileIds }));
        }
        if (isComparing) {
            apiService.stopTask(currentCompareId);
        }
        dispatch(closeCompare({ compareId: currentCompareId }));
    };

    const handleFilterClick = useCallback(() => {
        if (!currentCompareId) {
            return;
        }
        dispatch(
            openModal({ type: modals.FILTER, filterType: 'compare', data: {} }),
        );
    }, [dispatch, currentCompareId]);

    const handleListAllClick = useCallback(() => {
        if (!currentCompareId) {
            return;
        }
        dispatch(setShowAllDifferences(true));
    }, [dispatch, currentCompareId]);

    // Add shortcuts for actions
    useEffect(() => {
        const handleViewerToolbarKeyDown = (event: KeyboardEvent) => {
            // Do use shortcuts if a Modal is open
            if (event.ctrlKey && !isModalOpen) {
                event.preventDefault();
                event.stopPropagation();
                switch (event.key) {
                    case 's':
                        handleCompare();
                        break;
                    case 't':
                        if (resultTab === 'data' && paneMode === 'both') {
                            handleToggleView();
                        }
                        break;
                    case 'f':
                        if (resultTab === 'data') {
                            handleFilterClick();
                        }
                        break;
                    case 'i':
                        if (resultTab === 'data') {
                            handleListAllClick();
                        }
                        break;
                    case 'r':
                        handleRefreshCompare();
                        break;
                    default:
                        break;
                }
            }
        };
        window.addEventListener('keydown', handleViewerToolbarKeyDown);

        return () => {
            window.removeEventListener('keydown', handleViewerToolbarKeyDown);
        };
    }, [
        handleCompare,
        handleToggleView,
        handleFilterClick,
        handleListAllClick,
        handleRefreshCompare,
        isModalOpen,
        resultTab,
        paneMode,
    ]);

    const isDataTabActive = resultTab === 'data' && Boolean(currentCompareId);

    return (
        <Stack direction="row" spacing={1} sx={styles.main}>
            <Tooltip title="Select files to compare" enterDelay={1000}>
                <IconButton onClick={handleCompare} size="small">
                    <CompareArrowsIcon sx={{ color: 'grey.600' }} />
                </IconButton>
            </Tooltip>
            <Tooltip title="Toggle horizontal/vertical view" enterDelay={1000}>
                <Box sx={styles.box}>
                    <IconButton
                        onClick={handleToggleView}
                        size="small"
                        disabled={!isDataTabActive || paneMode !== 'both'}
                    >
                        <FlipCameraAndroidIcon
                            sx={{
                                color:
                                    isDataTabActive && paneMode === 'both'
                                        ? 'grey.600'
                                        : 'grey.400',
                            }}
                        />
                    </IconButton>
                </Box>
            </Tooltip>
            <Tooltip
                title="List All Differences (active in Data tab)"
                enterDelay={1000}
            >
                <Box sx={styles.box}>
                    <IconButton
                        onClick={handleListAllClick}
                        id="listAllDifferences"
                        size="small"
                        disabled={!isDataTabActive}
                    >
                        <ListAltIcon
                            sx={{
                                color: isDataTabActive
                                    ? 'grey.600'
                                    : 'grey.400',
                            }}
                        />
                    </IconButton>
                </Box>
            </Tooltip>
            <Tooltip
                title="Filter Compare (active in Data tab)"
                enterDelay={1000}
            >
                <Box sx={styles.box}>
                    <IconButton
                        onClick={handleFilterClick}
                        id="filterData"
                        size="small"
                        disabled={!isDataTabActive}
                    >
                        <FilterIcon
                            sx={{
                                color: isDataTabActive
                                    ? isFilterEnabled
                                        ? 'primary.main'
                                        : 'grey.600'
                                    : 'grey.400',
                            }}
                        />
                    </IconButton>
                </Box>
            </Tooltip>
            <Tooltip title="Refresh Compare" enterDelay={1000}>
                <Box sx={styles.box}>
                    <IconButton
                        onClick={handleRefreshCompare}
                        size="small"
                        disabled={!currentCompareId}
                    >
                        <RefreshIcon
                            sx={{
                                color: currentCompareId
                                    ? 'grey.600'
                                    : 'grey.400',
                            }}
                        />
                    </IconButton>
                </Box>
            </Tooltip>
            <Tooltip title="Close comparison" enterDelay={1000}>
                <Box sx={styles.box}>
                    <IconButton
                        onClick={handleClose}
                        size="small"
                        disabled={!currentCompareId}
                    >
                        <CloseIcon
                            sx={{
                                color: currentCompareId
                                    ? 'grey.600'
                                    : 'grey.400',
                            }}
                        />
                    </IconButton>
                </Box>
            </Tooltip>
            <Divider orientation="vertical" flexItem />
            <Tooltip title="Show Base dataset only" enterDelay={1000}>
                <Box sx={styles.box}>
                    <IconButton
                        onClick={() => handleSetPaneMode('base')}
                        id="showBaseOnly"
                        size="small"
                        disabled={!isDataTabActive}
                        sx={
                            isDataTabActive && paneMode === 'base'
                                ? { backgroundColor: 'action.selected' }
                                : undefined
                        }
                    >
                        <StartIcon
                            sx={{
                                transform: 'scaleX(-1)',
                                color: isDataTabActive
                                    ? paneMode === 'base'
                                        ? 'primary.main'
                                        : 'grey.600'
                                    : 'grey.400',
                            }}
                        />
                    </IconButton>
                </Box>
            </Tooltip>
            <Tooltip title="Show both datasets" enterDelay={1000}>
                <Box sx={styles.box}>
                    <IconButton
                        onClick={() => handleSetPaneMode('both')}
                        id="showBothDatasets"
                        size="small"
                        disabled={!isDataTabActive}
                        sx={
                            isDataTabActive && paneMode === 'both'
                                ? { backgroundColor: 'action.selected' }
                                : undefined
                        }
                    >
                        <SplitHorizontalArrowsIcon
                            sx={{
                                color: isDataTabActive
                                    ? paneMode === 'both'
                                        ? 'primary.main'
                                        : 'grey.600'
                                    : 'grey.400',
                            }}
                        />
                    </IconButton>
                </Box>
            </Tooltip>
            <Tooltip title="Show Compare dataset only" enterDelay={1000}>
                <Box sx={styles.box}>
                    <IconButton
                        onClick={() => handleSetPaneMode('comp')}
                        id="showCompareOnly"
                        size="small"
                        disabled={!isDataTabActive}
                        sx={
                            isDataTabActive && paneMode === 'comp'
                                ? { backgroundColor: 'action.selected' }
                                : undefined
                        }
                    >
                        <StartIcon
                            sx={{
                                color: isDataTabActive
                                    ? paneMode === 'comp'
                                        ? 'primary.main'
                                        : 'grey.600'
                                    : 'grey.400',
                            }}
                        />
                    </IconButton>
                </Box>
            </Tooltip>
        </Stack>
    );
};

export default CompareToolbar;
