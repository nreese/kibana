/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import type { CamelCasedProperties } from 'type-fest';
import { SOURCE_TYPES } from '../constants';
import type {
  DiscriminatedSourceDescriptor,
  ESDistanceSourceDescriptor,
  ESTermSourceDescriptor,
} from '../../server';

type MultiWordKey<T> = {
  [Key in keyof T]: Key extends `${string}_${string}` ? Key : never;
}[keyof T];

/**
 * Stored source state. Multi-word keys are snake_case, or camelCase in state saved before
 * source descriptors were snake_cased, so both spellings are optional.
 */
export type MaybeLegacyCamelCased<T> = T extends unknown
  ? Omit<T, MultiWordKey<T>> &
      Partial<Pick<T, MultiWordKey<T>>> &
      Partial<CamelCasedProperties<Pick<T, MultiWordKey<T>>>>
  : never;

export type StoredMapsOwnedSource = MaybeLegacyCamelCased<
  DiscriminatedSourceDescriptor | ESDistanceSourceDescriptor | ESTermSourceDescriptor
>;

// Sources with a maps-defined as-code schema. Only these get snake_case/camelCase key conversion.
// Sources owned by other plugins (ML_ANOMALIES, TABLE_SOURCE, GEOJSON_FILE) are passed through as stored.
const MAPS_OWNED_SOURCE_TYPES: Record<StoredMapsOwnedSource['type'], true> = {
  [SOURCE_TYPES.EMS_FILE]: true,
  [SOURCE_TYPES.EMS_TMS]: true,
  [SOURCE_TYPES.EMS_XYZ]: true,
  [SOURCE_TYPES.ES_GEO_GRID]: true,
  [SOURCE_TYPES.ES_GEO_LINE]: true,
  [SOURCE_TYPES.ES_PEW_PEW]: true,
  [SOURCE_TYPES.ES_SEARCH]: true,
  [SOURCE_TYPES.ESQL]: true,
  [SOURCE_TYPES.KIBANA_TILEMAP]: true,
  [SOURCE_TYPES.MVT_SINGLE_LAYER]: true,
  [SOURCE_TYPES.WMS]: true,
  [SOURCE_TYPES.ES_DISTANCE_SOURCE]: true,
  [SOURCE_TYPES.ES_TERM_SOURCE]: true,
};

export function isMapsOwnedSource(source: unknown): source is StoredMapsOwnedSource {
  return (
    typeof source === 'object' &&
    source !== null &&
    'type' in source &&
    typeof source.type === 'string' &&
    Object.hasOwn(MAPS_OWNED_SOURCE_TYPES, source.type)
  );
}
