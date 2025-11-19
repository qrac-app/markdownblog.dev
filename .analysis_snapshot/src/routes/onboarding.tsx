import { createFileRoute } from "@tanstack/react-router"
import { useAction, useMutation } from "convex/react"
import { api } from "convex/_generated/api"
import { useState } from "react"
import { toast } from "sonner"
import { normalizeDomain } from "~/lib/validators"
import OnboardingUI from "~/components/onboarding/OnboardingUI"
import { requireAuth } from "~/server/auth"
import { useRouter } from "~/hooks/use-router"

export const Route = createFileRoute("/onboarding")({
  beforeLoad: async () => {
    await requireAuth()
  },
  component: Page,
})

function Page() {
  const router = useRouter()
  const start = useAction(api.onboarding.startOnboarding)
  const complete = useMutation(api.onboarding.completeOnboarding)

  const [step, setStep] = useState<"enter" | "loading" | "review" | "done">("enter")
  const [websiteUrl, setWebsiteUrl] = useState("")
  const [extracted, setExtracted] = useState<Awaited<ReturnType<typeof start>> | null>(null)

  const onStart = async () => {
    const url = websiteUrl.trim()
    if (!url) {
      toast.error("Enter a website URL")
      return
    }
    setStep("loading")
    try {
      const res = await start({ websiteUrl: url })
      setExtracted(res)
      setStep("review")
    } catch (e: any) {
      toast.error(typeof e?.message === "string" ? e.message : "Extraction failed")
      const domain = normalizeDomain(url)
      const fallbackName = domain ?? url
      setExtracted({
        companyName: fallbackName,
        companyDescription: "",
        language: "en",
        toneOfVoice: "conversational",
        pointOfView: "second-person",
        hasExistingBlog: false,
        blogCategories: [],
        confidence: "low",
      })
      setStep("review")
    }
  }

  const onComplete = async () => {
    if (!extracted) return
    try {
      const { companyId, projectId, blogIds } = await complete({
        companyName: extracted.companyName,
        companyDescription: extracted.companyDescription,
        websiteUrl,
        language: extracted.language,
        toneOfVoice: extracted.toneOfVoice,
        pointOfView: extracted.pointOfView,
        blogCategories: extracted.blogCategories,
      })
      toast.success("Onboarding completed")
      const blogId = blogIds?.[0] ? String(blogIds[0]) : undefined
      const q = new URLSearchParams()
      q.set("companyId", String(companyId))
      q.set("projectId", String(projectId))
      if (blogId) q.set("blogId", blogId)
      router.replace(`/dashboard/overview?${q.toString()}`)
      setStep("done")
    } catch (e: any) {
      toast.error(typeof e?.message === "string" ? e.message : "Setup failed")
    }
  }

  return (
    <OnboardingUI
      step={step}
      websiteUrl={websiteUrl}
      extracted={extracted}
      onStart={onStart}
      onComplete={onComplete}
      onWebsiteUrlChange={setWebsiteUrl}
      onExtractedChange={(partial) => setExtracted(extracted ? { ...extracted, ...partial } : null)}
    />
  )
}
