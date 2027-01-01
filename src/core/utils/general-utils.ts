/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */
import { IDLE_CALLBACK_TIMEOUT_MS } from '../constants';

/**
 * Error used at application boundaries. HTTP request failures may include the
 * request URL, response status, response body metadata, and Retry-After header.
 */
export class FlixMonkeyError extends Error {
    url: string | undefined;
    status: number | undefined;
    body: string | undefined;
    retryAfter: string | undefined;

    /**
     * Creates a FlixMonkeyError with optional request details.
     *
     * @param message - Error message.
     * @param [url] - Request URL if applicable.
     * @param [status] - HTTP status code if applicable.
     * @param [body] - Response body if applicable.
     */
    constructor(message: string, url?: string, status?: number, body?: string) {
        super(message);
        this.name = 'FlixMonkeyError';
        this.url = url;
        this.status = status;
        this.body = body;
        this.retryAfter = undefined;
    }
}

/**
 * Debounced wrapper that forwards its receiver and arguments to the wrapped function.
 */
export type DebouncedFunction<T extends (..._args: unknown[]) => unknown> = (
    this: unknown,
    ..._args: Parameters<T>
) => void;

/**
 * Creates a debounced function that delays invoking the input function until after
 * the specified wait time has elapsed since the last time the debounced function was invoked.
 *
 * @template T - Function type to debounce
 * @param func - Function to debounce
 * @param wait - Time in milliseconds to wait
 * @returns Debounced function
 */
export function debounce<T extends (..._args: unknown[]) => unknown>(func: T, wait: number): DebouncedFunction<T> {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    return function (this: unknown, ...args: Parameters<T>): void {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

/**
 * Schedules work with requestIdleCallback and its timeout when available;
 * otherwise schedules it with setTimeout.
 *
 * @param func - Function to execute when idle
 */
export function runIdle(func: () => void): void {
    if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(func, { timeout: IDLE_CALLBACK_TIMEOUT_MS });
    } else {
        setTimeout(func, 1);
    }
}
