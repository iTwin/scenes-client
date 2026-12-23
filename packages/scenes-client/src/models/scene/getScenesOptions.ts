/*---------------------------------------------------------------------------------------------
 * Copyright (c) Bentley Systems, Incorporated. All rights reserved.
 * See LICENSE.md in the project root for license terms and full copyright notice.
 *--------------------------------------------------------------------------------------------*/
import { SceneRelationshipType } from "./sceneRelationships.js";

/**
 * Options for retrieving scenes.
 */
export interface GetScenesOptions {
  /** items per page */
  top?: number;
  /** number of items to skip */
  skip?: number;
  /** ms pause between pages */
  delayMs?: number;
  /**
   * Filters list results to scenes holding a relationship of this type.
   * Can be used on its own or in conjunction with `relatedSceneId`.
   */
  relationship?: SceneRelationshipType;
  /**
   * Filters list results to scenes holding a relationship linking to this specific scene id.
   * Can be used on its own or in conjunction with the `relationship` type.
   */
  relatedSceneId?: string;
}

export const GET_SCENES_DEFAULTS: Required<GetScenesOptions> = {
  top: 100,
  delayMs: 0,
  skip: 0,
  relationship: "" as SceneRelationshipType,
  relatedSceneId: "",
};
