import { createFileRoute } from "@tanstack/react-router";
import { DashboardPageWrapper } from "~/components/dashboard/base";
import { requireAuth } from "~/server/auth";
import { useTheme } from "~/components/provider/theme-provider";
import { FieldSet, FieldLegend, FieldGroup, FieldDescription } from "~/components/ui/field";
import { cn } from "~/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/settings/theming")({
  beforeLoad: async () => {
    await requireAuth();
  },
  component: Page,
});

function ThemeCard({
  label,
  value,
  selected,
  onSelect,
}: {
  label: string;
  value: "light" | "dark" | "system";
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "flex w-full max-w-[220px] flex-col items-center gap-2 rounded-xl border p-3 text-sm transition-all",
        selected ? "border-primary ring-2 ring-ring/40" : "hover:border-muted-foreground/40"
      )}
    >
      <div
        className={cn(
          "w-full rounded-lg border p-4",
          value === "dark" ? "bg-muted text-muted-foreground" : "bg-secondary text-secondary-foreground"
        )}
      >
        <div className="h-4 w-full rounded-md bg-current/20" />
        <div className="mt-2 h-3 w-2/3 rounded-md bg-current/20" />
        <div className="mt-1 h-3 w-1/2 rounded-md bg-current/20" />
      </div>
      <span className="mt-1 font-medium">{label}</span>
    </button>
  );
}

function Page() {
  const { theme, setTheme } = useTheme();

  function handleSelect(next: "light" | "dark" | "system") {
    setTheme(next);
    toast.success("Theme updated");
  }

  return (
    <DashboardPageWrapper>
      <div className="w-full overflow-auto">
        <div className="mx-auto max-w-3xl py-6 px-2">
          <FieldSet>
            <FieldLegend>Theme</FieldLegend>
            <FieldDescription>Select the theme for the dashboard.</FieldDescription>
            <FieldGroup className="mt-2">
              <div className="flex flex-wrap gap-4">
                <ThemeCard label="Light" value="light" selected={theme === "light"} onSelect={() => handleSelect("light")} />
                <ThemeCard label="Dark" value="dark" selected={theme === "dark"} onSelect={() => handleSelect("dark")} />
                <ThemeCard label="System" value="system" selected={theme === "system"} onSelect={() => handleSelect("system")} />
              </div>
            </FieldGroup>
          </FieldSet>
        </div>
      </div>
    </DashboardPageWrapper>
  );
}
