/*---------------------------------------------------------------------------------------------
 * Copyright (c) Bentley Systems, Incorporated. All rights reserved.
 * See LICENSE.md in the project root for license terms and full copyright notice.
 *--------------------------------------------------------------------------------------------*/
import { ClientArgs } from "./api/apiFetch.js";
import { resolveRetryPolicy } from "./api/retry/retryPolicy.js";
import {
  getScene,
  getAllScenes,
  postScene,
  patchScene,
  deleteScene,
  getScenes,
  getSceneMetadata,
} from "./api/sceneApi.js";
import { deleteSceneImage, getSceneImage, uploadSceneImage } from "./api/sceneImageApi.js";
import {
  postObjects,
  getObject,
  deleteObject,
  deleteObjects,
  patchObjects,
  getAllObjects,
  getObjects,
  patchObject,
  patchObjectsOperations,
} from "./api/sceneObjectApi.js";
import { deleteObjectImage, getObjectImage, uploadObjectImage } from "./api/sceneObjectImageApi.js";
import {
  getAllSceneShares,
  getSceneShare,
  postSceneShare,
  revokeSceneShare,
} from "./api/sceneShareApi.js";
import { deleteTag, getAllTags, getTag, getTags, patchTag, postTag } from "./api/tagApi.js";
import {
  DeleteTagParams,
  SceneListResponse,
  TagListResponse,
  TagResponse,
  SceneObjectResponse,
  SceneObjectListResponse,
  SceneResponse,
  GetScenesOptions,
  GET_SCENES_DEFAULTS,
  GetObjectsOptions,
  GET_OBJECTS_DEFAULTS,
  GetSceneParams,
  PostSceneParams,
  GetAllScenesParams,
  PatchSceneParams,
  DeleteSceneParams,
  GetSceneImageParams,
  UploadSceneImageParams,
  DeleteSceneImageParams,
  GetObjectParams,
  GetAllObjectsParams,
  PostObjectsParams,
  PatchObjectsParams,
  DeleteObjectParams,
  DeleteObjectsParams,
  GetObjectImageParams,
  UploadObjectImageParams,
  DeleteObjectImageParams,
  ImageResponse,
  GetScenesParams,
  GetObjectsParams,
  PatchObjectParam,
  GetSceneMetadataParams,
  SceneMetadataResponse,
  PatchObjectsOperationsParams,
  GetTagParams,
  GetTagsParams,
  GetAllTagsParams,
  PostTagParams,
  PatchTagParams,
  GetTagsOptions,
  GET_TAGS_DEFAULTS,
  GetSceneShareParams,
  GetAllSceneSharesParams,
  PostSceneShareParams,
  RevokeSceneShareParams,
  SceneShareListResponse,
  SceneShareResponse,
  SceneClientOptions,
} from "./models/index.js";

type AccessTokenFn = () => Promise<string>;

const DEFAULT_BASE_URL = "https://api.bentley.com/scenes";

export class SceneClient {
  private readonly clientArgs: ClientArgs;

  /**
   * Create a new SceneClient instance.
   * @param getAccessToken – Async function to retrieve an access token.
   * @param options – Optional client configuration (base URL, retry policy).
   * @throws {RangeError} If a numeric `options.retry` setting is invalid (e.g. negative, or `maxRetries` above 10).
   */
  constructor(getAccessToken: AccessTokenFn, options?: SceneClientOptions);
  /**
   * Create a new SceneClient instance.
   * @param getAccessToken – Async function to retrieve an access token.
   * @param baseUrl – Optional base URL for the API. Defaults to production.
   */
  constructor(getAccessToken: AccessTokenFn, baseUrl?: string);
  constructor(getAccessToken: AccessTokenFn, baseUrlOrOptions?: string | SceneClientOptions) {
    const options: SceneClientOptions =
      typeof baseUrlOrOptions === "string"
        ? { baseUrl: baseUrlOrOptions }
        : (baseUrlOrOptions ?? {});
    this.clientArgs = {
      getAccessToken,
      baseUrl: options.baseUrl ?? DEFAULT_BASE_URL,
      retryPolicy: resolveRetryPolicy(options.retry ?? {}),
    };
  }

