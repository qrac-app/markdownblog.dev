import { createFileRoute } from "@tanstack/react-router"
import { useAction, useMutation } from "convex/react"
import { api } from "convex/_generated/api"
import { useState } from "react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import { Button } from "~/components/ui/button"
import { Progress } from "~/components/ui/progress"
import { Textarea } from "~/components/ui/textarea"
import LanguageSelect from "~/components/forms/languageSelect"
import ToneSelect from "~/components/forms/toneSelect"
import PovSelect from "~/components/forms/povSelect"
import MultipleSelector, { type Option as MultiOption } from "~/components/multiple-selector"
import { requireAuth } from "~/server/auth"
import CircleCheckIcon from "~icons/lucide/circle-check"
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
      setExtracted({
        companyName: new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname,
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
    <div className="min-h-screen flex items-center justify-center p-6 bg-linear-to-br from-primary/5 via-background to-accent/10 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-primary/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/3 right-1/3 w-48 h-48 bg-accent/15 rounded-full blur-2xl animate-pulse delay-1000" />
        <div className="absolute top-2/3 right-1/4 w-32 h-32 bg-secondary/20 rounded-full blur-xl animate-pulse delay-500" />
      </div>
      {step === "enter" && (
        <Card className="w-full max-w-2xl backdrop-blur-xl bg-card/90 border-border/50 shadow-2xl relative overflow-hidden transition-all duration-500 hover:shadow-primary/20 hover:shadow-2xl group">
          {/* Subtle gradient overlay */}
          <div className="absolute inset-0 bg-linear-to-br from-primary/5 to-transparent opacity-50" />

          <CardHeader className="relative z-10 pb-8">
            <CardTitle className="text-3xl font-bold bg-linear-to-r from-primary to-primary/70 bg-clip-text text-transparent">
              Welcome to Your Blog Journey
            </CardTitle>
            <div className="w-16 h-1 bg-linear-to-r from-primary to-accent rounded-full mt-1 transition-all duration-300 group-hover:w-24" />
          </CardHeader>

          <CardContent className="space-y-6 relative z-10">
            <div className="space-y-4">
              <p className="text-muted-foreground leading-relaxed">
                Enter your website URL below. Our AI will analyze it to extract your unique brand voice and blog structure,
                then automatically create your company profile, project setup, and initial blog configuration.
              </p>
              <p className="text-sm text-muted-foreground/80 italic">
                You'll be able to review and customize everything before we save it.
              </p>
            </div>

            <div className="space-y-3">
              <Label htmlFor="url" className="text-sm font-medium text-foreground/90">Website URL</Label>
              <div className="relative group/input">
                <Input
                  id="url"
                  placeholder="https://example.com"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  className="h-12 bg-background/50 border-border/60 focus:border-primary/50 focus:ring-primary/20 transition-all duration-200 group-hover/input:border-primary/30"
                />
                <div className="absolute inset-0 bg-linear-to-r from-primary/10 to-accent/10 rounded-md opacity-0 group-focus-within/input:opacity-100 transition-opacity duration-200 pointer-events-none" />
              </div>
            </div>

            <Button
              onClick={onStart}
              className="w-full h-12 bg-linear-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-primary-foreground font-medium shadow-lg hover:shadow-xl hover:shadow-primary/25 transition-all duration-200 flex items-center justify-center"
            >
              Analyze & Create
            </Button>
          </CardContent>
        </Card>
      )}

      {step === "loading" && (
        <Card className="w-full max-w-2xl backdrop-blur-xl bg-card/90 border-border/50 shadow-2xl relative overflow-hidden">
          <div className="absolute inset-0 bg-linear-to-br from-primary/10 to-accent/5 opacity-50" />

          <CardHeader className="relative z-10">
            <CardTitle className="text-2xl font-bold bg-linear-to-r from-primary to-accent bg-clip-text text-transparent flex items-center gap-3">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              Analyzing Your Website
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-6 relative z-10 text-center">
            <p className="text-muted-foreground">Analyzing your website and extracting brand information...</p>

            <div className="flex justify-center">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                <div className="w-2 h-2 bg-primary rounded-full animate-pulse delay-100" />
                <div className="w-2 h-2 bg-primary rounded-full animate-pulse delay-200" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "review" && extracted && (
        <Card className="w-full max-w-2xl backdrop-blur-xl bg-card/90 border-border/50 shadow-2xl relative overflow-hidden group">
          <div className="absolute inset-0 bg-linear-to-br from-primary/5 to-accent/5 opacity-50" />

          <CardHeader className="relative z-10">
            <CardTitle className="text-2xl font-bold bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">
              Review & Customize
            </CardTitle>
            <p className="text-muted-foreground mt-2">Fine-tune the details we extracted from your website</p>
          </CardHeader>
          <CardContent className="space-y-6 relative z-10">
            <div className="grid gap-6">
              <div className="space-y-3">
                <Label htmlFor="companyName" className="text-sm font-medium">
                  Company Name
                </Label>
                <Input
                  id="companyName"
                  value={extracted.companyName}
                  onChange={(e) => setExtracted({ ...extracted!, companyName: e.target.value })}
                  className="h-11 bg-background/50 border-border/60 focus:border-primary/50 focus:ring-primary/20 transition-all duration-200"
                />
              </div>

              <div className="space-y-3">
                <Label htmlFor="companyDescription" className="text-sm font-medium">
                  Company Description
                </Label>
                <Textarea
                  id="companyDescription"
                  value={extracted.companyDescription}
                  onChange={(e) => setExtracted({ ...extracted!, companyDescription: e.target.value })}
                  className="min-h-[100px] bg-background/50 border-border/60 focus:border-primary/50 focus:ring-primary/20 transition-all duration-200 resize-none"
                  placeholder="Tell us about your company..."
                />
              </div>
            </div>
            <div className="bg-muted/30 rounded-xl p-6 space-y-6 border border-border/30">
              <h3 className="font-semibold text-foreground/90">
                Brand Voice Settings
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Language</Label>
                  <LanguageSelect value={extracted.language} onChange={(val) => setExtracted({ ...extracted!, language: val })} />
                </div>
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Tone of Voice</Label>
                  <ToneSelect value={extracted.toneOfVoice} onChange={(val) => setExtracted({ ...extracted!, toneOfVoice: val })} />
                </div>
                <div className="space-y-3 md:col-span-2">
                  <Label className="text-sm font-medium">Point of View</Label>
                  <PovSelect value={extracted.pointOfView} onChange={(val) => setExtracted({ ...extracted!, pointOfView: val })} />
                </div>
              </div>
            </div>
            <div className="space-y-3">
              <Label className="text-sm font-medium flex items-center justify-between gap-2">
                Blog Categories
                <span className="text-xs text-muted-foreground">(max 5)</span>
              </Label>
              <MultipleSelector
                value={(extracted.blogCategories || []).map((c) => ({ value: c, label: c })) as Array<MultiOption>}
                onChange={(opts) => setExtracted({ ...extracted!, blogCategories: (opts || []).map((o) => o.value).slice(0, 5) })}
                placeholder="Add categories"
                maxSelected={5}
                creatable
              />
            </div>

            <div className="flex items-center justify-between gap-6 pt-4 p-4 border rounded-lg bg-muted/30">
              <div className="flex-1 space-y-2 text-sm text-muted-foreground">
                <div>Confidence: {extracted.confidence}</div>
                <div className="flex items-center gap-3">
                  <Progress value={extracted.confidence === 'high' ? 90 : extracted.confidence === 'medium' ? 60 : 30} />
                  <span className="text-foreground/80">{extracted.confidence === 'high' ? 90 : extracted.confidence === 'medium' ? 60 : 30}/100</span>
                </div>
              </div>

              <Button
                onClick={onComplete}
                className="px-8 h-11 bg-linear-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-primary-foreground font-medium shadow-lg hover:shadow-xl hover:shadow-primary/25 transition-all duration-200 flex items-center justify-center"
              >
                Complete Setup
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "done" && (
        <Card className="w-full max-w-2xl backdrop-blur-xl bg-card/90 border-border/50 shadow-2xl relative overflow-hidden">
          <div className="absolute inset-0 bg-linear-to-br from-primary/10 to-accent/10 opacity-50" />
          <CardHeader className="relative z-10 text-center">
            <CardTitle className="text-3xl font-bold bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">
              Setup Complete
            </CardTitle>
          </CardHeader>
          <CardContent className="relative z-10 text-center space-y-6">
            <div className="space-y-4">
              <div className="w-20 h-20 rounded-full border border-primary/30 bg-primary/10 flex items-center justify-center mx-auto shadow-inner">
                <CircleCheckIcon className="size-10 text-primary" />
              </div>
              <div className="space-y-2">
                <p className="text-lg font-medium text-foreground">Your blog is ready to go!</p>
                <p className="text-muted-foreground">Redirecting you to the dashboard…</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
