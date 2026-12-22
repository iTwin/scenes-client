/*---------------------------------------------------------------------------------------------
 * Copyright (c) Bentley Systems, Incorporated. All rights reserved.
 * See LICENSE.md in the project root for license terms and full copyright notice.
 *--------------------------------------------------------------------------------------------*/
import { isObject } from "../../utilities.js";

/** Types of relationships a scene can hold to another scene. */
export enum SceneRelationshipType {
  DRAFT_OF = "draftOf",
}

/**
 * The `draftOf` relationship marks a scene as a private draft of another (target) scene.
 * The relationship may become dangling if the target scene is later deleted or becomes inaccessible.
 */
export interface DraftRelationship {
  /**
   * Id of the target scene this scene is a draft of.
   * At creation, the target must be a non-private scene, exist in the same iTwin, and be visible to the caller.
   * The relationship is kept as-is, even if the target is later deleted or becomes inaccessible.
   * Clients should verify the target's existence if their workflow requires it.
   */
  id: string;
  /**
   * The target scene's `lastModified` date at the time this draft was created, as an ISO8601 string.
   * On create, must be supplied exactly as returned by the API for the target (`scene.lastModified`);
   * if the target has been modified since, the request is rejected to prevent the draft from starting with a stale version.
   */
  lastModifiedAtCreation: string;
}

/** Optional `relationships` on scene create. */
export interface SceneRelationshipsCreate {
  /**
   * Marks this scene as a private working draft of another scene in the same iTwin, started from a known version (`lastModifiedAtCreation`).
   * Only allowed on private scenes. Cannot be changed after creation.
   */
  draftOf?: DraftRelationship;
}

/**
 * `relationships` in scene metadata responses.
 * Keyed by relationship type; each key is omitted when not set,
 * and the whole object is omitted when the scene has no relationships.
 */
export interface SceneRelationships extends SceneRelationshipsCreate {
  /** Marks this scene as a private working draft of another scene in the same iTwin. Omitted when the scene isn't a draft. */
  draftOf?: DraftRelationship;
}

export function isDraftRelationship(v: unknown): v is DraftRelationship {
  return isObject(v) && typeof v.id === "string" && typeof v.lastModifiedAtCreation === "string";
}

/** Unknown relationship types are allowed so newer service responses still pass validation. */
export function isSceneRelationships(v: unknown): v is SceneRelationships {
  return isObject(v) && (v.draftOf === undefined || isDraftRelationship(v.draftOf));
}
