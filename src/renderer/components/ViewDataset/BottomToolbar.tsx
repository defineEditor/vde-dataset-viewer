import React from 'react';
import {
    TablePagination,
    Stack,
    IconButton,
    Box,
    Tooltip,
    Typography,
    CircularProgress,
} from '@mui/material';
import TableViewOutlinedIcon from '@mui/icons-material/TableViewOutlined';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import ScheduleSendIcon from '@mui/icons-material/ScheduleSend';
import { useAppSelector, useAppDispatch } from '@redux/hooks';
import { setBottomSection } from '@redux/slices/ui';
import DatasetNavigation from '@components/ViewDataset/DatasetNavigation';
import IssueNavigation from '@components/ViewDataset/IssueNavigation';

const styles = {
    container: {
        width: '100%',
        display: 'flex',
        backgroundColor: 'background.toolbar',
    },
    mainStack: {
        width: '100%',
        overflow: 'hidden',
        height: 52,
        justifyContent: 'space-between',
    },
    leftSection: {
        maxWidth: '100%',
        flex: '1 1 auto',
        minWidth: 0,
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
    },
    navigationSectionExpanded: {
        height: '100%',
        flex: '1 1 auto',
        maxWidth: '100%',
        display: 'flex',
        alignItems: 'center',
        overflow: 'auto',
    },
    navigationSectionCollapsed: {
        height: '100%',
        flex: '0 1 auto',
        display: 'flex',
        alignItems: 'center',
    },
    pagination: {
        userSelect: 'none',
        display: 'flex',
        justifyContent: 'flex-end',
        alignItems: 'center',
        flexShrink: 0,
        overflow: 'visible',
    },
    iconButton: {
        color: 'grey.600',
        mx: 1,
        height: 32,
    },
    filteredCountContainer: {
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
        px: 2,
    },
    filteredCountText: {
        color: 'text.primary',
        whiteSpace: 'nowrap',
    },
    countButton: {
        width: 28,
        height: 28,
        p: 0.25,
        color: 'grey.600',
    },
    countProgress: {
        width: 28,
        height: 28,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    },
};

interface BottomToolbarProps {
    totalRecords: number;
    page: number;
    pageSize: number;
    records: number;
    onPageChange: (
        _event: React.MouseEvent<HTMLButtonElement> | null,
        newPage: number,
    ) => void;
    issuesByRow:
        | { row: number; ruleId: string; column: string; text: string }[]
        | null;
    showIssues: boolean;
    disablePagination?: boolean;
    canCountFilteredRecords?: boolean;
    totalFilteredRecords?: number | null;
    isCountingFilteredRecords?: boolean;
    onCountFilteredRecords?: () => void;
}

const BottomToolbar: React.FC<BottomToolbarProps> = ({
    totalRecords,
    page,
    pageSize,
    records,
    onPageChange,
    issuesByRow,
    showIssues,
    disablePagination = false,
    canCountFilteredRecords = false,
    totalFilteredRecords = null,
    isCountingFilteredRecords = false,
    onCountFilteredRecords = undefined,
}) => {
    const section = useAppSelector((state) => state.ui.viewer.bottomSection);
    const dispatch = useAppDispatch();

    const disableIssues =
        !showIssues || !issuesByRow || issuesByRow.length === 0;

    const handleSectionToggle = (clickedSection: 'dataset' | 'issues') => {
        if (section !== clickedSection) {
            dispatch(setBottomSection(clickedSection));
        }
        if (section === clickedSection) {
            dispatch(
                setBottomSection(
                    clickedSection === 'dataset' && !disableIssues
                        ? 'issues'
                        : 'dataset',
                ),
            );
        }
    };

    return (
        <Box sx={styles.container}>
            <Stack direction="row" spacing={1} sx={styles.mainStack}>
                <Stack direction="row" sx={styles.leftSection} spacing={1}>
                    {/* Dataset Navigation Section */}
                    <Box
                        sx={
                            section === 'dataset'
                                ? styles.navigationSectionExpanded
                                : styles.navigationSectionCollapsed
                        }
                    >
                        <Tooltip title="Dataset Navigation">
                            <IconButton
                                size="small"
                                onClick={() => handleSectionToggle('dataset')}
                                sx={styles.iconButton}
                            >
                                <TableViewOutlinedIcon />
                            </IconButton>
                        </Tooltip>
                        {section === 'dataset' && <DatasetNavigation />}
                    </Box>

                    {/* Issues Navigation Section */}
                    <Box
                        sx={
                            section === 'issues'
                                ? styles.navigationSectionExpanded
                                : styles.navigationSectionCollapsed
                        }
                    >
                        <Tooltip title="Issues Navigation">
                            <span>
                                <IconButton
                                    size="small"
                                    disabled={disableIssues}
                                    onClick={() =>
                                        handleSectionToggle('issues')
                                    }
                                    sx={styles.iconButton}
                                >
                                    <FactCheckIcon />
                                </IconButton>
                            </span>
                        </Tooltip>
                        {section === 'issues' && !disableIssues && (
                            <IssueNavigation issuesByRow={issuesByRow} />
                        )}
                    </Box>
                </Stack>

                {/* Pagination */}
                {records > 0 && (
                    <Box sx={styles.pagination}>
                        {canCountFilteredRecords && onCountFilteredRecords ? (
                            <Box sx={styles.filteredCountContainer}>
                                {totalFilteredRecords !== null ? (
                                    <Typography
                                        variant="body2"
                                        sx={styles.filteredCountText}
                                    >
                                        {`1–${pageSize.toLocaleString()} of ${totalFilteredRecords.toLocaleString()}`}
                                    </Typography>
                                ) : (
                                    <>
                                        <Typography
                                            variant="body2"
                                            sx={styles.filteredCountText}
                                        >
                                            {`1–${pageSize.toLocaleString()} of`}
                                        </Typography>
                                        {isCountingFilteredRecords ? (
                                            <Tooltip title="Counting filtered records...">
                                                <Box sx={styles.countProgress}>
                                                    <CircularProgress
                                                        size={14}
                                                        thickness={5}
                                                    />
                                                </Box>
                                            </Tooltip>
                                        ) : (
                                            <Tooltip
                                                title="Count total filtered records"
                                                enterDelay={600}
                                            >
                                                <IconButton
                                                    size="small"
                                                    aria-label="Count total filtered records"
                                                    onClick={
                                                        onCountFilteredRecords
                                                    }
                                                    sx={styles.countButton}
                                                >
                                                    <ScheduleSendIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                        )}
                                    </>
                                )}
                            </Box>
                        ) : (
                            <TablePagination
                                component="div"
                                count={totalRecords}
                                page={page}
                                disabled={disablePagination}
                                onPageChange={onPageChange}
                                rowsPerPage={pageSize}
                                rowsPerPageOptions={[-1]}
                            />
                        )}
                    </Box>
                )}
            </Stack>
        </Box>
    );
};

export default BottomToolbar;
