# @itwin/scenes-client

## 0.22.2

### Patch Changes

- 2a1e2b9: Version-only release to configure npm trusted publishing.

## 0.22.1

### Patch Changes

- 5b1d8cf: Fix `SchemaVersion` and `SchemaData` so they work per kind when `K` is a union.

  Before, `SchemaVersion<SchemaKind>` was only `"1.0.0"`, so the default `SceneObject`, `SceneObjectCreate`, `SceneObjectUpdate`, `CreateSceneObjectOperation` and `UpdateSceneObjectOperation` types accepted only version `1.0.0`. A Cutout `2.0.0` object did not match `SceneObject`.

  - `SchemaVersion<K>` is now every version of every kind in `K`.
  - `SchemaData<K, V>` is now the data of every valid pair of a kind and a version.
  - `SceneObject<"Cutout">` is now `CutoutV1 | CutoutV2`, so it narrows by `version`.

## 0.22.0

### Minor Changes

- 90bc6e9: Add retry policy to `SceneClient`.

  **Behavior change:** transient failures are now retried by default (previously they surfaced after a single attempt). Pass `{ retry: { maxRetries: 0 } }` to restore single-attempt behavior.

  - Retries `429` for all requests, and `408`, `5xx` and network errors for idempotent requests (GET, PUT, DELETE) only.
  - Waits using the `Retry-After` header when present, otherwise exponential backoff with jitter.
  - Added `RetryOptions` type (`maxRetries`, `baseDelayMs`, `maxDelayMs`, `maxRetryAfterMs`) for clients to override defaults.
  - `SceneClient` constructor now accepts an options object (`{ baseUrl?: string, retry?: RetryOptions }`). The previous `baseUrl` string form is still supported.

## 0.21.0

### Minor Changes

- 84b1cc0: Add GlobalMapLayerSet v1.0.0 schema support

  - Update `SceneApiSchemas` interface to include GlobalMapLayerSet v1.0.0 schema
  - Add create types (`GlobalMapLayerSetCreate`/`GlobalMapLayerSetCreateV1`) and response types (`GlobalMapLayerSet`/`GlobalMapLayerSetV1`).

## 0.20.0

### Minor Changes

- 2024b1c: Support scene images.

  - Added scene image endpoints to `SceneClient`: `uploadSceneImage`, `getSceneImage`, and `deleteSceneImage`.
  - Added optional `image?: Link` property to `SceneMinimal` (and by extension `Scene`, `SceneWithLinks`, and `SceneListResponse` items), which points to the scene's small thumbnail image when one exists.

## 0.19.0

### Minor Changes

- 3f74c31: Support scene object images.

  - Added scene object image endpoints to `SceneClient`: `uploadObjectImage`, `getObjectImage`, and `deleteObjectImage`.
  - Added `ImageCreate`, `ImageResponse`, `ImageSize`, and `ImageContentType` types.
  - Added optional `image?: Link` property to `SceneObject`, which points to the object's small thumbnail image when one exists.
  - Add list of objects that support image uploads
    - Added `IMAGE_ENABLED_OBJECT_KINDS` constant and `ImageEnabledObjectKind` type.
    - Added `isImageEnabledObjectKind()` function to check if and object kind supports thumbnails before calling `uploadObjectImage`.

## 0.18.0

### Minor Changes

- f21f25b: Support scene shares.

  - Added scene share endpoints to `SceneClient`: `getSceneShare`, `getAllSceneShares`, `postSceneShare`, and `revokeSceneShare`.
  - Added scene share model types and response guards: `SceneShare`, `SceneShareCreate`, `SceneShareResponse`, `SceneShareListResponse`.
  - Added `isPubliclyShared: boolean` to the following response types, indicating whether the scene currently has at least one active public share:
    - `Scene`, `SceneMinimal`, `SceneWithLinks`, `SceneListResponse` items, and `SceneContext`
  - Documented scene shares in the README, including how to configure a `SceneClient` with a `shareKey` for unauthenticated read-only access.

## 0.17.1

### Patch Changes

- 20768da: Add `activityId` property to `ScenesApiError`, populated from a failed request's response headers when present.
  Consumers can share this value with iTwin Platform team to help diagnose a failed request.

## 0.17.0

### Minor Changes

- 4200a27: Add `visibility` property to `SceneCreate`, `SceneUpdate`, and `SceneMinimal` interfaces

  - Export `SceneVisibility` enum (`PRIVATE`, `ITWIN`) for the `visibility` property
  - Scenes default to `private` (only visible to creator or users with `SCENES_MANAGE` permission). Set to `iTwin` to make a scene visible to all iTwin members with `SCENES_READ` permission.

## 0.16.0

### Minor Changes

