import { app, IpcMainInvokeEvent } from 'electron';
import { ILocalStore, ValidationRunReport } from '@interfaces/common';
import path from 'path';
import fs from 'fs';
import { migrationCheck, readJsonFileSafe } from './migrations';

class StoreManager {
    private storePath: string = '';

    private reportsPath: string = '';

    constructor() {
        const userDataPath = app.getPath('userData');
        this.storePath = path.join(userDataPath, 'store.json');
        this.reportsPath = path.join(userDataPath, 'reports.json');

        // Ensure both store and reports files exist
        if (!fs.existsSync(this.storePath)) {
            fs.writeFileSync(this.storePath, JSON.stringify({}));
        }
        if (!fs.existsSync(this.reportsPath)) {
            fs.writeFileSync(this.reportsPath, JSON.stringify({}));
        }

        migrationCheck({
            storePath: this.storePath,
            reportsPath: this.reportsPath,
        });
    }

    private readReports = (): { [id: string]: ValidationRunReport } =>
        readJsonFileSafe<{ [id: string]: ValidationRunReport }>(
            this.reportsPath,
            {},
        );

    private writeReports = (reports: {
        [id: string]: ValidationRunReport;
    }): void => {
        fs.writeFileSync(this.reportsPath, JSON.stringify(reports));
    };

    save = async (_event: IpcMainInvokeEvent, store: ILocalStore) => {
        // Save the store to the store file
        fs.writeFileSync(this.storePath, JSON.stringify(store));
    };

    load = async () => {
        // Load the store from the store file
        return readJsonFileSafe<ILocalStore | Record<string, never>>(
            this.storePath,
            {},
        );
    };

    loadReports = async (): Promise<{ [id: string]: ValidationRunReport }> => {
        return this.readReports();
    };

    saveReport = async (
        _event: IpcMainInvokeEvent,
        report: ValidationRunReport,
    ): Promise<void> => {
        if (!report || !report.id) {
            return;
        }
        const reports = this.readReports();
        reports[report.id] = report;
        this.writeReports(reports);
    };

    removeReport = async (
        _event: IpcMainInvokeEvent,
        reportId: string,
    ): Promise<void> => {
        if (!reportId) {
            return;
        }
        const reports = this.readReports();
        if (reports[reportId]) {
            delete reports[reportId];
            this.writeReports(reports);
        }
    };
}

export default StoreManager;
