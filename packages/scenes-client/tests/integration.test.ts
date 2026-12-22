/*---------------------------------------------------------------------------------------------
 * Copyright (c) Bentley Systems, Incorporated. All rights reserved.
 * See LICENSE.md in the project root for license terms and full copyright notice.
 *--------------------------------------------------------------------------------------------*/
import { readFileSync } from "node:fs";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { SceneClient } from "../src/client.js";
import {
  OperationType,
  SceneCreate,
  SceneObjectCreate,
  SceneObjectOperation,
  SceneRelationshipType,
  ScenesApiError,
  SceneVisibility,
  ImageSize,
  ImageContentType,
} from "../src/models/index.js";

function requireMetaEnv<K extends keyof ImportMetaEnv>(key: K): ImportMetaEnv[K] {
  const v = import.meta.env[key];
  if (!v) {
    throw new Error(`Missing env var ${key}`);
  }
  return v;
}

const HOST_URL = "https://api.bentley.com/scenes";
const ISSUER_URL = "https://ims.bentley.com";
const OIDC_SCOPES = requireMetaEnv("VITE_OIDC_SCOPES");
const CLIENT_ID = requireMetaEnv("VITE_CLIENT_ID");
const CLIENT_SECRET = requireMetaEnv("VITE_CLIENT_SECRET");
const ITWIN_ID = requireMetaEnv("VITE_ITWIN_ID");
const IMODEL_ID = requireMetaEnv("VITE_IMODEL_ID");

const LAYER_OBJ: SceneObjectCreate = {
  kind: "Layer",
  version: "1.0.0",
  displayName: "TestLayer",
  visible: true,
  data: {},
};
const REPO_OBJ: SceneObjectCreate = {
  kind: "RepositoryResource",
  version: "1.0.0",
  visible: true,
  data: {
    iTwinId: ITWIN_ID,
    id: IMODEL_ID,
    class: "iModels",
    repositoryId: "imodels",
  },
};
const VIEW3D_OBJ: SceneObjectCreate = {
  kind: "View3d",
  version: "1.0.0",
  displayName: "TestView3d",
  data: {
    position: { x: -50.0, y: 75.0, z: 150.0 },
    direction: { x: 0.2, y: 0.2, z: -0.96 },
    isOrthographic: false,
    up: { x: 0, y: 1, z: 0 },
    aspectRatio: 1.33,
    near: 1,
    far: 1000,
    ecefTransform: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  },
};

const TEST_SCENES: SceneCreate[] = [
  {
    displayName: "TestSceneA",
    description: "DescriptionA",
    sceneData: { objects: [LAYER_OBJ, REPO_OBJ] },
  },
  { displayName: "TestSceneB", sceneData: { objects: [LAYER_OBJ, REPO_OBJ] } },
];

// Smallest possible valid PNG (1x1 transparent pixel)
const onePixelPngBytes = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

