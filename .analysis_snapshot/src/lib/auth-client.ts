import { createAuthClient } from "better-auth/react";
import { passkeyClient } from "better-auth/client/plugins";
import { convexClient } from "@convex-dev/better-auth/client/plugins";

export const authClient = createAuthClient({
  plugins: [convexClient(), passkeyClient()],
});

export const {
  signIn,
  signOut,
  signUp,
  useSession
} = authClient;

export const isSignedIn = (
  session: { user?: { id?: string | null } } | null | undefined,
): boolean => Boolean(session?.user?.id);
