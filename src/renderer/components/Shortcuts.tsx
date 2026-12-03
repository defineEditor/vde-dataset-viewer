import React from 'react';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import {
    Table,
    TableBody,
    TableCell,
    TableRow,
    Box,
    Typography,
    Drawer,
    IconButton,
    Divider,
} from '@mui/material';

const styles = {
    drawer: {
        zIndex: 9001,
    },
    paper: {
        minWidth: '500px',
    },
    category: {
        fontWeight: 'bold',
        fontSize: '14pt',
    },
    shortcut: {
        fontWeight: 'bold',
        backgroundColor: 'grey.200',
    },
    headerTitle: {
        marginLeft: 1,
        color: 'white',
    },
    drawerHeader: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-start',
        padding: '0 8px',
        backgroundColor: 'primary.main',
    },
};

const shortcuts = {
    General: {
        'Ctrl + F1': 'Open Viewer',
        'Ctrl + F2': 'Open API',
        'Ctrl + F3': 'Open Converter',
        'Ctrl + F4': 'Open Validator',
        'Ctrl + F5': 'Open Settings',
        'Ctrl + F6': 'Open About',
        'Ctrl + /': 'Open Shortcuts',
        'Ctrl + S': 'Save Settings/Filter/etc.',
        'Ctrl + Scroll/+/-': 'Zoom In/Out',
        'Ctrl + 0': 'Reset Zoom',
        Escape: 'Escape/Cancel/Close',
        F11: 'Toggle Fullscreen',
    },
    Viewer: {
        'Ctrl + O': 'Open a new file',
        'Ctrl + `': 'Toggle opened dataset selection',
        'Ctrl + R': 'Reload dataset',
        'Ctrl + G': 'Go to line or column',
        'Ctrl + F': 'Filter data',
        'Ctrl + Alt + F': 'Reset filter',
        'Ctrl + Shift + F': 'Search data',
        'Ctrl + P': 'Pin columns',
        'Ctrl + E': 'Column visibility',
        'Ctrl + T': 'Sort columns',
        'Ctrl + S': 'Select files to compare',
        'Ctrl + V': 'Validate dataset',
        'Ctrl + I': 'Dataset information',
        'Ctrl + L': 'Open command line',
        'Ctrl + C': 'Copy selected cells',
        'Ctrl + Alt + C': 'Copy selected cells with headers',
        'Ctrl + Arrows': 'Navigate to edges of table',
        'Ctrl/Shift + Dataset Name': 'Split screen horizontally/vertically',
    },
    Compare: {
        'Ctrl + S': 'Select files to compare',
        'Ctrl + T': 'Toggle horizontal/vertical view',
        'Ctrl + F': 'Filter data',
        'Ctrl + I': 'List All Issues',
        'Ctrl + R': 'Refresh Compare',
    },
};

const Shortcuts: React.FC<{
    open: boolean;
    onClose: () => void;
}> = ({ open, onClose }) => {
    return (
        <Drawer
            open={open}
            onClose={onClose}
            sx={styles.drawer}
            slotProps={{ paper: { sx: styles.paper } }}
            anchor="right"
        >
            <Box tabIndex={0} role="button">
                <Box sx={styles.drawerHeader}>
                    <IconButton onClick={onClose}>
                        <ChevronRightIcon />
                    </IconButton>
                    <Typography variant="h6" sx={styles.headerTitle}>
                        Shortcuts
                    </Typography>
                </Box>
                <Divider />
                <Table>
                    <TableBody>
                        {Object.keys(shortcuts).map((category) => {
                            return (
                                <React.Fragment key={category}>
                                    <TableRow>
                                        <TableCell colSpan={2}>
                                            <Typography variant="h6">
                                                {category}
                                            </Typography>
                                        </TableCell>
                                    </TableRow>
                                    {Object.keys(shortcuts[category]).map(
                                        (shortcut) => {
                                            return (
                                                <TableRow key={shortcut}>
                                                    <TableCell
                                                        sx={styles.shortcut}
                                                    >
                                                        {shortcut}
                                                    </TableCell>
                                                    <TableCell>
                                                        {
                                                            shortcuts[category][
                                                                shortcut
                                                            ]
                                                        }
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        },
                                    )}
                                </React.Fragment>
                            );
                        })}
                    </TableBody>
                </Table>
            </Box>
        </Drawer>
    );
};

export default Shortcuts;
