import test from "node:test";
import assert from "node:assert/strict";
import {
  hasAdminClaim,
  isConfiguredAdminIdentity,
  normalizeEmail,
} from "../../src/core/permissions/adminPolicy.js";

test("normalizeEmail trims and lowercases addresses", () => {
  assert.equal(normalizeEmail("  OWNER@Example.COM "), "owner@example.com");
});

test("only the configured UID and email match the Admin identity", () => {
  const configuration = { adminUid: "owner-uid", adminEmail: "owner@example.com" };

  assert.equal(
    isConfiguredAdminIdentity(
      { uid: "owner-uid", email: " OWNER@example.com " },
      configuration,
    ),
    true,
  );
  assert.equal(
    isConfiguredAdminIdentity(
      { uid: "student-uid", email: "owner@example.com" },
      configuration,
    ),
    false,
  );
  assert.equal(
    isConfiguredAdminIdentity(
      { uid: "owner-uid", email: "student@example.com" },
      configuration,
    ),
    false,
  );
  assert.equal(isConfiguredAdminIdentity({ uid: "owner-uid" }, configuration), false);
});

test("Admin access requires the boolean custom claim", () => {
  assert.equal(hasAdminClaim({ admin: true }), true);
  assert.equal(hasAdminClaim({ admin: false }), false);
  assert.equal(hasAdminClaim({ role: "admin" }), false);
  assert.equal(hasAdminClaim(null), false);
});
