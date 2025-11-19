import { createServerFn } from "@tanstack/react-start";
import { redirect } from "@tanstack/react-router";
import { getCookie, getRequest } from "@tanstack/react-start/server";
import { fetchSession, getCookieName } from "@convex-dev/better-auth/react-start";

// Get auth information for SSR using available cookies
export const fetchAuth = createServerFn({ method: "GET" }).handler(async () => {
  const { createAuth } = await import("../../convex/auth");
  const req = getRequest();
  let userId: string | undefined;
  try {
    const result = await Promise.race([
      fetchSession(req).then((r) => r.session).catch(() => null),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000)),
    ]);
    userId = result?.user.id;
  } catch {
    userId = undefined;
  }
  const sessionCookieName = getCookieName(createAuth);
  let token: string | undefined;
  try {
    token = getCookie(sessionCookieName);
  } catch {
    token = undefined;
  }
  return { userId, token };
});

export const readAuthCookie = createServerFn({ method: "GET" }).handler(async () => {
  const { createAuth } = await import("../../convex/auth");
  const sessionCookieName = getCookieName(createAuth);
  let token: string | undefined;
  try {
    token = getCookie(sessionCookieName);
  } catch {
    token = undefined;
  }
  return { token };
});

export const requireAuth = createServerFn({ method: "GET" }).handler(async () => {
  const { userId } = await fetchAuth();
  if (!userId) {
    throw redirect({ to: "/sign-in" });
  }
  return { userId };
});