- d6b3498: **BREAKING:** Remove unused `parentId` property from `SceneCreate`, `SceneUpdate`, and `SceneMinimal` interfaces.
  Note: SceneObject `parentId` properties remain unchanged.

### Patch Changes

- b402c00: Package updates for GHSA-2v37-7h3g-55p8 fix.

## 0.15.0

### Minor Changes

- 83b33b1: **BREAKING CHANGE**: Remove `putScene` operation and related types (`PutSceneParams`, `SceneUpsert`).
  - Consumers can use `patchScene` to update scene metadata or `patchObjectsOperations` to make atomic changes to scene data.

## 0.14.3

### Patch Changes

- 18659bb: Add `lastModifiedById` to `Scene`, `SceneObject`, and `Tag` response interfaces. Tracks the id of the user who last made changes.

## 0.14.2

### Patch Changes

- e970f0b: Add optional `description` field to SceneObject interfaces. Enables detailed object descriptions alongside display names.

## 0.14.1

### Patch Changes

- 57dbc92: Standardize color representation

  - Update `ITwinDisplayStyleOptions` (`backgroundColor`, `monochromeColor`, `HiddenLineStyle.color`) to use `RgbColor` instead of `ColorDef`
  - Mark `ColorDef` in Expression Styling types as deprecated

## 0.14.0

### Minor Changes

- e972240: Add Cutout v2.0.0 schema support

  - Add `CutoutCreateV2` and `CutoutV2` types; `CutoutCreate` and `Cutout` latest aliases now point to v2.0.0 (v1 types remain available as `CutoutCreateV1`/`CutoutV1`)
  - Cutout v2 requires an `appliesTo` list to scope the cutout to specific scene objects, and a `cutout` field defining the clipping geometry as one of `PolygonSetCutout`, `PlaneCutout`, or `BoxCutout`
  - Added `Quaternion`, `ClippingPlane`, `ClippingPolygon`, and `ClippingBox` types

## 0.13.0

### Minor Changes

- 2ae912f: Add optional `version` to `RepositoryResource` scene object types.
  - Allows specifying a resource version for repositories that support versioning (e.g. an iModel changesetId).

### Patch Changes

- e4c1067: Deprecate `ExpressionStylingCreate` and `ExpressionStyling` types; Use `GeospatialFeatureStylingCreate` and `GeospatialFeatureStyling` instead

## 0.12.0

### Minor Changes

- 8932702: Support image-based point markers in `GeospatialFeatureStyling` scene object types

  - Add `Base64Image` and `HttpsUrl` string types documenting validation requirements
  - Add `ImageMarkerSymbol` type with `url` (base64 data or HTTPS URL), optional `width`, and optional `height`
  - Update `FeatureSymbol` union to include `ImageMarkerSymbol`

## 0.11.1

### Patch Changes

- f8f9e98: Add StyleExpression type with defines support, update OrExpression types to use StyleExpression, refactor ExpressionOrConditions to use named condition/value/label fields, and add new shape-marker shapes (diamond, cross, star, hexagon)

## 0.11.0

### Minor Changes

- 7708ed2: Add GeospatialFeatureStyling v1.0.0 schema support

  - Update `SceneApiSchemas` interface to include GeospatialFeatureStyling v1.0.0 schema
  - Add create types (`GeospatialFeatureStylingCreate`/`GeospatialFeatureStylingV1`) and response types (`GeospatialFeatureStyling`/`GeospatialFeatureStylingV1`)

### Patch Changes

- cd88fd2: Update documentation for `RgbColor` type

## 0.10.1

### Patch Changes

- c6ac9bd: Update documentation for `SafeString` type

## 0.10.0

### Minor Changes

- 2d3d482: Support global resources by making `iTwinId` optional in `RepositoryResource` scene object types.
  Updated documentation and README with Cesium base map example.

## 0.9.1

### Patch Changes

- c36bced: Add optional alpha component (`a`) to `RgbColor` type, where 0 is fully transparent and 255 is fully opaque.

## 0.9.0

### Minor Changes

- b44cb49: Add optional `displayOrder` to Scene Object create, update, and response types.

  Controls client rendering order.
  Pass `null` in an update to remove the value.

## 0.8.1

### Patch Changes

- a0209b0: Update documentation for `Repository` and `RepositoryResource` types.

## 0.8.0

### Minor Changes

- a82cf8f: Add ResourceSettings v1.0.0 schema support

  - Update `SceneApiSchemas` interface to include ResourceSettings v1.0.0 schema
  - Add create types (`ResourceSettingsCreate`/`ResourceSettingsV1`) and response types (`ResourceSettings`/`ResourceSettingsV1`)
  - Marked `transparency` as deprecated in `RealityDataStyling` and `GISStyling`. Use `ResourceSettings.transparency` instead

## 0.7.0

### Minor Changes

