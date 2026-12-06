export const modals = {
    GOTO: 'GOTO',
    COMMANDLINE: 'COMMANDLINE',
    HELP: 'HELP',
    DATASETINFO: 'DATASETINFO',
    FILTER: 'FILTER',
    APPUPDATE: 'APPUPDATE',
    EDITAPI: 'EDITAPI',
    ERROR: 'ERROR',
    VARIABLEINFO: 'VARIABLEINFO',
    MASK: 'MASK',
    SORTING: 'SORTING',
    IDCOLUMNS: 'IDCOLUMNS',
    VALIDATOR: 'VALIDATOR',
    SELECTCOMPARE: 'SELECTCOMPARE',
    DEVELOPER: 'DEVELOPER',
} as const;

export const paths = {
    SELECT: '/select',
    VIEWFILE: '/viewFile',
    API: '/api',
    SETTINGS: '/settings',
    ABOUT: '/about',
    CONVERTER: '/converter',
    VALIDATOR: '/validator',
    DEFINEXML: '/definexml',
    COMPARE: '/compare',
} as const;

export const mainTaskTypes = {
    CONVERT: 'convert',
    VALIDATE: 'validate',
    COMPARE: 'compare',
} as const;

export const inputFileExtension = [
    'xpt',
    'sas7bdat',
    'sav',
    'dta',
    'zsav',
    'por',
    'json',
    'ndjson',
    'dsjc',
    'rdata',
    'rds',
] as const;

export const themePalettes = {
    normal: 'Default',
    solarized: 'Solarized',
    github: 'GitHub',
    oneDark: 'One Dark',
    dracula: 'Dracula',
    matcha: 'Matcha',
    catppuccin: 'Catppuccin',
} as const;

export type ModalType = (typeof modals)[keyof typeof modals];
export type AllowedPathnames = (typeof paths)[keyof typeof paths];
export type MainTaskType = (typeof mainTaskTypes)[keyof typeof mainTaskTypes];
