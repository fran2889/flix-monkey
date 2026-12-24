/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */
import { CACHE_TTL_INFINITE } from '../constants';

const CACHE_TTL_ERROR = 'Cache duration must be -1 or a positive integer';

function validateCacheTtl(val: ConfigValueType | undefined): string | undefined {
    const raw = String(val ?? '');
    if (raw.trim() === '') return CACHE_TTL_ERROR;
    const n = Number(raw);
    return Number.isInteger(n) && (n >= 0 || n === -1) ? undefined : CACHE_TTL_ERROR;
}

/** Settings field groups for UI organization. */
export const GROUPS = {
    services: { label: 'Streaming Services', icon: '📺' },
    display: { label: 'Display Settings', icon: '🎨' },
    providers: { label: 'Rating Providers', icon: '📊' },
    fade: { label: 'Fade Settings', icon: '🌑' },
    cache: { label: 'Cache Settings', icon: '💾' },
    debug: { label: 'Debug', icon: '🐛' },
} as const;

/** Row label configurations for settings UI. */
export const ROW_LABELS = {
    services: { label: 'Show on', title: 'Enable ratings on these streaming services' },
    'ratings-display': { label: 'Show', title: 'Show these ratings on thumbnails' },
} as const;

export type GroupKey = keyof typeof GROUPS;
export type RowLabelKey = keyof typeof ROW_LABELS;

export type AllRowKeys = RowLabelKey | 'debug-settings';

/** Select option as a named tuple with value and label */
export type SelectOption = readonly [value: string, label: string];

/** Display metadata shared by every config field. */
interface ConfigFieldBase {
    key: string;
    label: string;
    group: GroupKey;
    title?: string;
    short?: boolean;
    disabled?: boolean;
    labelUrl?: string;
    suffix?: string;
}

/** Metadata shared by fields that store a user-configurable value. */
interface SettingFieldBase extends ConfigFieldBase {
    validate?: (val: ConfigValueType | undefined, allValues?: Record<string, unknown>) => string | undefined;
}

/** Checkbox field storing a boolean. */
interface CheckboxConfigField extends SettingFieldBase {
    type: 'checkbox';
    default: boolean;
    /**
     * Optional row id. Checkboxes sharing it render under one label; setting it
     * on a single checkbox also opts it out of the compact checkbox layout.
     */
    row?: AllRowKeys;
}

/** Free-text field storing a string. */
interface TextConfigField extends SettingFieldBase {
    type: 'text';
    default: string;
    /**
     * Marks a secret field such as an API key. Secret inputs render as masked
     * password fields.
     */
    secret?: boolean;
}

/** Select field storing one of its required options. */
interface SelectConfigField extends SettingFieldBase {
    type: 'select';
    default: string;
    options: readonly (string | SelectOption)[];
}

/** Button field that triggers a handler and stores no value. */
export interface ActionConfigField extends ConfigFieldBase {
    type: 'action';
    actionLabel: string;
}

/** Union of fields that store a user-configurable value. */
export type SettingConfigField = CheckboxConfigField | TextConfigField | SelectConfigField;

/** Discriminated union of every config field shape. */
export type ConfigField = SettingConfigField | ActionConfigField;

/** Type for config values based on their field type */
export type ConfigValueType = string | boolean;

/**
 * Narrows a field to an action field.
 *
 * @param field - Field to inspect.
 * @returns True when the field renders an action button.
 */
export function isActionField(field: ConfigField): field is ActionConfigField {
    return field.type === 'action';
}

/**
 * Narrows a field to one that stores a value.
 *
 * @param field - Field to inspect.
 * @returns True when the field is not an action field.
 */
export function isSettingField(field: ConfigField): field is SettingConfigField {
    return !isActionField(field);
}