  /**
   * Fetch a single scene by ID (full representation including objects).
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @param params.orderBy – Property to sort the returned sceneData.objects (optional, defaults to kind).
   * @returns SceneResponse containing the Scene's details and its objects.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async getScene(params: GetSceneParams): Promise<SceneResponse> {
    return getScene(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
        orderBy: params.orderBy ?? GET_OBJECTS_DEFAULTS.orderBy,
      },
      this.clientArgs,
    );
  }

  /**
   * Fetch a single scene by its ID (minimal representation including links).
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @returns SceneMetadataResponse containing the Scene's metadata and links.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async getSceneMetadata(params: GetSceneMetadataParams): Promise<SceneMetadataResponse> {
    return getSceneMetadata(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
      },
      this.clientArgs,
    );
  }

  /**
   * Fetches scenes in a single page specified by top/skip.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.top – Number of items per page.
   * @param params.skip – Number of items to skip.
   * @param params.relationship – (optional) Only return scenes holding a relationship of this type.
   * @param params.relatedSceneId – (optional) Only return scenes holding a relationship linking to this scene id.
   * @returns SceneListResponse containing the list of scenes details.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async getScenes(params: GetScenesParams): Promise<SceneListResponse> {
    return getScenes(
      {
        iTwinId: params.iTwinId,
        top: params.top ?? GET_SCENES_DEFAULTS.top,
        skip: params.skip ?? GET_SCENES_DEFAULTS.skip,
        relationship: params.relationship ?? GET_SCENES_DEFAULTS.relationship,
        relatedSceneId: params.relatedSceneId ?? GET_SCENES_DEFAULTS.relatedSceneId,
      },
      this.clientArgs,
    );
  }

  /**
   * Fetch all scenes with pagination.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.top – Number of items per page.
   * @param params.skip – Number of items to skip.
   * @param params.delayMs – Milliseconds to wait between requests.
   * @param params.relationship – (optional) Only return scenes holding a relationship of this type.
   * @param params.relatedSceneId – (optional) Only return scenes holding a relationship linking to this scene id.
   * @returns An async iterator of SceneListResponse.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async getAllScenes(
    params: GetAllScenesParams,
  ): Promise<AsyncIterableIterator<SceneListResponse>> {
    const opts: Required<GetScenesOptions> = {
      top: params.top ?? GET_SCENES_DEFAULTS.top,
      skip: params.skip ?? GET_SCENES_DEFAULTS.skip,
      delayMs: params.delayMs ?? GET_SCENES_DEFAULTS.delayMs,
      relationship: params.relationship ?? GET_SCENES_DEFAULTS.relationship,
      relatedSceneId: params.relatedSceneId ?? GET_SCENES_DEFAULTS.relatedSceneId,
    };

    return getAllScenes({ iTwinId: params.iTwinId }, this.clientArgs, opts);
  }

  /**
   * Create a new scene.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.scene – The scene creation payload.
   * @returns SceneResponse containing the created Scene's details.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async postScene(params: PostSceneParams): Promise<SceneResponse> {
    return postScene(
      {
        iTwinId: params.iTwinId,
        scene: params.scene,
      },
      this.clientArgs,
    );
  }

  /**
   * Update an existing scene's metadata.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @param params.scene – The scene update payload.
   * @returns  SceneResponse containing the updated Scene's details.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async patchScene(params: PatchSceneParams): Promise<SceneMetadataResponse> {
    return patchScene(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
        scene: params.scene,
      },
      this.clientArgs,
    );
  }

  /**
   * Delete a scene by its ID.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @throws {ScenesApiError} If the API call fails.
   */
  async deleteScene(params: DeleteSceneParams): Promise<void> {
    return deleteScene(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
      },
      this.clientArgs,
    );
  }

  /**
   * Fetch a link to a scene's image.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @param params.size – Optional image size to retrieve (defaults to small thumbnail).
   * @returns ImageResponse containing a link to the image.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async getSceneImage(params: GetSceneImageParams): Promise<ImageResponse> {
    return getSceneImage(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
        size: params.size,
      },
      this.clientArgs,
    );
  }

  /**
   * Upload an image for a scene, replacing any existing image.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @param params.image – Raw binary image content (max 5MB, max 5:1 aspect ratio).
   * @param params.contentType – The image's content type (`image/png` or `image/jpeg`).
   * @returns ImageResponse containing a link to the uploaded image.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async uploadSceneImage(params: UploadSceneImageParams): Promise<ImageResponse> {
    return uploadSceneImage(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
        image: params.image,
        contentType: params.contentType,
      },
      this.clientArgs,
    );
  }

  /**
   * Delete a scene's image.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @throws {ScenesApiError} If the API call fails.
   */
  async deleteSceneImage(params: DeleteSceneImageParams): Promise<void> {
    return deleteSceneImage(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
      },
      this.clientArgs,
    );
  }

  /**
   * Fetch a single scene object by its object ID.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @param params.objectId – The object's unique identifier.
   * @returns SceneObjectResponse containing the single object details.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async getObject(params: GetObjectParams): Promise<SceneObjectResponse> {
    return getObject(
      {
        sceneId: params.sceneId,
        iTwinId: params.iTwinId,
        objectId: params.objectId,
      },
      this.clientArgs,
    );
  }

  /**
   * Fetch scenes objects in a single page specified by top/skip/kind.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @param params.top – Number of items per page (default 100).
   * @param params.skip – Number of items to skip (default 0).
   * @param params.orderBy – Property to order objects by (default OrderByProperties.KIND).
   * @returns SceneObjectListResponse containing the objects in the scene.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async getObjects(params: GetObjectsParams): Promise<SceneObjectListResponse> {
    return getObjects(
      {
        sceneId: params.sceneId,
        iTwinId: params.iTwinId,
        top: params.top ?? GET_OBJECTS_DEFAULTS.top,
        skip: params.skip ?? GET_OBJECTS_DEFAULTS.skip,
        orderBy: params.orderBy ?? GET_OBJECTS_DEFAULTS.orderBy,
      },
      this.clientArgs,
    );
  }

  /**
   * Fetch scene objects with pagination.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @param params.top – Number of items per page (default 100).
   * @param params.skip – Number of items to skip (default 0).
   * @param params.delayMs – Milliseconds to wait between requests (default 0).
   * @param params.orderBy – Property to order objects by (default OrderByProperties.KIND).
   * @returns An async iterator of SceneObjectListResponse.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async getAllObjects(
    params: GetAllObjectsParams,
  ): Promise<AsyncIterableIterator<SceneObjectListResponse>> {
    const opts: Required<GetObjectsOptions> = {
      top: params.top ?? GET_OBJECTS_DEFAULTS.top,
      skip: params.skip ?? GET_OBJECTS_DEFAULTS.skip,
      delayMs: params.delayMs ?? GET_OBJECTS_DEFAULTS.delayMs,
      orderBy: params.orderBy ?? GET_OBJECTS_DEFAULTS.orderBy,
    };

    return getAllObjects(
      { sceneId: params.sceneId, iTwinId: params.iTwinId },
      this.clientArgs,
      opts,
    );
  }

  /**
   * Create one or multiple scene objects.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @param params.objects – Array of {@link SceneObjectCreate} to create.
   * @returns Created scene objects details in list.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async postObjects(params: PostObjectsParams): Promise<SceneObjectListResponse> {
    return postObjects(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
        objects: params.objects,
      },
      this.clientArgs,
    );
  }

  /**
   * Update a single scene object by its ID.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @param params.objectId – The object's unique identifier.
   * @param params.object – The {@link SceneObjectUpdate} to update.
   * @returns Updated scene object details.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async patchObject(params: PatchObjectParam): Promise<SceneObjectResponse> {
    return patchObject(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
        objectId: params.objectId,
        object: params.object,
      },
      this.clientArgs,
    );
  }

  /**
   * Update one or multiple scene objects.
   * @deprecated Use {@link patchObjectsOperations} instead.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @param params.objects – Array of {@link SceneObjectUpdateById} to update.
   * @returns Updated scene objects details.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async patchObjects(params: PatchObjectsParams): Promise<SceneObjectListResponse> {
    return patchObjects(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
        objects: params.objects,
      },
      this.clientArgs,
    );
  }

  /**
   * Update scene objects in bulk using atomic add/update/remove operations.
   * All operations are executed in the order provided. If any operation fails, all changes are rolled back.
   * Max 100 operations per request.
   *
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @param params.operations – Array of {@link SceneObjectOperation}s to perform.
   * @returns Updated scene objects details.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async patchObjectsOperations(
    params: PatchObjectsOperationsParams,
  ): Promise<SceneObjectListResponse> {
    return patchObjectsOperations(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
        operations: params.operations,
      },
      this.clientArgs,
    );
  }

  /**
   * Delete a single scene object by its ID.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @param params.objectId – The object's unique identifier.
   * @throws {ScenesApiError} If the API call fails.
   */
  async deleteObject(params: DeleteObjectParams): Promise<void> {
    return deleteObject(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
        objectId: params.objectId,
      },
      this.clientArgs,
    );
  }

  /**
   * Delete multiple scene objects by their IDs.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @param params.objectIds – Array of object IDs to delete.
   * @throws {ScenesApiError} If the API call fails.
   */
  async deleteObjects(params: DeleteObjectsParams): Promise<void> {
    return deleteObjects(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
        objectIds: params.objectIds,
      },
      this.clientArgs,
    );
  }

  /**
   * Fetch a link to a scene object's image.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @param params.objectId – The object's unique identifier.
   * @param params.size – Optional image size to retrieve (defaults to small thumbnail).
   * @returns ImageResponse containing a link to the image.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async getObjectImage(params: GetObjectImageParams): Promise<ImageResponse> {
    return getObjectImage(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
        objectId: params.objectId,
        size: params.size,
      },
      this.clientArgs,
    );
  }

  /**
   * Upload an image for a scene object, replacing any existing image.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @param params.objectId – The object's unique identifier.
   * @param params.image – Raw binary image content (max 5MB, max 5:1 aspect ratio).
   * @param params.contentType – The image's content type (`image/png` or `image/jpeg`).
   * @returns ImageResponse containing a link to the uploaded image.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async uploadObjectImage(params: UploadObjectImageParams): Promise<ImageResponse> {
    return uploadObjectImage(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
        objectId: params.objectId,
        image: params.image,
        contentType: params.contentType,
      },
      this.clientArgs,
    );
  }

  /**
   * Delete a scene object's image.
   * @param params.iTwinId – The iTwin's unique identifier.
   * @param params.sceneId – The scene's unique identifier.
   * @param params.objectId – The object's unique identifier.
   * @throws {ScenesApiError} If the API call fails.
   */
  async deleteObjectImage(params: DeleteObjectImageParams): Promise<void> {
    return deleteObjectImage(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
        objectId: params.objectId,
      },
      this.clientArgs,
    );
  }

  /**
   * Create a new scene share, making the scene publicly accessible via the returned `shareKey`.
   * To access the scene and its data, take the returned `shareKey` and prepend it with the `Basic`
   * prefix in the `Authorization` header of your requests, i.e. `Authorization: Basic <shareKey>`.
   *
   * If no `expiration` is provided, it defaults to 100 years from creation (to be effectively non-expiring).
   * Shares may be revoked at any time via {@link revokeSceneShare}.
   * Deleting a scene also automatically revokes all of its shares.
   *
   * @param params.iTwinId - The iTwin's unique identifier.
   * @param params.sceneId - The scene's unique identifier.
   * @param params.share - The share creation payload.
   * @returns SceneShareResponse containing the created share details.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async postSceneShare(params: PostSceneShareParams): Promise<SceneShareResponse> {
    return postSceneShare(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
        share: params.share ?? {},
      },
      this.clientArgs,
    );
  }

  /**
   * Permanently revoke a scene share.
   * Any future requests made with the associated `shareKey` will no longer work.
   * @param params.iTwinId - The iTwin's unique identifier.
   * @param params.sceneId - The scene's unique identifier.
   * @param params.shareId - The share's unique identifier.
   * @throws {ScenesApiError} If the API call fails.
   */
  async revokeSceneShare(params: RevokeSceneShareParams): Promise<void> {
    return revokeSceneShare(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
        shareId: params.shareId,
      },
      this.clientArgs,
    );
  }

  /**
   * Fetch a single scene share by ID.
   * @param params.iTwinId - The iTwin's unique identifier.
   * @param params.sceneId - The scene's unique identifier.
   * @param params.shareId - The share's unique identifier.
   * @returns SceneShareResponse containing the share details.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async getSceneShare(params: GetSceneShareParams): Promise<SceneShareResponse> {
    return getSceneShare(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
        shareId: params.shareId,
      },
      this.clientArgs,
    );
  }

  /**
   * Fetch all shares for the specified scene.
   * @param params.iTwinId - The iTwin's unique identifier.
   * @param params.sceneId - The scene's unique identifier.
   * @returns SceneShareListResponse containing all shares for the scene.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async getAllSceneShares(params: GetAllSceneSharesParams): Promise<SceneShareListResponse> {
    return getAllSceneShares(
      {
        iTwinId: params.iTwinId,
        sceneId: params.sceneId,
      },
      this.clientArgs,
    );
  }

  /**
   * Fetch a single tag by ID.
   * @param params.iTwinId - The iTwin's unique identifier.
   * @param params.tagId - The tag's unique identifier.
   * @returns TagResponse containing the tag details.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async getTag(params: GetTagParams): Promise<TagResponse> {
    return getTag(
      {
        iTwinId: params.iTwinId,
        tagId: params.tagId,
      },
      this.clientArgs,
    );
  }

  /**
   * Fetch tags in a single page specified by top/skip.
   * @param params.iTwinId - The iTwin's unique identifier.
   * @param params.top - Number of items per page.
   * @param params.skip - Number of items to skip.
   * @returns TagListResponse containing the list of tags.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async getTags(params: GetTagsParams): Promise<TagListResponse> {
    return getTags(
      {
        iTwinId: params.iTwinId,
        top: params.top ?? GET_TAGS_DEFAULTS.top,
        skip: params.skip ?? GET_TAGS_DEFAULTS.skip,
      },
      this.clientArgs,
    );
  }

  /**
   * Fetch all tags with pagination.
   * @param params.iTwinId - The iTwin's unique identifier.
   * @param params.top - Number of items per page.
   * @param params.skip - Number of items to skip.
   * @param params.delayMs - Milliseconds to wait between requests.
   * @returns An async iterator of TagListResponse.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async getAllTags(params: GetAllTagsParams): Promise<AsyncIterableIterator<TagListResponse>> {
    const opts: Required<GetTagsOptions> = {
      top: params.top ?? GET_TAGS_DEFAULTS.top,
      skip: params.skip ?? GET_TAGS_DEFAULTS.skip,
      delayMs: params.delayMs ?? GET_TAGS_DEFAULTS.delayMs,
    };

    return getAllTags({ iTwinId: params.iTwinId }, this.clientArgs, opts);
  }

  /**
   * Create a new tag.
   * @param params.iTwinId - The iTwin's unique identifier.
   * @param params.tag - The tag creation payload.
   * @returns TagResponse containing the created tag details.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async postTag(params: PostTagParams): Promise<TagResponse> {
    return postTag(
      {
        iTwinId: params.iTwinId,
        tag: params.tag,
      },
      this.clientArgs,
    );
  }

  /**
   * Update an existing tag.
   * @param params.iTwinId - The iTwin's unique identifier.
   * @param params.tagId - The tag's unique identifier.
   * @param params.tag - The tag update payload.
   * @returns TagResponse containing the updated tag details.
   * @throws {ScenesApiError} If the API call fails or the response format is invalid.
   */
  async patchTag(params: PatchTagParams): Promise<TagResponse> {
    return patchTag(
      {
        iTwinId: params.iTwinId,
        tagId: params.tagId,
        tag: params.tag,
      },
      this.clientArgs,
    );
  }

  /**
   * Delete a tag by ID.
   * @param params.iTwinId - The iTwin's unique identifier.
   * @param params.tagId - The tag's unique identifier.
   * @throws {ScenesApiError} If the API call fails.
   */
  async deleteTag(params: DeleteTagParams): Promise<void> {
    return deleteTag(
      {
        iTwinId: params.iTwinId,
        tagId: params.tagId,
      },
      this.clientArgs,
    );
  }
}
