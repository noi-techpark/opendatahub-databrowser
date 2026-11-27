// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { MaybeRef } from 'vue';
import { DomainWithOpenApiDocument } from '../../openApi/types';

export interface Deprecation {
  pathToDeprecation: string;
  description: string;
}

export interface DeprecationInfo {
  propertyPath: PropertyPath;
  deprecations: Deprecation[];
}

export interface ReferenceInfo {
  label?: string;
  from?: string;
  origin: string;
  url: string;
  referenceDetailViewUrls: { url: string; reference?: string }[];
}

export interface BasePropertyConfig {
  title: string;
  component: string;
  params?: Record<string, string>;
  class?: string;
  style?: {
    widthInPx?: number;
  };
  tooltip?: string;
  required?: boolean;
  deprecationInfo?: DeprecationInfo[];
  referenceInfo?: ReferenceInfo;
  nullable?: boolean;
  hidden?: boolean;
}

/**
 * A property path is a string that represents the path to a property.
 *
 * For example the path to the property "name" of the object "person" is
 * "person.name".
 *
 * A PropertyPath may also contain placeholders for dynamic path parameters,
 * e.g. for the language. They are denoted by curly braces, e.g.:
 * "person.{language}.name"
 */
// TODO: should this rather be a string array? That would make it easier to
// parse and handle the path
export type PropertyPath = string;

/**
 * A target property name is a string that represents the name of a property
 * in the mapped object.
 */
export type TargetPropertyName = string;

export type ObjectMapping = Record<TargetPropertyName, PropertyPath>;

export interface ObjectPropertyConfig {
  objectMapping: ObjectMapping;
  arrayMapping?: never;
}

export interface ArrayMapping {
  // Name of the target attribute / property
  targetPropertyName: string;
  // Path to the parent object
  pathToParent: PropertyPath;
  // LEGACY: Flat object mapping for simple array items
  // If objectMapping is undefined or empty, then the object defined by parentPath
  // is passed to the component as it is. This is useful e.g. for an array
  // of simple types (strings, number or booleans)
  // NOTE: objectMapping and properties are mutually exclusive
  objectMapping?: ObjectMapping;
  // NEW: Nested property configurations for complex array items
  // Allows defining how each field within array items should be rendered
  // NOTE: objectMapping and properties are mutually exclusive
  // If properties is defined, objectMapping must be undefined
  properties?: PropertyConfig[];
}

export interface ArrayPropertyConfig {
  objectMapping?: never;
  arrayMapping: ArrayMapping;
}

export type PropertyConfig = (ObjectPropertyConfig | ArrayPropertyConfig) &
  BasePropertyConfig;

export interface FilterConfig {
  name: string;
  component: string;
  params?: Record<string, unknown>;
}

export interface SubElement {
  objectPath: string;
  elements: DetailElements | EditElements;
}

export type ListElements = PropertyConfig & {
  // Whether the column header offers sorting and filtering by the column's
  // property; both default to true
  sortable?: boolean;
  filterable?: boolean;
};

export interface SubCategoryElement {
  name: string;
  properties: PropertyConfig[];
}

export interface DetailElements {
  name: string;
  slug: string;
  visible?: boolean;
  subcategories: SubCategoryElement[];
  subElements?: SubElement[];
}

export interface EditElements {
  name: string;
  slug: string;
  subcategories: SubCategoryElement[];
  visible?: boolean;
  subElements?: SubElement[];
}

export type PathSegments = string[];

export interface DatasetRoute {
  domain: DatasetDomain;
  pathSegments: PathSegments;
  id?: string;
}

export interface DatasetDescription {
  title?: string;
  subtitle?: string;
  description?: string;
}

export interface BaseViewConfig {
  defaultQueryParams?: Record<string, string>;
}

export interface ListViewConfig extends BaseViewConfig {
  elements: ListElements[];
  // Names of registered row actions, offered after the fixed ones
  rowActions?: string[];
}
export interface DetailViewConfig extends BaseViewConfig {
  elements: DetailElements[];
}
export interface EditViewConfig extends BaseViewConfig {
  elements: EditElements[];
}
export interface NewViewConfig extends BaseViewConfig {
  elements: EditElements[];
}
export type RawViewConfig = BaseViewConfig;

export type ViewConfig =
  | ListViewConfig
  | DetailViewConfig
  | EditViewConfig
  | NewViewConfig
  | RawViewConfig;

export interface Operation {
  rolesAllowed: string[];
}

export type DatasetConfigSource = 'any' | 'embedded' | 'generated' | 'user';

export interface DatasetConfig {
  source: DatasetConfigSource;
  baseUrl: string;
  route: DatasetRoute;
  description: DatasetDescription;
  views?: {
    detail?: DetailViewConfig;
    edit?: EditViewConfig;
    new?: NewViewConfig;
    raw?: RawViewConfig;
    table?: ListViewConfig;
  };
  operations?: {
    readAll?: Operation;
    read?: Operation;
    create?: Operation;
    update?: Operation;
    delete?: Operation;
  };
}

export type ViewKey = keyof Required<DatasetConfig>['views'];

export type ViewValue = Required<DatasetConfig>['views'];

export type ViewFlags = Record<`is${Capitalize<ViewKey>}View`, boolean>;

export type OperationKey = keyof Required<DatasetConfig>['operations'];

export type Operations = NonNullable<DatasetConfig['operations']>;

export type AnyDomain = string;

export type DatasetDomain =
  | DomainWithOpenApiDocument
  // In case there is a URL parameter for the domain, but the domain is not known
  | 'unknown'
  // In case the current URL is not related to datasets
  | 'no-dataset-domain-in-url';
export type DatasetPath = string[];
export type DatasetId = string;
export interface DatasetQuery {
  raw: Record<string, string | null | (string | null)[]>;
  stringified: Record<string, string>;
  default: Record<string, string>;
  preferred?: Record<string, string>;
  // The fixed query of a catalog distribution, applied to table requests
  // and not part of the route query
  fixed?: Record<string, string | string[]>;
}

export interface DatasetLocation {
  // datasetDomain: DatasetDomain;
  datasetPath: DatasetPath;
  datasetQuery: DatasetQuery;
  // datasetId?: DatasetId;
  // The full path including base url, path, query and hash
  fullPath: string;
}

export type CandidateConfig = {
  rank: number;
  config: DatasetConfig;
};

export type RouteDomain = string | undefined;
export type RouteQuery = Record<string, string | null | (string | null)[]>;
export type RoutePath = string[];
export type RouteId = string | undefined;
export type RouteName = string | undefined;

export interface RouteLocation {
  routeDomain: RouteDomain;
  routePath: RoutePath;
  routeQuery: RouteQuery;
  routeId: RouteId;
  routeName: RouteName;
  routeFixedQuery?: Record<string, string | string[]>;
}

export type ToMaybeRefs<T = unknown> = {
  [K in keyof T]: MaybeRef<T[K]>;
};
