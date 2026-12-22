---
"@itwin/scenes-client": minor
---

Support scene relationships.

- Added scene relationship types and response guards (`SceneRelationships`, `SceneRelationshipsCreate`, `DraftRelationship`).
- Added new `SceneRelationshipType` enum for all supported relationships
  - The `draftOf` relationship marks a private scene as a working draft of another scene in the same iTwin. It cannot be updated to a different scene after creation.
- `getScenes` and `getAllScenes` now accept optional `relationship` and `relatedSceneId` params, allowing to filter scenes by relationship type and/or related scene id.