const getAccessToken = async (): Promise<string> => {
  const params = new URLSearchParams({
    grant_type: "client_credentials",
    scope: OIDC_SCOPES,
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
  });
  const res = await fetch(`${ISSUER_URL}/connect/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: params,
  });
  const { access_token } = (await res.json()) as { access_token: string };
  return "Bearer " + access_token;
};

const client = new SceneClient(getAccessToken, HOST_URL);

describe("Scenes operation", () => {
  let sceneAId: string, sceneBId: string;

  it("create 2 scenes", async () => {
    const resA = await client.postScene({
      iTwinId: ITWIN_ID,
      scene: TEST_SCENES[0],
    });
    expect(resA.scene.displayName).toBe(TEST_SCENES[0].displayName);

    const resB = await client.postScene({
      iTwinId: ITWIN_ID,
      scene: TEST_SCENES[1],
    });
    expect(resB.scene.displayName).toBe(TEST_SCENES[1].displayName);

    sceneAId = resA.scene.id;
    expect(sceneAId).toBeDefined();
    sceneBId = resB.scene.id;
    expect(sceneBId).toBeDefined();
  });

  it("get scene by id", async () => {
    // Use the ID saved from the createScene test
    const res = await client.getScene({ iTwinId: ITWIN_ID, sceneId: sceneAId });

    // Basic identity checks
    expect(res.scene.id).toBe(sceneAId);
    expect(res.scene.displayName).toBe("TestSceneA");
    expect(res.scene.description).toBe("DescriptionA");
    expect(res.scene.iTwinId).toBe(ITWIN_ID);

    // Verify the sceneData.objects array contains both objects
    expect(res.scene.sceneData.objects).toEqual(
      expect.arrayContaining([
        expect.objectContaining(LAYER_OBJ),
        expect.objectContaining(REPO_OBJ),
      ]),
    );
  });

  it("get scene metadata by id", async () => {
    // Use the ID saved from the createScene test
    const res = await client.getSceneMetadata({
      iTwinId: ITWIN_ID,
      sceneId: sceneAId,
    });

    // Basic identity checks
    expect(res.scene.id).toBe(sceneAId);
    expect(res.scene.displayName).toBe("TestSceneA");
    expect(res.scene.iTwinId).toBe(ITWIN_ID);

    // Verify the sceneData.objects link
    expect(res.scene.sceneData?.objects).toBeDefined();
    expect(res.scene.sceneData.objects.href).toEqual(
      `${HOST_URL}/${sceneAId}/objects?iTwinId=${ITWIN_ID}`,
    );
  });

  it("get scenes paged", async () => {
    const res = await client.getAllScenes({ iTwinId: ITWIN_ID });

    let found = false;
    for await (const page of res) {
      expect(page.scenes.length).toBeGreaterThan(0);
      const scene = page.scenes.find((s) => s.id === sceneAId);
      if (scene) {
        expect(scene.displayName).toBe("TestSceneA");
        found = true;
        break;
      }
    }

    expect(found).toBe(true);
  });

  it("update scene", async () => {
    const upd = await client.patchScene({
      iTwinId: ITWIN_ID,
      sceneId: sceneAId,
      scene: { displayName: "UpdatedA", description: "UpdateB" },
    });

    expect(upd.scene.displayName).toBe("UpdatedA");
    expect(upd.scene.description).toBe("UpdateB");

    const upd2 = await client.patchScene({
      iTwinId: ITWIN_ID,
      sceneId: sceneAId,
      scene: { displayName: undefined, description: null },
    });

    expect(upd2.scene.displayName).toBe("UpdatedA"); // ignored displayName
    expect(upd2.scene.description).toBe(undefined); // removed optional description
  });

  it("delete scene", async () => {
    await client.deleteScene({ iTwinId: ITWIN_ID, sceneId: sceneAId });
    await expect(client.getScene({ iTwinId: ITWIN_ID, sceneId: sceneAId })).rejects.toMatchObject({
      status: 404,
      code: "SceneNotFound",
    } as ScenesApiError);

    await client.deleteScene({ iTwinId: ITWIN_ID, sceneId: sceneBId });
    await expect(client.getScene({ iTwinId: ITWIN_ID, sceneId: sceneBId })).rejects.toMatchObject({
      status: 404,
      code: "SceneNotFound",
    } as ScenesApiError);
  });
});

describe("Scene Image operations", () => {
  let sceneId: string;

  beforeAll(async () => {
    const scene = await client.postScene({
      iTwinId: ITWIN_ID,
      scene: { displayName: "TestSceneForSceneImages" },
    });
    sceneId = scene.scene.id;
  });

  afterAll(async () => {
    await client.deleteScene({ iTwinId: ITWIN_ID, sceneId });
  });

  it.each<[string, () => Uint8Array | ArrayBuffer | Blob, ImageContentType]>([
    ["Uint8Array", () => onePixelPngBytes, "image/png"],
    [
      "ArrayBuffer",
      () =>
        onePixelPngBytes.buffer.slice(
          onePixelPngBytes.byteOffset,
          onePixelPngBytes.byteOffset + onePixelPngBytes.byteLength,
        ) as ArrayBuffer,
      "image/png",
    ],
    ["Blob", () => new Blob([onePixelPngBytes], { type: "image/png" }), "image/png"],
    [
      "JPEG from disk",
      () => readFileSync(new URL("./images/Thumbnail.jpg", import.meta.url)),
      "image/jpeg",
    ],
  ])(
    "upload, fetch (small and original), and delete a scene image provided as %s",
    async (_label, toImage, contentType) => {
      const uploaded = await client.uploadSceneImage({
        iTwinId: ITWIN_ID,
        sceneId,
        image: toImage(),
        contentType,
      });
      expect(uploaded.image.href).toBeDefined();

      const small = await client.getSceneImage({ iTwinId: ITWIN_ID, sceneId });
      expect(small.image.href).toBeDefined();

      const original = await client.getSceneImage({
        iTwinId: ITWIN_ID,
        sceneId,
        size: ImageSize.ORIGINAL,
      });
      expect(original.image.href).toBeDefined();

      // The uploaded image's link should also be reflected on the scene itself
      const sceneAfterUpload = await client.getSceneMetadata({ iTwinId: ITWIN_ID, sceneId });
      expect(sceneAfterUpload.scene.image?.href).toBeDefined();

      await client.deleteSceneImage({ iTwinId: ITWIN_ID, sceneId });
      await expect(client.getSceneImage({ iTwinId: ITWIN_ID, sceneId })).rejects.toMatchObject({
        status: 404,
        code: "ImageNotFound",
      } as ScenesApiError);
    },
  );
});

describe("Scenes Objects operations", () => {
  let obj1: string, obj2: string, sceneId: string;

  beforeAll(async () => {
    const res = await client.postScene({
      iTwinId: ITWIN_ID,
      scene: TEST_SCENES[1],
    });
    expect(res.scene?.id).toBeDefined();
    sceneId = res.scene.id;
  });

  afterAll(async () => {
    await client.deleteScene({ iTwinId: ITWIN_ID, sceneId });
    await expect(client.getScene({ iTwinId: ITWIN_ID, sceneId })).rejects.toMatchObject({
      status: 404,
      code: "SceneNotFound",
    } as ScenesApiError);
  });

  it("create multiple objects", async () => {
    const multi = await client.postObjects({
      iTwinId: ITWIN_ID,
      sceneId,
      objects: [LAYER_OBJ, REPO_OBJ],
    });

    expect(multi.objects).toHaveLength(2);

    const layer = multi.objects.find((o) => o.kind === "Layer");
    if (!layer) {
      throw new Error("Missing Layer object");
    }
    obj1 = layer.id;

    const repo = multi.objects.find((o) => o.kind === "RepositoryResource");
    if (!repo) {
      throw new Error("Missing RepositoryResource");
    }
    obj2 = repo.id;
  });

  it("patch object", async () => {
    const p1 = await client.patchObject({
      iTwinId: ITWIN_ID,
      sceneId,
      objectId: obj1,
      object: { displayName: undefined, description: "TestDescription", order: 2, displayOrder: 5 },
    });
    expect(p1.object.displayName).toBe("TestLayer"); // ignored displayName
    expect(p1.object.description).toBe("TestDescription"); // updated description
    expect(p1.object.order).toBe(2); // updated order
    expect(p1.object.displayOrder).toBe(5); // updated displayOrder

    const p2 = await client.patchObject({
      iTwinId: ITWIN_ID,
      sceneId,
      objectId: obj1,
      object: { displayName: null, description: null, order: null, displayOrder: null },
    });
    expect(p2.object.displayName).toBe(undefined); // removed displayName
    expect(p2.object.description).toBe(undefined); // removed description
    expect(p2.object.order).toBe(undefined); // removed order
    expect(p2.object.displayOrder).toBe(undefined); // removed displayOrder
  });

  it("patches objects", async () => {
    const p1 = await client.patchObjects({
      iTwinId: ITWIN_ID,
      sceneId,
      objects: [
        {
          id: obj1,
          displayName: "Layer1Up squared",
        },
      ],
    });
    expect(p1.objects[0].displayName).toBe("Layer1Up squared");

    const pAll = await client.patchObjects({
      iTwinId: ITWIN_ID,
      sceneId,
      objects: [
        { id: obj1, displayName: "Layer1Again" },
        { id: obj2, displayName: "ResrcUp" },
      ],
    });
    expect(pAll.objects.map((o) => o.displayName)).toEqual(
      expect.arrayContaining(["Layer1Again", "ResrcUp"]),
    );
  });

  it("patch with add/update/remove operations", async () => {
    // Create a temporary object
    const created = await client.postObjects({
      iTwinId: ITWIN_ID,
      sceneId,
      objects: [
        {
          kind: "Layer",
          version: "1.0.0",
          displayName: "Scenes Client Test Layer",
          visible: true,
          data: {},
        },
      ],
    });
    const tempId = created.objects[0].id;
    expect(tempId).toBeDefined();

    const operations: SceneObjectOperation[] = [
      {
        op: OperationType.CREATE,
        payload: {
          kind: "Layer",
          version: "1.0.0",
          displayName: "Added in Operations",
          visible: true,
          data: {},
        },
      },
      {
        op: OperationType.UPDATE,
        id: tempId,
        payload: { displayName: "Updated in Operations" },
      },
      {
        op: OperationType.DELETE,
        id: tempId,
      },
    ];

    const res = await client.patchObjectsOperations({
      iTwinId: ITWIN_ID,
      sceneId,
      operations,
    });

    // Ensure response returned objects array (created/updated)
    expect(res.objects).toBeDefined();
    expect(res.objects.some((o) => o.displayName === "Added in Operations")).toBe(true);

    // Layer object should be removed
    await expect(
      client.getObject({ iTwinId: ITWIN_ID, sceneId, objectId: tempId }),
    ).rejects.toMatchObject({ code: "SceneObjectNotFound" } as ScenesApiError);
  });

  it("get single object", async () => {
    const res = await client.getObject({
      iTwinId: ITWIN_ID,
      sceneId,
      objectId: obj1,
    });

    expect(res.object.id).toBe(obj1);
    expect(res.object.kind).toBe("Layer");
    expect(res.object.displayName).toBe("Layer1Again");
  });

  it("get objects paged", async () => {
    const res = await client.getAllObjects({
      iTwinId: ITWIN_ID,
      sceneId,
    });

    let found = false;
    for await (const page of res) {
      expect(page.objects.length).toBeGreaterThan(0);
      const obj = page.objects.find((o) => o.id === obj1);
      if (obj) {
        expect(obj.displayName).toBe("Layer1Again");
        found = true;
        break;
      }
    }

    expect(found).toBe(true);
  });

  it("delete object", async () => {
    await client.deleteObjects({
      iTwinId: ITWIN_ID,
      sceneId,
      objectIds: [obj1, obj2],
    });
    await expect(
      client.getObject({
        iTwinId: ITWIN_ID,
        sceneId,
        objectId: obj2,
      }),
    ).rejects.toMatchObject({ code: "SceneObjectNotFound" } as ScenesApiError);
  });
});

describe("Scene Object Image operations", () => {
  let sceneId: string;

  beforeAll(async () => {
    const scene = await client.postScene({
      iTwinId: ITWIN_ID,
      scene: { displayName: "TestSceneForImages", sceneData: { objects: [] } },
    });
    sceneId = scene.scene.id;
  });

  afterAll(async () => {
    await client.deleteScene({ iTwinId: ITWIN_ID, sceneId });
  });

  // Images are only supported on View3d objects
  async function createView3dObject(): Promise<string> {
    const created = await client.postObjects({
      iTwinId: ITWIN_ID,
      sceneId,
      objects: [VIEW3D_OBJ],
    });
    return created.objects[0].id;
  }

  it.each<[string, () => Uint8Array | ArrayBuffer | Blob, ImageContentType]>([
    ["Uint8Array", () => onePixelPngBytes, "image/png"],
    [
      "ArrayBuffer",
      () =>
        onePixelPngBytes.buffer.slice(
          onePixelPngBytes.byteOffset,
          onePixelPngBytes.byteOffset + onePixelPngBytes.byteLength,
        ) as ArrayBuffer,
      "image/png",
    ],
    ["Blob", () => new Blob([onePixelPngBytes], { type: "image/png" }), "image/png"],
    [
      "JPEG from disk",
      () => readFileSync(new URL("./images/Thumbnail.jpg", import.meta.url)),
      "image/jpeg",
    ],
  ])(
    "upload, fetch (small and original), and delete an image provided as %s",
    async (_label, toImage, contentType) => {
      const objectId = await createView3dObject();

      const uploaded = await client.uploadObjectImage({
        iTwinId: ITWIN_ID,
        sceneId,
        objectId,
        image: toImage(),
        contentType,
      });
      expect(uploaded.image.href).toBeDefined();

      const small = await client.getObjectImage({ iTwinId: ITWIN_ID, sceneId, objectId });
      expect(small.image.href).toBeDefined();

      const original = await client.getObjectImage({
        iTwinId: ITWIN_ID,
        sceneId,
        objectId,
        size: ImageSize.ORIGINAL,
      });
      expect(original.image.href).toBeDefined();

      // The uploaded image's link should also be reflected on the scene object itself
      const objectAfterUpload = await client.getObject({ iTwinId: ITWIN_ID, sceneId, objectId });
      expect(objectAfterUpload.object.image?.href).toBeDefined();

      await client.deleteObjectImage({ iTwinId: ITWIN_ID, sceneId, objectId });
      await expect(
        client.getObjectImage({ iTwinId: ITWIN_ID, sceneId, objectId }),
      ).rejects.toMatchObject({ status: 404, code: "ImageNotFound" } as ScenesApiError);
    },
  );
});

describe("Scene Share operations", () => {
  let sceneId: string;
  let shareId: string;

  beforeAll(async () => {
    const res = await client.postScene({
      iTwinId: ITWIN_ID,
      scene: {
        displayName: "TestSceneToBeShared",
        visibility: SceneVisibility.ITWIN,
        sceneData: { objects: [LAYER_OBJ, REPO_OBJ] },
      },
    });
    expect(res.scene.id).toBeDefined();
    sceneId = res.scene.id;
  });

  afterAll(async () => {
    // Deleting the scene automatically revokes any remaining shares.
    await client.deleteScene({ iTwinId: ITWIN_ID, sceneId });
    await expect(client.getScene({ iTwinId: ITWIN_ID, sceneId })).rejects.toMatchObject({
      status: 404,
      code: "SceneNotFound",
    } as ScenesApiError);
  });

  it("create a share", async () => {
    const res = await client.postSceneShare({
      iTwinId: ITWIN_ID,
      sceneId,
      share: {},
    });

    expect(res.share.id).toBeDefined();
    expect(res.share.sceneId).toBe(sceneId);
    expect(res.share.iTwinId).toBe(ITWIN_ID);
    expect(res.share.shareKey.length).toBeGreaterThan(0);
    expect(res.share.contractName.length).toBeGreaterThan(0);
    expect(new Date(res.share.expiration).getTime()).toBeGreaterThan(Date.now());

    shareId = res.share.id;
  });

  it("get share by id", async () => {
    const res = await client.getSceneShare({ iTwinId: ITWIN_ID, sceneId, shareId });

    expect(res.share.id).toBe(shareId);
    expect(res.share.sceneId).toBe(sceneId);
    expect(res.share.iTwinId).toBe(ITWIN_ID);
    expect(res.share.shareKey.length).toBeGreaterThan(0);
  });

  it("list all shares for the scene", async () => {
    const res = await client.getAllSceneShares({ iTwinId: ITWIN_ID, sceneId });

    expect(res.shares.length).toBeGreaterThanOrEqual(1);
    expect(res.shares.map((s) => s.id)).toContain(shareId);
  });

  it("revoke share", async () => {
    await client.revokeSceneShare({ iTwinId: ITWIN_ID, sceneId, shareId });
    await expect(
      client.getSceneShare({ iTwinId: ITWIN_ID, sceneId, shareId }),
    ).rejects.toMatchObject({
      status: 404,
      code: "SceneShareNotFound",
    } as ScenesApiError);
  });
});

describe("Scene relationship operations", () => {
  let targetId: string;
  let draftId: string;

  afterAll(async () => {
    await client.deleteScene({ iTwinId: ITWIN_ID, sceneId: draftId });
    await client.deleteScene({ iTwinId: ITWIN_ID, sceneId: targetId });
  });

  it("create a draft of a scene and filter by relationship", async () => {
    const target = await client.postScene({
      iTwinId: ITWIN_ID,
      scene: { displayName: "DraftTargetScene", visibility: SceneVisibility.ITWIN },
    });
    targetId = target.scene.id;
    expect(target.scene.relationships).toBeUndefined();

    const relationships = {
      draftOf: { id: targetId, lastModifiedAtCreation: target.scene.lastModified },
    };
    const draft = await client.postScene({
      iTwinId: ITWIN_ID,
      scene: { displayName: "DraftScene", visibility: SceneVisibility.PRIVATE, relationships },
    });
    draftId = draft.scene.id;
    expect(draft.scene.relationships).toEqual(relationships);

    const fetched = await client.getSceneMetadata({ iTwinId: ITWIN_ID, sceneId: draftId });
    expect(fetched.scene.relationships).toEqual(relationships);

    const list = await client.getScenes({
      iTwinId: ITWIN_ID,
      relationship: SceneRelationshipType.DRAFT_OF,
      relatedSceneId: targetId,
    });
    expect(list.scenes.map((s) => s.id)).toEqual([draftId]);
  });
});

describe("Tag operations", () => {
  let tagId: string;
  let sceneId: string;

  afterAll(async () => {
    if (sceneId) {
      await client.deleteScene({ iTwinId: ITWIN_ID, sceneId });
      await expect(client.getScene({ iTwinId: ITWIN_ID, sceneId })).rejects.toMatchObject({
        status: 404,
        code: "SceneNotFound",
      } as ScenesApiError);
    }
  });

  it("create tag", async () => {
    const created = await client.postTag({
      iTwinId: ITWIN_ID,
      tag: { displayName: "ScenesClientTagA" },
    });

    expect(created.tag.id).toBeDefined();
    expect(created.tag.displayName).toBe("ScenesClientTagA");
    expect(created.tag.iTwinId).toBe(ITWIN_ID);

    tagId = created.tag.id;
  });

  it("get and update tag", async () => {
    const fetched = await client.getTag({ iTwinId: ITWIN_ID, tagId });
    expect(fetched.tag.id).toBe(tagId);
    expect(fetched.tag.displayName).toBe("ScenesClientTagA");

    const updated = await client.patchTag({
      iTwinId: ITWIN_ID,
      tagId,
      tag: { displayName: "ScenesClientTagB" },
    });
    expect(updated.tag.id).toBe(tagId);
    expect(updated.tag.displayName).toBe("ScenesClientTagB");
  });

  it("list tags", async () => {
    let found = false;
    const pages = await client.getAllTags({ iTwinId: ITWIN_ID });

    for await (const page of pages) {
      const tag = page.tags.find((t) => t.id === tagId);
      if (tag) {
        expect(tag.displayName).toBe("ScenesClientTagB");
        found = true;
        break;
      }
    }

    expect(found).toBe(true);
  });

  it("scene create/update with tagIds", async () => {
    const created = await client.postScene({
      iTwinId: ITWIN_ID,
      scene: {
        displayName: "TaggedSceneA",
        tagIds: [tagId],
      },
    });

    sceneId = created.scene.id;
    expect(created.scene.tags.map((t) => t.id)).toContain(tagId);

    const patched = await client.patchScene({
      iTwinId: ITWIN_ID,
      sceneId,
      scene: {
        tagIds: [],
      },
    });
    expect(patched.scene.tags).toStrictEqual([]);
  });

  it("delete tag removes it", async () => {
    await client.deleteTag({ iTwinId: ITWIN_ID, tagId });
    await expect(client.getTag({ iTwinId: ITWIN_ID, tagId })).rejects.toMatchObject({
      status: 404,
      code: "TagNotFound",
    } as ScenesApiError);
  });
});
