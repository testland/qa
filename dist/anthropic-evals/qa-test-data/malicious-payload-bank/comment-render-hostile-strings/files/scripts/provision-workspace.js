'use strict';

const sample = require('../seed/sample-workspace.json');

// Called by the signup flow once a workspace row exists.
async function provisionWorkspace(db, workspaceId) {
  const projectId = await db.insertProject(workspaceId, sample.project);
  for (const comment of sample.comments) {
    await db.insertComment(workspaceId, projectId, comment);
  }
}

module.exports = { provisionWorkspace };
