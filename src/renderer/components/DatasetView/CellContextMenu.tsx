import React, { useContext } from 'react';
import {
    Menu,
    MenuItem,
    Divider,
    ListSubheader,
    ListItemIcon,
    ListItemText,
} from '@mui/material';
import { useAppDispatch, useAppSelector } from '@redux/hooks';
import Filter from 'js-array-filter';
import {
    DatasetJsonMetadata,
    BasicFilter,
    IHeaderCell,
} from '@interfaces/common';
import FilterAltOffIcon from '@mui/icons-material/FilterAltOff';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutlined';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import ChecklistIcon from '@mui/icons-material/Checklist';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutlined';
import DisabledByDefaultSharpIcon from '@mui/icons-material/DisabledByDefaultSharp';
import ShortcutIcon from '@mui/icons-material/Shortcut';
import AppContext from '@utils/AppContext';
import { openNewDataset } from '@utils/readData';
import { getSafeValue } from '@utils/transformUtils';
import { addRecent, resetFilter, setFilter } from '@redux/slices/data';
import {
    openDataset,
    openSnackbar,
    restartCompare,
    setGoTo,
    setPage,
} from '@redux/slices/ui';

interface ContextMenuProps {
    open: boolean;
    anchorPosition: { top: number; left: number };
    onClose: (
        event: {},
        reason: 'backdropClick' | 'escapeKeyDown' | 'action',
    ) => void;
    value: string | number | boolean | null;
    metadata: DatasetJsonMetadata;
    header: IHeaderCell;
    isCompare?: boolean;
    data?: {
        rowNumber?: number | null;
        filePath?: string | null;
    };
}

