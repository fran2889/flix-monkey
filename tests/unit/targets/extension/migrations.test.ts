/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { Logger, runMigrations, WebExtensionAdapter } = vi.hoisted(() => ({
    Logger: vi.fn(),
    runMigrations: vi.fn(),
    WebExtensionAdapter: vi.fn(),
}));

vi.mock('../../../../src/core/logger.js', () => ({ Logger }));
vi.mock('../../../../src/core/migrations.js', () => ({ runMigrations }));
vi.mock('../../../../src/platform/webextension.ts', () => ({ WebExtensionAdapter }));

describe('createExtensionMigrationExecutor', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('shares one in-flight migration run with concurrent callers', async () => {
        let resolveMigrations: () => void = () => {};
        const migrationsComplete = new Promise<void>(resolve => {
            resolveMigrations = resolve;
        });
        runMigrations.mockReturnValueOnce(migrationsComplete);

        const { createExtensionMigrationExecutor } = await import('../../../../src/targets/extension/migrations.js');
        const executeMigrations = createExtensionMigrationExecutor();

        const first = executeMigrations();
        const second = executeMigrations();

        expect(runMigrations).toHaveBeenCalledOnce();
        expect(first).toBe(second);

        resolveMigrations();
        await expect(first).resolves.toBeUndefined();
        await expect(second).resolves.toBeUndefined();
    });

    it('retries with a fresh migration run after a rejected run', async () => {
        runMigrations.mockRejectedValueOnce(new Error('storage unavailable')).mockResolvedValueOnce(undefined);

        const { createExtensionMigrationExecutor } = await import('../../../../src/targets/extension/migrations.js');
        const executeMigrations = createExtensionMigrationExecutor();

        const first = executeMigrations();
        await expect(first).rejects.toThrow('storage unavailable');

        const second = executeMigrations();
        await expect(second).resolves.toBeUndefined();

        expect(second).not.toBe(first);
        expect(runMigrations).toHaveBeenCalledTimes(2);
        expect(WebExtensionAdapter).toHaveBeenCalledTimes(2);
        expect(Logger).toHaveBeenCalledTimes(2);
    });

    it('keeps sharing a successful migration run with later callers', async () => {
        runMigrations.mockResolvedValueOnce(undefined);

        const { createExtensionMigrationExecutor } = await import('../../../../src/targets/extension/migrations.js');
        const executeMigrations = createExtensionMigrationExecutor();

        const first = executeMigrations();
        await expect(first).resolves.toBeUndefined();

        const later = executeMigrations();
        await expect(later).resolves.toBeUndefined();

        expect(later).toBe(first);
        expect(runMigrations).toHaveBeenCalledOnce();
    });
});
