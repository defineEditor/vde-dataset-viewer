import fs from 'fs';
import { ValidationRunReport } from '@interfaces/common';

export interface MigrationContext {
    storePath: string;
    reportsPath: string;
}

export type StateMigration = (context: MigrationContext) => void;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Safely reads and parses a JSON file, returning fallback if missing or invalid.
 */
export const readJsonFileSafe = <T>(filePath: string, fallback: T): T => {
    try {
        if (!fs.existsSync(filePath)) {
            return fallback;
        }
        const raw = fs.readFileSync(filePath, 'utf-8').trim();
        if (!raw) {
            return fallback;
        }
        const parsed: unknown = JSON.parse(raw);
        return isPlainObject(parsed) ? (parsed as T) : fallback;
    } catch {
        return fallback;
    }
};

/**
 * Migrates legacy validation run reports from store.json into reports.json.
 */
export const migrateLegacyValidationReports: StateMigration = ({
    storePath,
    reportsPath,
}) => {
    const storeData = readJsonFileSafe<Record<string, unknown>>(storePath, {});
    const reduxStore = isPlainObject(storeData.reduxStore)
        ? storeData.reduxStore
        : null;
    const data =
        reduxStore && isPlainObject(reduxStore.data) ? reduxStore.data : null;
    const validator =
        data && isPlainObject(data.validator) ? data.validator : null;
    const legacyReports =
        validator && isPlainObject(validator.reports)
            ? (validator.reports as { [id: string]: ValidationRunReport })
            : null;

    if (!legacyReports || Object.keys(legacyReports).length === 0) {
        return;
    }

    const existingReports = readJsonFileSafe<{
        [id: string]: ValidationRunReport;
    }>(reportsPath, {});

    const mergedReports: { [id: string]: ValidationRunReport } = {
        ...legacyReports,
        ...existingReports,
    };

    fs.writeFileSync(reportsPath, JSON.stringify(mergedReports));

    if (validator) {
        validator.reports = {};
        fs.writeFileSync(storePath, JSON.stringify(storeData));
    }
};

const migrations: StateMigration[] = [migrateLegacyValidationReports];

/**
 * Runs all registered startup state migrations safely.
 */
export const migrationCheck = (
    context: MigrationContext,
    registeredMigrations: StateMigration[] = migrations,
): void => {
    registeredMigrations.forEach((migration) => {
        try {
            migration(context);
        } catch {
            // Keep application startup resilient if an individual migration fails
        }
    });
};