/** All configurable field definitions. */
export const CONFIG_FIELDS = [
    {
        key: 'enableNetflix',
        label: 'Netflix',
        group: 'services',
        type: 'checkbox',
        default: true,
        row: 'services',
    },
    {
        key: 'enableHboMax',
        label: 'HBO Max',
        group: 'services',
        type: 'checkbox',
        default: true,
        row: 'services',
    },
    {
        key: 'enableDisneyPlus',
        label: 'Disney+',
        group: 'services',
        type: 'checkbox',
        default: true,
        row: 'services',
    },
    {
        key: 'overlayCorner',
        label: 'Badge Position',
        group: 'display',
        type: 'select',
        options: [
            ['top-left', 'Top Left'],
            ['top-right', 'Top Right'],
            ['bottom-left', 'Bottom Left'],
            ['bottom-right', 'Bottom Right'],
        ],
        default: 'top-left',
        title: 'Position of the rating badge on thumbnails',
    },
    {
        key: 'showImdbRating',
        label: 'IMDb',
        group: 'display',
        type: 'checkbox',
        default: true,
        row: 'ratings-display',
        disabled: true,
    },
    {
        key: 'apiClient',
        label: 'Rating Provider',
        group: 'providers',
        type: 'select',
        options: [
            ['agregarr', 'Agregarr'],
            ['omdb', 'OMDb'],
            ['xmdb', 'XMDb'],
        ],
        default: 'agregarr',
        title: 'Active rating provider. Agregarr requires no API key',
    },
    {
        key: 'omdbApiKey',
        label: 'OMDb API Key',
        group: 'providers',
        labelUrl: 'https://www.omdbapi.com/apikey.aspx',
        type: 'text',
        default: '',
        secret: true,
        title: 'Required for OMDb ratings',
        validate: (val: ConfigValueType | undefined, allValues?: Record<string, unknown>): string | undefined => {
            if (allValues?.apiClient !== 'omdb') return undefined;
            return String(val ?? '').length > 0 ? undefined : 'OMDb API Key is required';
        },
    },
    {
        key: 'xmdbApiKey',
        label: 'XMDb API Key',
        group: 'providers',
        labelUrl: 'https://xmdbapi.com/api-key',
        type: 'text',
        default: '',
        secret: true,
        title: 'Required for XMDb ratings',
        validate: (val: ConfigValueType | undefined, allValues?: Record<string, unknown>): string | undefined => {
            if (allValues?.apiClient !== 'xmdb') return undefined;
            return String(val ?? '').length > 0 ? undefined : 'XMDb API Key is required';
        },
    },
    {
        key: 'showMcRating',
        label: 'Metacritic',
        group: 'display',
        type: 'checkbox',
        default: false,
        row: 'ratings-display',
    },
    {
        key: 'showRtRating',
        label: 'Rotten Tomatoes',
        group: 'display',
        type: 'checkbox',
        default: false,
        row: 'ratings-display',
    },
    {
        key: 'enableFadeUnderRating',
        label: 'Fade below rating',
        group: 'fade',
        type: 'checkbox',
        default: false,
        title: 'Fade thumbnails with IMDb rating below the threshold',
    },
    {
        key: 'fadeRatingThreshold',
        label: 'Threshold',
        group: 'fade',
        type: 'text',
        default: '6.0',
        title: 'IMDb rating threshold (0.0-10.0)',
        short: true,
        validate: (val: ConfigValueType | undefined): string | undefined => {
            const raw = String(val ?? '');
            if (raw.trim() === '') return 'Fade threshold must be a number between 0 and 10';
            const n = Number(raw);
            return !Number.isNaN(n) && n >= 0.0 && n <= 10.0
                ? undefined
                : 'Fade threshold must be a number between 0 and 10';
        },
    },
    {
        key: 'enableFadeToggle',
        label: 'Allow override',
        group: 'fade',
        type: 'checkbox',
        default: false,
        title: 'Enable manual title fade toggle',
    },
    {
        key: 'cacheTtlRatedOldYear',
        label: 'Older Titles',
        group: 'cache',
        type: 'text',
        default: String(CACHE_TTL_INFINITE),
        title: 'Cache duration for titles released over a year ago. -1 = forever',
        validate: validateCacheTtl,
        suffix: 'days',
        short: true,
    },
    {
        key: 'cacheTtlRatedNewYear',
        label: 'Recent Titles',
        group: 'cache',
        type: 'text',
        default: '30',
        title: 'Cache duration for titles released within the last year',
        validate: validateCacheTtl,
        suffix: 'days',
        short: true,
    },
    {
        key: 'cacheTtlNoRating',
        label: 'No Rating',
        group: 'cache',
        type: 'text',
        default: '1',
        title: 'Cache duration for titles without a rating',
        validate: validateCacheTtl,
        suffix: 'days',
        short: true,
    },
    {
        key: 'debug',
        label: 'Debug logging',
        group: 'debug',
        type: 'checkbox',
        default: true,
        title: 'Show detailed logs in browser console',
        row: 'debug-settings',
    },
    {
        key: 'clearCache',
        type: 'action',
        group: 'debug',
        label: '',
        actionLabel: 'Clear Cache',
    },
    {
        key: 'clearCacheWithIds',
        type: 'action',
        group: 'debug',
        label: '',
        actionLabel: 'Clear Cache + IDs',
    },
    {
        key: 'resetClients',
        type: 'action',
        group: 'debug',
        label: '',
        actionLabel: 'Reset Providers',
    },
] as const satisfies readonly ConfigField[];

export type ConfigFieldKey = (typeof CONFIG_FIELDS)[number]['key'];

/**
 * Key of an action-type field. Action fields carry no stored value, so they
 * have no default and are excluded from {@link CONFIG_DEFAULTS}.
 */
export type ActionKey = Extract<(typeof CONFIG_FIELDS)[number], { type: 'action' }>['key'];

/** Key of a field that stores a user-configurable value. */
export type SettingKey = Exclude<ConfigFieldKey, ActionKey>;

