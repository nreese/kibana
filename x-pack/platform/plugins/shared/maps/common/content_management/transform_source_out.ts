/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import { SOURCE_TYPES } from '../constants';
import type {
  AbstractESAggSourceDescriptor,
  AbstractESJoinSourceDescriptor,
  AbstractESSourceDescriptor,
  AggDescriptor,
  EMSFileSourceDescriptor,
  EMSTMSSourceDescriptor,
  ESDistanceSourceDescriptor,
  ESGeoGridSourceDescriptor,
  ESGeoLineSourceDescriptor,
  ESPewPewSourceDescriptor,
  ESQLSourceDescriptor,
  ESSearchSourceDescriptor,
  ESTermSourceDescriptor,
  KibanaTilemapSourceDescriptor,
  MVTFieldDescriptor,
  SourceDescriptor,
  TiledSingleLayerVectorSourceDescriptor,
  WMSSourceDescriptor,
  XYZTMSSourceDescriptor,
} from '../../server';
import type { MaybeLegacyCamelCased } from './is_maps_owned_source';
import { isMapsOwnedSource } from './is_maps_owned_source';

/*
 * Stored source keys are snake_case or legacy camelCase. Output keys are snake_case.
 * Each key is read from its snake_case spelling first and its camelCase spelling second.
 * Stored source may also contain legacy or client-only keys that are not in the current schema.
 * Output only contains the keys defined in the source schema.
 * Sources not owned by maps are returned as stored.
 *
 * Required multi-word keys are cast: either spelling may be missing from the stored type,
 * but the stored source is expected to contain one of them.
 */

export function transformSourceOut(source: object): SourceDescriptor {
  if (!isMapsOwnedSource(source)) {
    // sources from source registry
    return source as SourceDescriptor;
  }
  switch (source.type) {
    case SOURCE_TYPES.EMS_FILE:
      return transformEMSFileSourceOut(source);
    case SOURCE_TYPES.EMS_TMS:
      return transformEMSTMSSourceOut(source);
    case SOURCE_TYPES.EMS_XYZ:
      return transformXYZTMSSourceOut(source);
    case SOURCE_TYPES.KIBANA_TILEMAP:
      return transformKibanaTilemapSourceOut();
    case SOURCE_TYPES.WMS:
      return transformWMSSourceOut(source);
    case SOURCE_TYPES.MVT_SINGLE_LAYER:
      return transformMVTSingleLayerSourceOut(source);
    case SOURCE_TYPES.ES_SEARCH:
      return transformESSearchSourceOut(source);
    case SOURCE_TYPES.ESQL:
      return transformESQLSourceOut(source);
    case SOURCE_TYPES.ES_GEO_GRID:
      return transformESGeoGridSourceOut(source);
    case SOURCE_TYPES.ES_GEO_LINE:
      return transformESGeoLineSourceOut(source);
    case SOURCE_TYPES.ES_PEW_PEW:
      return transformESPewPewSourceOut(source);
    case SOURCE_TYPES.ES_DISTANCE_SOURCE:
      return transformESDistanceSourceOut(source);
    case SOURCE_TYPES.ES_TERM_SOURCE:
      return transformESTermSourceOut(source);
  }
}

// ---------------------------------------------------------------- EMS and raster sources
function transformEMSFileSourceOut(
  source: MaybeLegacyCamelCased<EMSFileSourceDescriptor>
): EMSFileSourceDescriptor {
  const tooltipProperties = source.tooltip_properties ?? source.tooltipProperties;
  return {
    type: SOURCE_TYPES.EMS_FILE,
    id: source.id,
    ...(tooltipProperties !== undefined && { tooltip_properties: tooltipProperties }),
  };
}

function transformEMSTMSSourceOut(
  source: MaybeLegacyCamelCased<EMSTMSSourceDescriptor>
): EMSTMSSourceDescriptor {
  const isAutoSelect = source.is_auto_select ?? source.isAutoSelect;
  const lightModeDefault = source.light_mode_default ?? source.lightModeDefault;
  return {
    type: SOURCE_TYPES.EMS_TMS,
    ...(source.id !== undefined && { id: source.id }),
    ...(isAutoSelect !== undefined && { is_auto_select: isAutoSelect }),
    ...(lightModeDefault !== undefined && { light_mode_default: lightModeDefault }),
  };
}

function transformXYZTMSSourceOut(
  source: MaybeLegacyCamelCased<XYZTMSSourceDescriptor>
): XYZTMSSourceDescriptor {
  return {
    type: SOURCE_TYPES.EMS_XYZ,
    url_template: (source.url_template ?? source.urlTemplate) as string,
  };
}

function transformKibanaTilemapSourceOut(): KibanaTilemapSourceDescriptor {
  return { type: SOURCE_TYPES.KIBANA_TILEMAP };
}

