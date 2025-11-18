import { createFileRoute, redirect } from "@tanstack/react-router"
import { useState } from "react"
import { Button } from "~/components/ui/button"
import OnboardingUI from "~/components/onboarding/OnboardingUI"
import type { ExtractedWebsiteData } from "../../convex/firecrawl.schema"

export const Route = createFileRoute("/testing")({
  beforeLoad: () => {
    const isServer = typeof window === "undefined"
    const isDev = isServer ? process.env.NODE_ENV === "development" : import.meta.env.DEV
    if (!isDev) throw redirect({ to: "/" })
  },
  component: TestingPage,
})

function TestingPage() {
  const [step, setStep] = useState<"enter" | "loading" | "review" | "done">("review")
  const [websiteUrl, setWebsiteUrl] = useState("")
  const [extracted, setExtracted] = useState<ExtractedWebsiteData | null>({
    companyName: "Acme Co.",
    companyDescription: "We build great things.",
    language: "en",
    toneOfVoice: "conversational",
    pointOfView: "second-person",
    hasExistingBlog: false,
    blogCategories: ["news", "guides"],
    confidence: "medium",
  })

  const onStart = () => {
    const url = websiteUrl.trim()
    if (!url) return
    const candidate = /^https?:\/\//i.test(url) ? url : `https://${url}`
    let host: string
    try {
      host = new URL(candidate).hostname
    } catch {
      return
    }
    setStep("loading")
    const next: ExtractedWebsiteData = {
      companyName: host,
      companyDescription: "",
      language: "en",
      toneOfVoice: "conversational",
      pointOfView: "second-person",
      hasExistingBlog: false,
      blogCategories: [],
      confidence: "medium",
    }
    setExtracted(next)
    setStep("review")
  }

  const onComplete = () => {
    setStep("done")
  }

  return (
    <div className="w-full">
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-20 flex gap-2 bg-background/80 backdrop-blur border rounded-full px-4 py-2 shadow-sm">
        <Button variant="outline" onClick={() => setStep("enter")}>Enter</Button>
        <Button variant="outline" onClick={() => setStep("loading")}>Loading</Button>
        <Button variant="default" onClick={() => setStep("review")}>Review</Button>
        <Button variant="outline" onClick={() => setStep("done")}>Done</Button>
      </div>
      <OnboardingUI
        step={step}
        websiteUrl={websiteUrl}
        extracted={extracted}
        onStart={onStart}
        onComplete={onComplete}
        onWebsiteUrlChange={setWebsiteUrl}
        onExtractedChange={(partial) =>
          setExtracted((prev) =>
            prev
              ? { ...prev, ...partial }
              : {
                  companyName: "",
                  companyDescription: "",
                  language: "en",
                  toneOfVoice: "conversational",
                  pointOfView: "second-person",
                  hasExistingBlog: false,
                  blogCategories: [],
                  confidence: "medium",
                  ...partial,
                },
          )
        }
      />
    </div>
  )
}