- a9bd0f0: Support scene tags.

  - Added tag CRUD APIs to `SceneClient`: `getTag`, `getTags`, `getAllTags`, `postTag`, `patchTag`, and `deleteTag`.
  - Added tag model types and response guards (`Tag`, `TagMinimal`, `TagCreate`, `TagUpdate`).
  - Updated scene payloads so create/update/upsert can accept `tagIds?: string[]`.
  - Updated all scene response models to include `tags: TagMinimal[]`.

## 0.6.0

### Minor Changes

- 2bef474: **BREAKING CHANGE**: Remove deprecated `visible` property from `Layer`, `Repository`, and `RepositoryResource` SceneObject data types.
  - Consumers must use `visible` field in top-level object metadata instead.

## 0.5.0

### Minor Changes

- 438b307: Add new client method `patchObjectsOperations(params: PatchObjectsOperationsParams)`
  - Accepts a list of ordered scene object operations to perform atomically
    - Operations execute in the order provided. If any operation fails, all changes are rolled back.
    - Allows up to 100 operations per request.
  - Supported operations:
    - **add**: create a new object using the `SceneObjectCreate` payload.
    - **update**: partially update an existing object by id using the `SceneObjectUpdate` payload.
    - **remove**: delete an existing object by id.
  - New types:
    - `OperationType`: enum for supported operations
    - `CreateSceneObjectOperation<K,V>`, `UpdateSceneObjectOperation<K,V>`, `DeleteSceneObjectOperation`
    - `SceneObjectOperation`: union type for all operations
  - New create/update operation types allow for strongly typing the payloads
  - Marked `patchObjects` as deprecated; updating multiple objects can be achieved via update operations instead.

## 0.4.1

### Patch Changes

- 1fd1ad5: Address CVE-2025-64718, CVE-2025-58752, and CVE-2025-54798

## 0.4.0

### Minor Changes

- d7df6d2: Add new client method `putScene(params: PutSceneParams)`
  - Fully replaces an existing scene and all its objects in a single request. If the specified scene does not exist, it will be created.
  - Uses new types `SceneUpsert` and `PutSceneParams`

## 0.3.0

### Minor Changes

- 6347911: Enhance `iModelVisibility` SceneObject types with optional visibility override properties

  - Added optional properties:
    - `perModelCategoryVisibility`: allows category visibility to be overridden in the context of individual models
    - `alwaysDrawn`: set of elements that should always be rendered
    - `neverDrawn`: set of elements that should never be rendered

- e23f5c3: Add GISStyling v1.0.0 schema support
  - Update `SceneApiSchemas` interface to include GISStyling v1.0.0 schema
  - Add create types (`GISStylingCreate`/`GISStylingCreateV1`) and response types (`GISStyling`/`GISStylingV1`)

## 0.2.0

### Minor Changes

- 44d7ff7: Add optional frustum properties to `View3d` SceneObject types

  - Non-breaking. New optional properties:
    - `fov` – angle of the field of view in radians for perspective views
    - `width` – width of the frustum in meters for orthographic views

- 7468e29: Normalize visibility flag across scene objects
  - Add optional top-level `visible` flag to all scene object types, to indicate if the object should be shown or hidden.
  - Mark `visible` as deprecated in `Layer`, `Repository`, and `RepositoryResource` object types. Consumers should use `visible` in object metadata instead.

## 0.1.0

### Minor Changes

- 825efa8: **BREAKING CHANGE**: Require default `FeatureSymbology` in Category `ExpressionStyling` type
  - Export new `FeatureSymbology` type
  - Add required `default` property to `ExpressionStyling.stylingOptions`

### Patch Changes

- fbc9aa7: Enhance `UnrealAtmosphericStyling` SceneObject types for HDRI backdrop support
  - Added optional properties:
    - `HDRIImage` – name of the HDRI to apply as background
    - `HDRIZRotation` – rotation of the HDRI image (0–360°)
    - `sunIntensity` – intensity of the sun for shadows (0–100)

## 0.0.4

### Patch Changes

- 6ad365f: - Add `RestrictedString` type alias with TSDoc explaining expected format and note on sanitization
  - Change `ExpressionStyling.stylingOptions` category `rule.value` type to `RestrictedString`
  - No runtime behavior changes

## 0.0.3

### Patch Changes

- fb0f436: Improve TS inference for scene object data based on kind
  - Fix `SceneObject`, `SceneObjectMinimal`, and `SceneObjectCreate` types so the `data` field is properly inferred from the `kind` attribute.
  - Improves type safety and editor autocomplete for consumers.

## 0.0.2

### Patch Changes

- b0aac18: Fix handling optional fields in create and patch functions
  - Ignore undefined values in Scene/SceneObject payloads
  - Allow passing `null` to explicitly remove optional fields

## 0.0.1

### Patch Changes

- b4b4e28: Initial release of @itwin/scenes-client package
