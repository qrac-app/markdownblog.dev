import { createServerFn } from "@tanstack/react-start";
import { fetchMutation } from "~/lib/auth-server";
import { api } from "../../convex/_generated/api";

type UpdatePasswordData = {
  currentPassword: string;
  newPassword: string;
};

export const updatePassword = createServerFn({ method: "POST" })
  .inputValidator((data: UpdatePasswordData) => data)
  .handler(async ({ data }) => {
    await fetchMutation(api.users.updateUserPassword, data)
  })
