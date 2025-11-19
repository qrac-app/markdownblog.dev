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
import CircleCheckIcon from "~icons/lucide/circle-check"
import { motion } from "motion/react"
import { useState, useEffect } from "react"
type ExtractedWebsiteData = {
  companyName: string
  companyDescription: string
  language: string
  toneOfVoice:
    | "authoritative"
    | "conversational"
    | "educational"
    | "technical"
    | "analytical"
    | "inspirational"
    | "empathetic"
  pointOfView: "second-person" | "first-person-plural" | "third-person"
  hasExistingBlog: boolean
  blogCategories: Array<string>
  confidence: "high" | "medium" | "low"
}

type Step = "enter" | "loading" | "review" | "done"

type Props = {
  step: Step
  websiteUrl: string
  extracted: ExtractedWebsiteData | null
  onStart: () => void
  onComplete: () => void
  onWebsiteUrlChange: (v: string) => void
  onExtractedChange: (partial: Partial<ExtractedWebsiteData>) => void
}

function LoadingText() {
  const [dotCount, setDotCount] = useState(1)
  
  useEffect(() => {
    const interval = setInterval(() => {
      setDotCount(prev => prev === 3 ? 1 : prev + 1)
    }, 500)
    
    return () => clearInterval(interval)
  }, [])
  
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-lg">
        Analyzing your website and extracting brand information
        <span className="inline-block w-6 text-left">{'.'.repeat(dotCount)}</span>
      </p>
      <ul className="text-sm text-muted-foreground/80 space-y-2 list-none">
        <li>Scanning content and structure</li>
        <li>Identifying tone of voice and writing style</li>
        <li>Detecting company information and categories</li>
        <li>Preparing your personalized blog setup</li>
      </ul>
    </div>
  )
}

function RedirectingText() {
  const [dotCount, setDotCount] = useState(1)
  
  useEffect(() => {
    const interval = setInterval(() => {
      setDotCount(prev => prev === 3 ? 1 : prev + 1)
    }, 500)
    
    return () => clearInterval(interval)
  }, [])
  
  return (
    <p className="text-muted-foreground">
      Redirecting you to the dashboard
      <span className="inline-block w-6 text-left">{'.'.repeat(dotCount)}</span>
    </p>
  )
}