const CellContextMenu: React.FC<ContextMenuProps> = ({
    open,
    anchorPosition,
    onClose,
    value,
    header,
    metadata,
    isCompare = false,
    data = undefined,
}) => {
    const dispatch = useAppDispatch();
    const { apiService } = useContext(AppContext);

    const activeDatasetFileId = useAppSelector(
        (state) => state.ui.currentFileId,
    );
    const pageSize = useAppSelector((state) => state.settings.viewer.pageSize);

    const currentFileId = useAppSelector((state) =>
        isCompare ? state.ui.compare.currentCompareId : state.ui.currentFileId,
    );

    const currentFilter = useAppSelector(
        (state) => state.data.filterData.currentFilter[currentFileId] || null,
    );

    const dateFormat = useAppSelector(
        (state) => state.settings.viewer.dateFormat,
    );

    const isStringColumn = [
        'string',
        'datetime',
        'date',
        'time',
        'decimal',
        'URL',
    ].includes(
        metadata.columns.find((col) => col.name === header.id)?.dataType || '',
    );

    const isColumnsInCurrentFilter =
        currentFilter === null
            ? false
            : currentFilter.conditions
                  .map((condition) => condition.variable)
                  .includes(header.id);

    const handleFilterByValue = (exclude: boolean = false) => {
        // Filter by value
        const updatedValue = getSafeValue(
            header,
            value,
            dateFormat,
            isStringColumn,
        );

        const condition = `${header.id} ${exclude ? '!=' : '='} ${updatedValue}`;
        const newFilter = new Filter(
            'dataset-json1.1',
            metadata.columns,
            condition,
        );
        dispatch(
            setFilter({
                fileId: currentFileId,
                filter: newFilter.toBasicFilter(),
                datasetName: metadata.name,
            }),
        );
        if (isCompare) {
            dispatch(restartCompare({ compareId: currentFileId }));
        }
    };

    const hadnleAddToFilter = (exclude: boolean = false) => {
        // Add to filter
        if (currentFilter !== null) {
            const newFilter = new Filter(
                'dataset-json1.1',
                metadata.columns,
                currentFilter,
            );
            const updatedValue = getSafeValue(
                header,
                value,
                dateFormat,
                isStringColumn,
            );
            const condition = `${header.id} ${exclude ? '!=' : '='} ${updatedValue}`;
            const filterString = newFilter.toString();
            newFilter.update(`${filterString} and ${condition}`);
            dispatch(
                setFilter({
                    fileId: currentFileId,
                    filter: newFilter.toBasicFilter(),
                    datasetName: metadata.name,
                }),
            );
            if (isCompare) {
                dispatch(restartCompare({ compareId: currentFileId }));
            }
        } else {
            handleFilterByValue(exclude);
        }
    };

    const handleFilterReset = () => {
        dispatch(resetFilter({ fileId: currentFileId }));
        if (isCompare) {
            dispatch(restartCompare({ compareId: currentFileId }));
        }
    };

    const handleRemoveFromFilter = () => {
        if (currentFilter !== null) {
            const newBasicFilter: BasicFilter = {
                ...currentFilter,
                conditions: currentFilter.conditions.slice(),
                connectors: currentFilter.connectors.slice(),
            };

            // Find all indexes where the column appears
            const indexes = newBasicFilter.conditions
                .map((condition, index) =>
                    condition.variable === header.id ? index : -1,
                )
                .filter((index) => index !== -1)
                .sort((a, b) => b - a); // Sort in descending order

            // Remove conditions and their corresponding connectors
            indexes.forEach((index) => {
                // Remove the condition
                newBasicFilter.conditions.splice(index, 1);

                // Remove the appropriate connector
                if (index === 0 && newBasicFilter.connectors.length > 0) {
                    // If first condition is removed, remove first connector
                    newBasicFilter.connectors.splice(0, 1);
                } else if (index < newBasicFilter.connectors.length + 1) {
                    // For other cases, remove connector at index-1
                    newBasicFilter.connectors.splice(index - 1, 1);
                }
            });

            // Dispatch the updated filter only if there are remaining conditions
            if (newBasicFilter.conditions.length > 0) {
                dispatch(
                    setFilter({
                        fileId: currentFileId,
                        filter: newBasicFilter,
                        datasetName: metadata.name,
                    }),
                );
                if (isCompare) {
                    dispatch(restartCompare({ compareId: currentFileId }));
                }
            } else {
                dispatch(resetFilter({ fileId: currentFileId }));
                if (isCompare) {
                    dispatch(restartCompare({ compareId: currentFileId }));
                }
            }
        }
    };

    const canGoToDatasetView =
        isCompare &&
        typeof data?.filePath === 'string' &&
        data.filePath.length > 0 &&
        typeof data?.rowNumber === 'number';

    const handleGoToDatasetView = async () => {
        if (
            !data?.filePath ||
            typeof data.rowNumber !== 'number' ||
            !apiService
        ) {
            return;
        }
        const newDataInfo = await openNewDataset(
            apiService,
            'local',
            data.filePath,
        );
        if (newDataInfo.errorMessage) {
            if (newDataInfo.errorMessage !== 'cancelled') {
                dispatch(
                    openSnackbar({
                        type: 'error',
                        message: newDataInfo.errorMessage,
                    }),
                );
            }
            return;
        }
        dispatch(
            addRecent({
                name: newDataInfo.metadata.name,
                label: newDataInfo.metadata.label,
                path: newDataInfo.path,
            }),
        );
        dispatch(
            openDataset({
                fileId: newDataInfo.fileId,
                type: newDataInfo.type,
                name: newDataInfo.metadata.name,
                label: newDataInfo.metadata.label,
                mode: 'local',
                totalRecords: newDataInfo.metadata.records,
                currentFileId: activeDatasetFileId,
            }),
        );
        const targetPage = Math.floor(
            Math.max(data.rowNumber - 1, 0) / pageSize,
        );
        dispatch(
            setPage({
                fileId: newDataInfo.fileId,
                page: targetPage,
            }),
        );
        dispatch(
            setGoTo({
                fileId: newDataInfo.fileId,
                row: data.rowNumber,
                column: header.id,
                cellSelection: true,
            }),
        );
    };

    return (
        <Menu
            open={open}
            onClose={onClose}
            anchorReference="anchorPosition"
            anchorPosition={anchorPosition}
        >
            {canGoToDatasetView && (
                <>
                    <ListSubheader>Navigation</ListSubheader>
                    <Divider />
                    <MenuItem
                        disabled={currentFilter !== null}
                        onClick={() => {
                            if (currentFilter !== null) {
                                return;
                            }
                            onClose({}, 'action');
                            handleGoToDatasetView();
                        }}
                    >
                        <ListItemIcon>
                            <ShortcutIcon fontSize="small" />
                        </ListItemIcon>
                        <ListItemText>Open in dataset view</ListItemText>
                    </MenuItem>
                </>
            )}
            <ListSubheader>New Filter</ListSubheader>
            <Divider />
            <MenuItem
                onClick={() => {
                    handleFilterByValue();
                    onClose({}, 'action');
                }}
            >
                <ListItemIcon>
                    <ChecklistIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText>Filter by value</ListItemText>
            </MenuItem>
            <MenuItem
                onClick={() => {
                    handleFilterByValue(true);
                    onClose({}, 'action');
                }}
            >
                <ListItemIcon>
                    <RadioButtonUncheckedIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText>Exclude value</ListItemText>
            </MenuItem>
            {currentFilter !== null && (
                <>
                    <ListSubheader>Update Filter</ListSubheader>
                    <Divider />
                    <MenuItem
                        onClick={() => {
                            hadnleAddToFilter();
                            onClose({}, 'action');
                        }}
                    >
                        <ListItemIcon>
                            <AddCircleOutlineIcon fontSize="small" />
                        </ListItemIcon>
                        <ListItemText>Add value</ListItemText>
                    </MenuItem>
                    <MenuItem
                        onClick={() => {
                            hadnleAddToFilter(true);
                            onClose({}, 'action');
                        }}
                    >
                        <ListItemIcon>
                            <RemoveCircleOutlineIcon fontSize="small" />
                        </ListItemIcon>
                        <ListItemText>Exclude value</ListItemText>
                    </MenuItem>
                </>
            )}
            {isColumnsInCurrentFilter && (
                <MenuItem
                    onClick={() => {
                        handleRemoveFromFilter();
                        onClose({}, 'action');
                    }}
                >
                    <ListItemIcon>
                        <DisabledByDefaultSharpIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>Remove variable</ListItemText>
                </MenuItem>
            )}
            {currentFilter !== null && (
                <MenuItem
                    onClick={() => {
                        handleFilterReset();
                        onClose({}, 'action');
                    }}
                >
                    <ListItemIcon>
                        <FilterAltOffIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>Reset Filter</ListItemText>
                </MenuItem>
            )}
        </Menu>
    );
};

export default CellContextMenu;