function transformWMSSourceOut(
  source: MaybeLegacyCamelCased<WMSSourceDescriptor>
): WMSSourceDescriptor {
  return {
    type: SOURCE_TYPES.WMS,
    service_url: (source.service_url ?? source.serviceUrl) as string,
    layers: source.layers,
    styles: source.styles,
  };
}

function transformMVTFieldOut(field: MVTFieldDescriptor): MVTFieldDescriptor {
  return { name: field.name, type: field.type };
}

function transformMVTSingleLayerSourceOut(
  source: MaybeLegacyCamelCased<TiledSingleLayerVectorSourceDescriptor>
): TiledSingleLayerVectorSourceDescriptor {
  const maxSourceZoom = source.max_source_zoom ?? source.maxSourceZoom;
  const tooltipProperties = source.tooltip_properties ?? source.tooltipProperties;
  return {
    type: SOURCE_TYPES.MVT_SINGLE_LAYER,
    layer_name: (source.layer_name ?? source.layerName) as string,
    url_template: (source.url_template ?? source.urlTemplate) as string,
    min_source_zoom: (source.min_source_zoom ?? source.minSourceZoom) as number,
    ...(maxSourceZoom !== undefined && { max_source_zoom: maxSourceZoom }),
    ...(Array.isArray(source.fields) && { fields: source.fields.map(transformMVTFieldOut) }),
    ...(tooltipProperties !== undefined && { tooltip_properties: tooltipProperties }),
  };
}

// ---------------------------------------------------------------- Elasticsearch sources
function transformBaseESSourceOut(
  source: MaybeLegacyCamelCased<AbstractESSourceDescriptor>
): AbstractESSourceDescriptor {
  const applyForceRefresh = source.apply_force_refresh ?? source.applyForceRefresh;
  const applyGlobalQuery = source.apply_global_query ?? source.applyGlobalQuery;
  const applyGlobalTime = source.apply_global_time ?? source.applyGlobalTime;
  return {
    id: source.id,
    index_pattern_id: (source.index_pattern_id ?? source.indexPatternId) as string,
    ...(applyForceRefresh !== undefined && { apply_force_refresh: applyForceRefresh }),
    ...(applyGlobalQuery !== undefined && { apply_global_query: applyGlobalQuery }),
    ...(applyGlobalTime !== undefined && { apply_global_time: applyGlobalTime }),
  };
}

function transformAggOut(agg: AggDescriptor): AggDescriptor {
  return {
    type: agg.type,
    ...('field' in agg && agg.field !== undefined && { field: agg.field }),
    ...(agg.label !== undefined && { label: agg.label }),
    ...('percentile' in agg && agg.percentile !== undefined && { percentile: agg.percentile }),
    ...(agg.mask && { mask: { operator: agg.mask.operator, value: agg.mask.value } }),
  } as AggDescriptor;
}

function transformBaseESAggSourceOut(
  source: MaybeLegacyCamelCased<AbstractESAggSourceDescriptor>
): AbstractESAggSourceDescriptor {
  return {
    ...transformBaseESSourceOut(source),
    ...(Array.isArray(source.metrics) && { metrics: source.metrics.map(transformAggOut) }),
  };
}

function transformESSearchSourceOut(
  source: MaybeLegacyCamelCased<ESSearchSourceDescriptor>
): ESSearchSourceDescriptor {
  const filterByMapBounds = source.filter_by_map_bounds ?? source.filterByMapBounds;
  const scalingType = source.scaling_type ?? source.scalingType;
  const sortField = source.sort_field ?? source.sortField;
  const sortOrder = source.sort_order ?? source.sortOrder;
  const topHitsGroupByTimeseries =
    source.top_hits_group_by_timeseries ?? source.topHitsGroupByTimeseries;
  const topHitsSplitField = source.top_hits_split_field ?? source.topHitsSplitField;
  const topHitsSize = source.top_hits_size ?? source.topHitsSize;
  const tooltipProperties = source.tooltip_properties ?? source.tooltipProperties;
  return {
    ...transformBaseESSourceOut(source),
    type: SOURCE_TYPES.ES_SEARCH,
    geo_field: (source.geo_field ?? source.geoField) as string,
    ...(filterByMapBounds !== undefined && { filter_by_map_bounds: filterByMapBounds }),
    ...(scalingType !== undefined && { scaling_type: scalingType }),
    ...(sortField !== undefined && { sort_field: sortField }),
    ...(sortOrder !== undefined && { sort_order: sortOrder }),
    ...(topHitsGroupByTimeseries !== undefined && {
      top_hits_group_by_timeseries: topHitsGroupByTimeseries,
    }),
    ...(topHitsSplitField !== undefined && { top_hits_split_field: topHitsSplitField }),
    ...(topHitsSize !== undefined && { top_hits_size: topHitsSize }),
    ...(tooltipProperties !== undefined && { tooltip_properties: tooltipProperties }),
  };
}

