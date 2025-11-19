import * as React from "react";

type Status = "initialized" | "gathering_information" | "outlining" | "generating_content" | "done" | "failed";

type Props = {
  status: Status | undefined;
};

export default function PostGenerationProgress({ status }: Props) {
  const steps: Array<{ key: Status; label: string }> = [
    { key: "gathering_information", label: "Gathering information" },
    { key: "outlining", label: "Outlining" },
    { key: "generating_content", label: "Generating content" },
    { key: "done", label: "Done" },
  ];

  const currentIndex = steps.findIndex(s => s.key === status);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        {steps.map((s, idx) => (
          <React.Fragment key={s.key}>
            <div className={`h-2 w-2 rounded-full ${idx <= currentIndex ? "bg-green-500" : "bg-neutral-400"}`} />
            {idx < steps.length - 1 && <div className={`h-0.5 flex-1 ${idx < currentIndex ? "bg-green-500" : "bg-neutral-300"}`} />}
          </React.Fragment>
        ))}
      </div>
      <div className="text-sm text-muted-foreground">
        {status === "failed" ? "Generation failed" : steps[currentIndex]?.label || "Starting"}
      </div>
    </div>
  );
}