const settingFieldsByKey = new Map<string, SettingConfigField>();
for (const field of CONFIG_FIELDS) {
    if (isSettingField(field)) settingFieldsByKey.set(field.key, field);
}

/**
 * Looks up the field definition for a setting key.
 *
 * @param key - Setting key to look up.
 * @returns The matching setting field, or undefined for unknown or action keys.
 */
export function getSettingField(key: string): SettingConfigField | undefined {
    return settingFieldsByKey.get(key);
}

/**
 * Normalizes a stored or form value to the field's string or boolean shape.
 *
 * @param field - Field definition for the value.
 * @param rawValue - Raw value read from storage or a form control.
 * @returns Normalized value, or undefined when the value cannot represent the field type.
 */
function normalizeSettingValue(field: SettingConfigField, rawValue: unknown): ConfigValueType | undefined {
    if (rawValue === undefined || rawValue === null) return undefined;
    if (field.type === 'checkbox') {
        if (typeof rawValue === 'boolean') return rawValue;
        const normalized = String(rawValue);
        if (normalized === 'true') return true;
        if (normalized === 'false') return false;
        return undefined;
    }
    if (typeof rawValue === 'string' || typeof rawValue === 'number') {
        return String(rawValue);
    }
    return undefined;
}

/**
 * Validates a candidate value using the field's type rules and custom validator.
 *
 * @param field - Field definition to validate against.
 * @param value - Candidate value to validate.
 * @param allValues - All candidate values, used by cross-field validators.
 * @returns Error message when invalid, or undefined when valid.
 */
export function validateSettingValue(
    field: SettingConfigField,
    value: ConfigValueType | undefined,
    allValues?: Record<string, unknown>
): string | undefined {
    const typeError = validateSettingType(field, value);
    return typeError ?? field.validate?.(value, allValues);
}

function validateSettingType(field: SettingConfigField, value: ConfigValueType | undefined): string | undefined {
    if (field.type === 'checkbox') {
        const validBoolean = typeof value === 'boolean' || value === 'true' || value === 'false';
        return validBoolean ? undefined : 'Value must be a boolean';
    }
    if (field.type === 'select') {
        const allowed = field.options.map(option => (typeof option === 'string' ? option : option[0]));
        return typeof value === 'string' && allowed.includes(value)
            ? undefined
            : 'Value must be one of the available options';
    }
    return value === undefined || typeof value === 'string' ? undefined : 'Value must be a string';
}

/**
 * Validates a stored or form value and falls back to the field default when invalid.
 *
 * @param field - Field definition to resolve against.
 * @param rawValue - Raw value read from storage or a form control.
 * @returns The normalized valid value, or the field default.
 */
export function resolveSettingValue(field: SettingConfigField, rawValue: unknown): ConfigValueType {
    const normalized = normalizeSettingValue(field, rawValue);
    if (normalized === undefined) return field.default;
    return validateSettingValue(field, normalized) === undefined ? normalized : field.default;
}

/**
 * Revalidates raw stored values for a list of setting fields.
 *
 * @param fields - Setting fields to resolve.
 * @param values - Raw values keyed by field key.
 * @returns Validated values keyed by field key, with invalid values replaced by defaults.
 */
export function resolveSettingValues(
    fields: readonly SettingConfigField[],
    values: Record<string, unknown>
): Record<string, ConfigValueType> {
    const resolved: Record<string, ConfigValueType> = {};
    for (const field of fields) {
        resolved[field.key] = resolveSettingValue(field, values[field.key]);
    }
    return resolved;
}

/**
 * Narrows a setting field to a masked secret field.
 *
 * @param field - Setting field to inspect.
 * @returns True when the field stores a secret such as an API key.
 */
export function isSecretField(field: SettingConfigField): field is TextConfigField & { secret: true } {
    return field.type === 'text' && field.secret === true;
}

const configDefaults: Partial<Record<ConfigFieldKey, ConfigValueType>> = {};
for (const field of CONFIG_FIELDS) {
    if (!isSettingField(field)) continue;
    configDefaults[field.key] = field.default;
}

/**
 * Checks that every settings-bearing field has a value in the defaults map.
 *
 * @param value - Candidate defaults map.
 * @returns True when every setting key is present.
 */
export function isCompleteSettingsMap(
    value: Partial<Record<ConfigFieldKey, ConfigValueType>>
): value is Record<SettingKey, ConfigValueType> {
    return CONFIG_FIELDS.every(field => !isSettingField(field) || Object.hasOwn(value, field.key));
}

// The defaults map is built from CONFIG_FIELDS, so this check cannot fail unless
// the field list and the map construction drift apart.
/* v8 ignore next 3 */
if (!isCompleteSettingsMap(configDefaults)) {
    throw new Error('CONFIG_DEFAULTS is missing a setting key');
}

/** Default values for all settings-bearing config fields. */
export const CONFIG_DEFAULTS: Record<SettingKey, ConfigValueType> = configDefaults;
