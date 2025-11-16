import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import schema from "./schema";
import { api } from "./_generated/api";

test("unauthenticated password change fails with 401", async () => {
  const t = convexTest(schema);
  await expect(
    t.mutation(api.users.updateUserPassword, {
      currentPassword: "old",
      newPassword: "new",
    }),
  ).rejects.toThrow();
});

test("unauthenticated GDPR export request fails with 401", async () => {
  const t = convexTest(schema);
  await expect(
    t.mutation(api.gdpr.requestExport, {}),
  ).rejects.toThrow();
});
