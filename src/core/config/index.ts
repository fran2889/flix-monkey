/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */

export type {
    ActionConfigField,
    ActionKey,
    ConfigField,
    ConfigFieldKey,
    ConfigValueType,
    GroupKey,
    RowLabelKey,
    SelectOption,
    SettingConfigField,
    SettingKey,
} from './config-fields';
export {
    CONFIG_DEFAULTS,
    CONFIG_FIELDS,
    GROUPS,
    isActionField,
    isCompleteSettingsMap,
    isSecretField,
    isSettingField,
    resolveSettingValues,
    ROW_LABELS,
    validateSettingValue,
} from './config-fields';
export type { ConfigKey } from './config-manager';
export { ConfigManager } from './config-manager';
