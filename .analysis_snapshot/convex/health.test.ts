import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import schema from "./schema";

test("convex schema initializes", async () => {
  const t = convexTest(schema);
  expect(t).toBeTruthy();
});
