"use client";

import { Link } from "@tanstack/react-router";
import { Button } from "~/components/ui/button";
import { Label } from "~/components/ui/label";
import { Switch } from "~/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import Linkedin from "~icons/lucide/linkedin";
import Github from "~icons/lucide/github";
import Moon from "~icons/lucide/moon";
import Sun from "~icons/lucide/sun";
import Twitter from "~icons/lucide/twitter";
import { useTheme } from "./provider/theme-provider";

const SOCIAL_LINKS = [
  { label: "Twitter", Icon: Twitter, href: "https://x.com/jonasfroeller" },
  { label: "LinkedIn", Icon: Linkedin, href: "https://www.linkedin.com/company/merginit" },
  { label: "GitHub", Icon: Github, href: "https://github.com/merginit" },
] as const;

function SocialIconsRow() {
  return (
    <TooltipProvider>
      <div className="mb-6 flex space-x-3">
        {SOCIAL_LINKS.map(({ label, Icon, href }) => (
          <Tooltip key={label}>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon" className="rounded-full" asChild>
                <a href={href} target="_blank" rel="noopener noreferrer">
                  <Icon className="h-4 w-4" />
                  <span className="sr-only">{label}</span>
                </a>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Follow us on {label}</p>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}

export default function Footer() {
  const { theme, setTheme } = useTheme();
  const isClient = typeof window !== "undefined";
  const resolvedTheme = theme === "system"
    ? (isClient && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : theme;
  const isDarkMode = resolvedTheme === "dark";

  return (
    <footer className="relative border-t bg-background text-foreground transition-colors duration-300">
      <div className="container mx-auto px-4 py-12 md:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <h2 className="mb-4 text-3xl font-bold tracking-tight">Follow Us</h2>
            <SocialIconsRow />
          </div>
          <div>
            <h3 className="mb-4 text-xl font-semibold">Quick Links</h3>
            <nav className="space-y-2 text-sm">
              <Link
                to="/"
                className="block transition-colors hover:text-primary"
              >
                Home
              </Link>
              {/* <Link
                to="/about-us"
                className="block transition-colors hover:text-primary"
              >
                About Us
              </Link>
              <Link
                to="/services"
                className="block transition-colors hover:text-primary"
              >
                Services
              </Link>
              <Link
                to="/products"
                className="block transition-colors hover:text-primary"
              >
                Products
              </Link> */}
              <a
                href="mailto:jonas@merginit.com"
                className="block transition-colors hover:text-primary"
              >
                Contact
              </a>
            </nav>
          </div>
          <div>
            <h3 className="mb-4 text-xl font-semibold">Contact Us</h3>
            <address className="space-y-2 text-sm not-italic">
              <span className="font-bold"><a href="https://merginit.com" target="_blank" rel="noopener noreferrer" className="hover:text-primary">MerginIT e.U.</a></span><br></br>
              Email:&nbsp;
              <a href="mailto:jonas@merginit.com" className="hover:text-primary">
                jonas@merginit.com
              </a>
            </address>
          </div>
          <div className="relative">
            <h3 className="mb-4 text-xl font-semibold">Theme</h3>
            <div className="flex items-center space-x-2">
              <Sun className="h-4 w-4" />
              <Switch
                id="dark-mode"
                checked={isDarkMode}
                onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
              />
              <Moon className="h-4 w-4" />
              <Label htmlFor="dark-mode" className="sr-only">
                Toggle dark mode
              </Label>
            </div>
          </div>
        </div>
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t pt-8 text-center md:flex-row">
          <p className="text-sm text-muted-foreground">
            © {new Intl.DateTimeFormat(undefined, { year: "numeric" }).format(new Date())} MerginIT e.U. All rights reserved.
          </p>
          {/* TODO: update links to accurate local ones */}
          <nav className="flex gap-4 text-sm">
            <a href="https://ocrmd.com/privacy-policy" className="transition-colors hover:text-primary">
              Privacy Policy
            </a>
            <a href="https://ocrmd.com/terms-and-conditions" className="transition-colors hover:text-primary">
              Terms of Service
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
