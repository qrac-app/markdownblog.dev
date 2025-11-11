import { createFileRoute } from "@tanstack/react-router";
import { DashboardPageWrapper } from "~/components/dashboard/base";
import { requireAuth } from "~/server/auth";
import { useState } from "react";
import { Input } from "~/components/ui/input";
import { Button } from "~/components/ui/button";
import { FieldSet, FieldLegend, FieldGroup, Field, FieldLabel, FieldDescription, FieldContent, FieldError } from "~/components/ui/field";
import { toast } from "sonner";
import { updatePassword } from "~/server/users";
import { useQuery } from "convex/react";
import { api } from "convex/_generated/api";
import { Alert, AlertTitle, AlertDescription } from "~/components/ui/alert";

export const Route = createFileRoute("/dashboard/settings/account")({
  beforeLoad: async () => {
    await requireAuth();
  },
  component: Page,
});

function Page() {
  const capability = useQuery(api.auth.getPasswordCapability, {})
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nextErrors: string[] = [];
    if (!currentPassword) nextErrors.push("Current password is required.");
    if (!newPassword) nextErrors.push("New password is required.");
    if (newPassword && newPassword.length < 8) nextErrors.push("New password must be at least 8 characters.");
    if (newPassword !== confirmPassword) nextErrors.push("Passwords do not match.");

    setErrors(nextErrors);
    if (nextErrors.length > 0) {
      toast.error("Please fix the form errors.");
      return;
    }

    try {
      setSubmitting(true);
      await updatePassword({ data: { currentPassword, newPassword } });
      toast.success("Password updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error("Failed to update password.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardPageWrapper>
      <div className="w-full overflow-auto">
        <div className="mx-auto max-w-2xl py-6 px-2">
          {capability?.canChangePassword ? (
            <form onSubmit={onSubmit}>
              <FieldSet>
                <FieldLegend>Password</FieldLegend>
                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor="current">Current password</FieldLabel>
                    <FieldContent>
                      <Input id="current" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
                      <FieldDescription>Enter your existing password.</FieldDescription>
                    </FieldContent>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="new">New password</FieldLabel>
                    <FieldContent>
                      <Input id="new" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                      <FieldDescription>Minimum 8 characters. Use a strong passphrase.</FieldDescription>
                    </FieldContent>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="confirm">Confirm new password</FieldLabel>
                    <FieldContent>
                      <Input id="confirm" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                    </FieldContent>
                  </Field>
                  <FieldError errors={errors.map((m) => ({ message: m }))} />
                </FieldGroup>
                <div className="mt-6 flex justify-end">
                  <Button type="submit" disabled={submitting}>
                    {submitting ? "Updating..." : "Update password"}
                  </Button>
                </div>
              </FieldSet>
            </form>
          ) : (
            <FieldSet>
              <FieldLegend>Password</FieldLegend>
              <Alert className="mt-2">
                <AlertTitle>Password change disabled</AlertTitle>
                <AlertDescription>
                  {(() => {
                    const providers = (capability?.providers ?? []).filter((p) => p !== "credential");
                    const providerText = providers.length > 0 ? providers.join(", ") : "OAuth";
                    return `Your account is signed in with ${providerText}. Password changes are disabled for OAuth accounts.`;
                  })()}
                </AlertDescription>
              </Alert>
            </FieldSet>
          )}
        </div>
      </div>
    </DashboardPageWrapper>
  );
}
