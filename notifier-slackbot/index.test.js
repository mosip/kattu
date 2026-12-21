import test from "node:test";
import assert from "node:assert/strict";
import {
  POST_MERGE_NOTIFY_WINDOW_MS,
  isDependabotCheck,
  getActionableFailedChecks,
  isOutsidePostMergeWindow,
} from "./index.js";

test("Dependabot check names are ignored", () => {
  assert.equal(isDependabotCheck({ name: "Dependabot" }), true);
  assert.equal(isDependabotCheck({ name: "dependabot updates" }), true);
  assert.equal(isDependabotCheck({ name: "inji-verify build upon a push" }), false);
});

test("Dependabot-only suites produce no actionable failures", () => {
  const failed = getActionableFailedChecks([
    { name: "Dependabot", conclusion: "failure" },
    { name: "CodeQL", conclusion: "success" },
  ]);
  assert.deepEqual(failed, []);
});

test("real CI failures stay actionable when Dependabot also failed", () => {
  const failed = getActionableFailedChecks([
    { name: "Dependabot", conclusion: "failure" },
    { name: "build-inji-verify-service / maven-build", conclusion: "failure" },
  ]);
  assert.equal(failed.length, 1);
  assert.equal(failed[0].name, "build-inji-verify-service / maven-build");
});

test("post-merge suites inside 24h of merge still notify", () => {
  const mergedAt = "2026-11-10T04:39:27Z";
  const suite = { created_at: "2026-11-10T04:40:00Z" };
  assert.equal(isOutsidePostMergeWindow(suite, mergedAt), false);
});

test("post-merge suites more than 24h after merge are stale", () => {
  const mergedAt = "2026-11-10T04:39:27Z";
  const suite = { created_at: "2026-12-17T13:09:54Z" };
  assert.equal(isOutsidePostMergeWindow(suite, mergedAt), true);
});

test("missing timestamps fail closed for post-merge alerts", () => {
  assert.equal(isOutsidePostMergeWindow({}, "2026-11-10T04:39:27Z"), true);
  assert.equal(
    isOutsidePostMergeWindow({ created_at: "2026-11-10T04:40:00Z" }, null),
    true
  );
});

test("updated_at is used when created_at is missing", () => {
  const mergedAt = "2026-11-10T04:39:27Z";
  assert.equal(
    isOutsidePostMergeWindow({ updated_at: "2026-11-10T05:00:00Z" }, mergedAt),
    false
  );
});

test("window constant is 24 hours", () => {
  assert.equal(POST_MERGE_NOTIFY_WINDOW_MS, 24 * 60 * 60 * 1000);
});