function transformESQLSourceOut(
  source: MaybeLegacyCamelCased<ESQLSourceDescriptor>
): ESQLSourceDescriptor {
  const applyForceRefresh = source.apply_force_refresh ?? source.applyForceRefresh;
  const dateField = source.date_field ?? source.dateField;
  const geoField = source.geo_field ?? source.geoField;
  const narrowByMapBounds = source.narrow_by_map_bounds ?? source.narrowByMapBounds;
  const narrowByGlobalSearch = source.narrow_by_global_search ?? source.narrowByGlobalSearch;
  const narrowByGlobalTime = source.narrow_by_global_time ?? source.narrowByGlobalTime;
  return {
    type: SOURCE_TYPES.ESQL,
    id: source.id,
    esql: source.esql,
    ...(applyForceRefresh !== undefined && { apply_force_refresh: applyForceRefresh }),
    ...(dateField !== undefined && { date_field: dateField }),
    ...(geoField !== undefined && { geo_field: geoField }),
    ...(narrowByMapBounds !== undefined && { narrow_by_map_bounds: narrowByMapBounds }),
    ...(narrowByGlobalSearch !== undefined && { narrow_by_global_search: narrowByGlobalSearch }),
    ...(narrowByGlobalTime !== undefined && { narrow_by_global_time: narrowByGlobalTime }),
    ...(source.resolution !== undefined && { resolution: source.resolution }),
  };
}

function transformESGeoGridSourceOut(
  source: MaybeLegacyCamelCased<ESGeoGridSourceDescriptor>
): ESGeoGridSourceDescriptor {
  return {
    ...transformBaseESAggSourceOut(source),
    type: SOURCE_TYPES.ES_GEO_GRID,
    geo_field: (source.geo_field ?? source.geoField) as string,
    request_type: (source.request_type ??
      source.requestType) as ESGeoGridSourceDescriptor['request_type'],
    resolution: source.resolution,
  };
}

function transformESGeoLineSourceOut(
  source: MaybeLegacyCamelCased<ESGeoLineSourceDescriptor>
): ESGeoLineSourceDescriptor {
  const groupByTimeseries = source.group_by_timeseries ?? source.groupByTimeseries;
  const lineSimplificationSize = source.line_simplification_size ?? source.lineSimplificationSize;
  const splitField = source.split_field ?? source.splitField;
  const sortField = source.sort_field ?? source.sortField;
  return {
    ...transformBaseESAggSourceOut(source),
    type: SOURCE_TYPES.ES_GEO_LINE,
    geo_field: (source.geo_field ?? source.geoField) as string,
    ...(groupByTimeseries !== undefined && { group_by_timeseries: groupByTimeseries }),
    ...(lineSimplificationSize !== undefined && {
      line_simplification_size: lineSimplificationSize,
    }),
    ...(splitField !== undefined && { split_field: splitField }),
    ...(sortField !== undefined && { sort_field: sortField }),
  };
}

function transformESPewPewSourceOut(
  source: MaybeLegacyCamelCased<ESPewPewSourceDescriptor>
): ESPewPewSourceDescriptor {
  return {
    ...transformBaseESAggSourceOut(source),
    type: SOURCE_TYPES.ES_PEW_PEW,
    dest_geo_field: (source.dest_geo_field ?? source.destGeoField) as string,
    source_geo_field: (source.source_geo_field ?? source.sourceGeoField) as string,
  };
}

// ---------------------------------------------------------------- Elasticsearch join sources
function transformBaseESJoinSourceOut(
  source: MaybeLegacyCamelCased<AbstractESJoinSourceDescriptor>
): Omit<AbstractESJoinSourceDescriptor, 'type'> {
  // where_query contains Elasticsearch DSL. Contents must be returned as stored.
  const whereQuery = source.where_query ?? source.whereQuery;
  return {
    ...transformBaseESAggSourceOut(source),
    ...(whereQuery !== undefined && { where_query: whereQuery }),
  };
}

function transformESDistanceSourceOut(
  source: MaybeLegacyCamelCased<ESDistanceSourceDescriptor>
): ESDistanceSourceDescriptor {
  return {
    ...transformBaseESJoinSourceOut(source),
    type: SOURCE_TYPES.ES_DISTANCE_SOURCE,
    distance: source.distance,
    geo_field: (source.geo_field ?? source.geoField) as string,
  };
}

function transformESTermSourceOut(
  source: MaybeLegacyCamelCased<ESTermSourceDescriptor>
): ESTermSourceDescriptor {
  return {
    ...transformBaseESJoinSourceOut(source),
    type: SOURCE_TYPES.ES_TERM_SOURCE,
    term: source.term,
    ...(source.size !== undefined && { size: source.size }),
  };
}
