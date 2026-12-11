import React from 'react';
import { DatasetJsonMetadata, IHeaderCell } from '@interfaces/common';
import CellContextMenu from '@components/DatasetView/CellContextMenu';
import HeaderContextMenu from '@components/DatasetView/HeaderContextMenu';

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
    isHeader?: boolean;
    isCompare?: boolean;
    data?: {
        rowNumber?: number | null;
        filePath?: string | null;
    };
}

const ContextMenu: React.FC<ContextMenuProps> = ({
    open,
    anchorPosition,
    onClose,
    value,
    metadata,
    header,
    isHeader = false,
    isCompare = false,
    data = undefined,
}) => {
    if (isHeader) {
        if (isCompare) {
            return null;
        }
        return (
            <HeaderContextMenu
                open={open}
                anchorPosition={anchorPosition}
                onClose={onClose}
                header={header}
                metadata={metadata}
            />
        );
    }
    return (
        <CellContextMenu
            open={open}
            anchorPosition={anchorPosition}
            onClose={onClose}
            value={value}
            metadata={metadata}
            header={header}
            isCompare={isCompare}
            data={data}
        />
    );
};

export default ContextMenu;
