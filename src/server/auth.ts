import { createServerFn } from "@tanstack/react-start";
import { redirect } from "@tanstack/react-router";
import { getCookie, getRequest } from "@tanstack/react-start/server";
import { fetchSession, getCookieName } from "@convex-dev/better-auth/react-start";

// Get auth information for SSR using available cookies
export const fetchAuth = createServerFn({ method: "GET" }).handler(async () => {
  const { createAuth } = await import("../../convex/auth");
  const { session } = await fetchSession(getRequest());
  const sessionCookieName = getCookieName(createAuth);
  const token = getCookie(sessionCookieName);
  return {
    userId: session?.user.id,
    token,
  };
});

export const requireAuth = createServerFn({ method: "GET" }).handler(async () => {
  const { userId } = await fetchAuth();
  if (!userId) {
    throw redirect({ to: "/sign-in" });
  }
  return { userId };
});
