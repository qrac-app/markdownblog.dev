import { createFileRoute } from "@tanstack/react-router";
import { DashboardPageWrapper } from "~/components/dashboard/base";
import { requireAuth } from "~/server/auth";
import { useState } from "react";
import { Input } from "~/components/ui/input";
import { Button } from "~/components/ui/button";
import { FieldSet, FieldLegend, FieldGroup, Field, FieldLabel, FieldDescription, FieldContent, FieldError } from "~/components/ui/field";
import { toast } from "sonner";
import { updatePassword, requestDataExport, deleteAccount } from "~/server/users";
import { useQuery } from "convex/react";
import { api } from "convex/_generated/api";
import { Alert, AlertTitle, AlertDescription } from "~/components/ui/alert";
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "~/components/ui/alert-dialog";
import { useRouter } from "~/hooks/use-router";
import { signOut } from "~/lib/auth-client";
import AlertCircle from "~icons/lucide/alert-circle";
import TrashIcon from "~icons/lucide/trash-2";
import KeyIcon from "~icons/lucide/key";
import DownloadIcon from "~icons/lucide/download";

export const Route = createFileRoute("/dashboard/settings/account")({
  beforeLoad: async () => {
    await requireAuth();
  },
  component: Page,
});

function Page() {
  const capability = useQuery(api.auth.getPasswordCapability, {})
  const exportCapability = useQuery(api.gdpr.getExportCapability, {})
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [exporting, setExporting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();

  const formatDate = (ts?: number) => {
    if (!ts) return undefined;
    try {
      return new Intl.DateTimeFormat(undefined, {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }).format(ts);
    } catch {
      return new Date(ts).toLocaleString();
    }
  };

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

  const handleDownloadLatest = async () => {
    try {
      const url = exportCapability?.latestExportUrl;
      if (!url) return;
      setDownloading(true);
      const res = await fetch(url);
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const ts = exportCapability?.lastExportAt ?? Date.now();
      const iso = new Date(ts).toISOString().replace(/[:.]/g, "-");
      const fileName = `markdownblog.dev-export-${iso}.json`;
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);
      toast.success("Download started");
    } catch (err) {
      toast.error("Failed to download export.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <DashboardPageWrapper>
      <div className="w-full overflow-auto">
        <div className="mx-auto max-w-2xl py-6 px-2">
          {capability === undefined ? (
            <FieldSet>
              <FieldLegend className="flex items-center gap-2">
                <KeyIcon className="h-4 w-4" />
                Password
              </FieldLegend>
              <FieldDescription className="mt-2">
                Loading password settings…
              </FieldDescription>
            </FieldSet>
          ) : capability.canChangePassword ? (
            <form onSubmit={onSubmit}>
              <FieldSet>
                <FieldLegend className="flex items-center gap-2">
                  <KeyIcon className="h-4 w-4" />
                  Password
                </FieldLegend>
                <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 p-6">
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
                    <div className="mt-4 flex justify-end">
                      <Button type="submit" disabled={submitting}>
                        {submitting ? "Updating..." : "Update password"}
                      </Button>
                    </div>
                  </FieldGroup>
                </div>
              </FieldSet>
            </form>
          ) : (
            <FieldSet>
              <FieldLegend className="flex items-center gap-2">
                <KeyIcon className="h-4 w-4" />
                Password
              </FieldLegend>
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

          <FieldSet className="mt-8">
            <FieldLegend className="flex items-center gap-2">
              <DownloadIcon className="h-4 w-4" />
              Data Export
            </FieldLegend>
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 p-6">
              <FieldGroup>
                <Field>
                  <FieldLabel className="text-gray-900 dark:text-gray-100 font-medium">Export all the data we store about you</FieldLabel>
                  <FieldContent>
                    <FieldDescription className="text-gray-700 dark:text-gray-300">
                      {(() => {
                        if (!exportCapability) return "Checking export capability...";
                        if (exportCapability.canExport) {
                          const last = formatDate(exportCapability.lastExportAt);
                          return last ? `Last requested at ${last}. You can request a new export now.` : "You can request a new export now. (possible every 3 hours)";
                        }
                        const next = formatDate(exportCapability.nextAvailableAt);
                        return next ? `Next export available at ${next}.` : "Export rate-limited. Try again later.";
                      })()}
                    </FieldDescription>
                    <div className="flex items-center gap-3">
                      <Button
                        onClick={async () => {
                          try {
                            setExporting(true);
                            await requestDataExport({});
                            toast.success("Export requested. A download will be available shortly.");
                          } catch (err) {
                            toast.error("Failed to request export.");
                          } finally {
                            setExporting(false);
                          }
                        }}
                        disabled={!exportCapability?.canExport || exporting}
                      >
                        {exporting ? "Requesting..." : "Request export"}
                      </Button>
                      {exportCapability?.latestExportUrl ? (
                        <Button variant="outline" onClick={handleDownloadLatest} disabled={downloading}>
                          {downloading ? "Downloading..." : "Download last export"}
                        </Button>
                      ) : null}
                    </div>
                  </FieldContent>
                </Field>
              </FieldGroup>
            </div>
          </FieldSet>

          <FieldSet className="mt-8">
            <FieldLegend className="text-red-600 dark:text-red-400 font-semibold flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              Danger Zone
            </FieldLegend>
            <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 p-6">
              <FieldGroup>
                <Field>
                  <div className="flex items-end justify-between">
                    <div className="flex-1">
                      <FieldLabel className="text-red-900 dark:text-red-100 font-medium">Delete account</FieldLabel>
                      <p className="text-sm text-red-700 dark:text-red-300 mt-1">This action cannot be undone. All your data will be permanently deleted.</p>
                    </div>
                    <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm" className="ml-4">
                          <TrashIcon className="h-4 w-4 mr-2" />
                          Delete account
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action permanently deletes your account and all associated data.<br></br>Type DELETE to confirm.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <div className="mt-2">
                          <Input
                            placeholder="Type DELETE"
                            value={deleteConfirmText}
                            onChange={(e) => setDeleteConfirmText(e.target.value)}
                          />
                        </div>
                        <AlertDialogFooter>
                          <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={async () => {
                              if (deleteConfirmText !== "DELETE") {
                                toast.error("Please type DELETE to confirm.");
                                return;
                              }
                              try {
                                setDeleting(true);
                                await deleteAccount({});
                                toast.success("Account deleted.");
                                try {
                                  await signOut();
                                } catch (signOutErr) {
                                  console.error("Sign out failed after account deletion:", signOutErr);
                                  toast.error("Account deleted but sign out failed. Please refresh.");
                                }
                                router.replace("/");
                              } catch (err) {
                                toast.error("Failed to delete account.");
                              } finally {
                                setDeleting(false);
                              }
                            }}
                            disabled={deleting || deleteConfirmText !== "DELETE"}
                          >
                            {deleting ? "Deleting..." : "Confirm delete"}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </Field>
              </FieldGroup>
            </div>
          </FieldSet>
        </div>
      </div>
    </DashboardPageWrapper>
  );
}