export default function OnboardingUI({ step, websiteUrl, extracted, onStart, onComplete, onWebsiteUrlChange, onExtractedChange }: Props) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-linear-to-br from-primary/5 via-background to-accent/10 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-primary/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/3 right-1/3 w-48 h-48 bg-accent/15 rounded-full blur-2xl animate-pulse delay-1000" />
        <div className="absolute top-2/3 right-1/4 w-32 h-32 bg-secondary/20 rounded-full blur-xl animate-pulse delay-500" />
      </div>

      {step === "enter" && (
        <Card className="w-full max-w-2xl backdrop-blur-xl bg-card/90 border-border/50 shadow-2xl relative overflow-hidden transition-all duration-500 group">
          <div className="absolute inset-0 bg-linear-to-br from-primary/5 to-transparent opacity-50" />
          <CardHeader className="relative z-10 pb-8">
            <CardTitle className="text-3xl font-bold bg-linear-to-r from-primary to-primary/70 bg-clip-text text-transparent">Onboarding</CardTitle>
            <div className="w-16 h-1 bg-linear-to-r from-primary to-accent rounded-full mt-1 transition-all duration-300 group-hover:w-24" />
          </CardHeader>
          <CardContent className="space-y-6 relative z-10">
            <div className="space-y-4">
              <p className="text-muted-foreground leading-relaxed">Enter your website URL below. Our AI will analyze it to extract your unique brand voice and blog structure, then automatically create your company profile, project setup, and initial blog configuration.</p>
              <p className="text-sm text-muted-foreground/80 italic">You'll be able to review and customize everything before we save it.</p>
            </div>
            <div className="space-y-3">
              <Label htmlFor="url" className="text-sm font-medium text-foreground/90">Website URL</Label>
              <div className="relative">
                <Input id="url" placeholder="https://example.com" value={websiteUrl} onChange={(e) => onWebsiteUrlChange(e.target.value)} className="h-12 bg-background/50 border-border/60 focus:border-primary/50 focus:ring-primary/20 transition-all duration-200" />
              </div>
            </div>
            <Button onClick={onStart} className="w-full h-12 bg-linear-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-primary-foreground font-medium shadow-lg hover:shadow-xl hover:shadow-primary/25 transition-all duration-200">Analyze & Create</Button>
          </CardContent>
        </Card>
      )}

      {step === "loading" && (
        <Card className="w-full max-w-2xl backdrop-blur-xl bg-card/90 border-border/50 shadow-2xl relative overflow-hidden">
          <div className="absolute inset-0 bg-linear-to-br from-primary/10 to-accent/5 opacity-50" />
          <CardContent className="space-y-8 relative z-10 text-center">
            <div className="space-y-6">
              <CardTitle className="text-3xl font-bold bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">
                Analyzing Your Website
              </CardTitle>
              
              <LoadingText />
            </div>
            
            <div className="flex justify-center py-4">
              <div className="flex gap-2">
                {[0, 1, 2].map((index) => (
                  <motion.div
                    key={index}
                    className="w-3 h-3 bg-primary rounded-full"
                    animate={{
                      y: [0, -12, 0],
                      opacity: [0.4, 1, 0.4]
                    }}
                    transition={{
                      duration: 1.2,
                      repeat: Infinity,
                      delay: index * 0.2,
                      ease: "easeInOut"
                    }}
                  />
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "review" && extracted && (
        <Card className="w-full max-w-2xl backdrop-blur-xl bg-card/90 border-border/50 shadow-2xl relative overflow-hidden">
          <div className="absolute inset-0 bg-linear-to-br from-primary/5 to-accent/5 opacity-50" />
          <CardHeader className="relative z-10">
            <CardTitle className="text-2xl font-bold bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">Review & Customize</CardTitle>
            <p className="text-muted-foreground mt-2">Fine-tune the details we extracted from your website</p>
          </CardHeader>
          <CardContent className="space-y-6 relative z-10">
            <div className="grid gap-6">
              <div className="space-y-3">
                <Label htmlFor="companyName" className="text-sm font-medium">Company Name</Label>
                <Input id="companyName" value={extracted.companyName} onChange={(e) => onExtractedChange({ companyName: e.target.value })} className="h-11 bg-background/50 border-border/60 focus:border-primary/50 focus:ring-primary/20 transition-all duration-200" />
              </div>
              <div className="space-y-3">
                <Label htmlFor="companyDescription" className="text-sm font-medium">Company Description</Label>
                <Textarea id="companyDescription" value={extracted.companyDescription} onChange={(e) => onExtractedChange({ companyDescription: e.target.value })} className="min-h-[100px] bg-background/50 border-border/60 focus:border-primary/50 focus:ring-primary/20 transition-all duration-200 resize-none" placeholder="Tell us about your company..." />
              </div>
            </div>

            <div className="bg-muted/30 rounded-xl p-6 space-y-6 border border-border/30">
              <h3 className="font-semibold text-foreground/90">Brand Voice Settings</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Language</Label>
                  <LanguageSelect value={extracted.language} onChange={(val) => onExtractedChange({ language: val })} />
                </div>
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Tone of Voice</Label>
                  <ToneSelect value={extracted.toneOfVoice} onChange={(val) => onExtractedChange({ toneOfVoice: val })} />
                </div>
                <div className="space-y-3 md:col-span-2">
                  <Label className="text-sm font-medium">Point of View</Label>
                  <PovSelect value={extracted.pointOfView} onChange={(val) => onExtractedChange({ pointOfView: val })} />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <Label className="text-sm font-medium flex items-center justify-between gap-2">Blog Categories <span className="text-xs text-muted-foreground">(max 5)</span></Label>
              <MultipleSelector value={(extracted.blogCategories || []).map((c: string) => ({ value: c, label: c })) as Array<MultiOption>} onChange={(opts: Array<MultiOption> | undefined) => onExtractedChange({ blogCategories: (opts || []).map((o: MultiOption) => o.value).slice(0, 5) })} placeholder="Add categories" maxSelected={5} creatable />
            </div>

            <div className="flex items-center justify-between gap-6 pt-4 p-4 border rounded-lg bg-muted/30">
              <div className="flex-1 space-y-2 text-sm text-muted-foreground">
                <div>Confidence: {extracted.confidence}</div>
                <div className="flex items-center gap-3">
                  <Progress value={extracted.confidence === "high" ? 90 : extracted.confidence === "medium" ? 60 : 30} />
                  <span className="text-foreground/80">{extracted.confidence === "high" ? 90 : extracted.confidence === "medium" ? 60 : 30}/100</span>
                </div>
              </div>
              <Button onClick={onComplete} className="px-8 h-11 bg-linear-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-primary-foreground font-medium shadow-lg hover:shadow-xl hover:shadow-primary/25 transition-all duration-200">Complete Setup</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "done" && (
        <Card className="w-full max-w-2xl backdrop-blur-xl bg-card/90 border-border/50 shadow-2xl relative overflow-hidden">
          <div className="absolute inset-0 bg-linear-to-br from-primary/10 to-accent/10 opacity-50" />
          <CardHeader className="relative z-10 text-center">
            <CardTitle className="text-3xl font-bold bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">Setup Complete</CardTitle>
          </CardHeader>
          <CardContent className="relative z-10 text-center space-y-6">
            <div className="space-y-4">
              <div className="w-20 h-20 rounded-full border border-primary/30 bg-primary/10 flex items-center justify-center mx-auto shadow-inner">
                <CircleCheckIcon className="size-10 text-primary" />
              </div>
              <div className="space-y-2">
                <p className="text-lg font-medium text-foreground">Your blog is ready to go!</p>
                <RedirectingText />
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
