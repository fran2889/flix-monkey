/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */
import { Logger } from '../../core/logger';
import { runMigrations } from '../../core/migrations';
import { WebExtensionAdapter } from '../../platform/webextension';

/**
 * Create an executor that shares one in-flight migration run among callers.
 * A rejected run is discarded so a later caller can retry.
 *
 * @returns A function that returns a Promise that resolves when migrations are complete
 */
export function createExtensionMigrationExecutor(): () => Promise<void> {
    let migrationPromise: Promise<void> | undefined;

    // eslint-disable-next-line @typescript-eslint/promise-function-async
    return () => {
        if (!migrationPromise) {
            const adapter = new WebExtensionAdapter();
            migrationPromise = runMigrations(adapter, new Logger(adapter)).catch(error => {
                migrationPromise = undefined;
                throw error;
            });
        }
        return migrationPromise;
    };
}
