import { createServerFn } from "@tanstack/react-start";
import { fetchAction, fetchMutation } from "~/lib/auth-server";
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

export const deleteAccount = createServerFn({ method: "POST" })
  .handler(async () => {
    await fetchMutation(api.users.deleteAccount, {})
  })

export const requestDataExport = createServerFn({ method: "POST" })
  .handler(async () => {
    const { exportId } = await fetchMutation(api.gdpr.requestExport, {})
    await fetchAction(api.gdpr.startExport, { exportId })
  })
