"use client"

import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Checkbox } from "~/components/ui/checkbox";
import { useState } from "react";
import Loader2 from "~icons/lucide/loader";
import Key from "~icons/lucide/key";
import { signIn } from "~/lib/auth-client";
import { FieldGroup, Field, FieldLabel, FieldDescription, FieldSeparator } from "~/components/ui/field";
import GithubIcon from "~icons/simple-icons/github";

/*
import GoogleIcon from "~icons/simple-icons/google";
import TwitterIcon from "~icons/simple-icons/twitter";
import LinkedinIcon from "~icons/simple-icons/linkedin";
import GitlabIcon from "~icons/simple-icons/gitlab";
import AppleIcon from "~icons/simple-icons/apple";
import MicrosoftIcon from "~icons/simple-icons/microsoft";
import DiscordIcon from "~icons/simple-icons/discord";
import FacebookIcon from "~icons/simple-icons/facebook";
*/

import { Link } from "@tanstack/react-router";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  return (
    <Card className="max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-lg md:text-xl">Sign In</CardTitle>
        <CardDescription className="text-xs md:text-sm">
          Enter your email below to login to your account
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-6">
          <FieldGroup className="gap-6">
            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                required
                onChange={(e) => {
                  setEmail(e.target.value);
                }}
                value={email}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Input
                id="password"
                type="password"
                placeholder="password"
                autoComplete="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <FieldDescription>
                <span className="inline-block text-sm underline cursor-not-allowed opacity-50">
                  Forgot your password?
                </span>
              </FieldDescription>
            </Field>

            <Field>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="remember"
                  checked={rememberMe}
                  onCheckedChange={(val) => setRememberMe(Boolean(val))}
                />
                <label htmlFor="remember" className="translate-y-[1.5px]">Remember me</label>
              </div>
            </Field>

            <Field>
              <Button
                type="submit"
                className="w-full"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  try {
                    await signIn.email({
                      email,
                      password,
                      rememberMe,
                      callbackURL: "/dashboard/overview",
                      fetchOptions: {
                        onRequest: () => setLoading(true),
                        onResponse: () => setLoading(false),
                      },
                    });
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <p> Login </p>
                )}
              </Button>
            </Field>

            <Field>
              <Button
                variant="secondary"
                disabled={true} /* loading */
                className="gap-2 w-full"
                onClick={async () => {
                  setLoading(true);
                  try {
                    await signIn.passkey();
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                <Key className="w-4 h-4" />
                Sign-in with Passkey
              </Button>
            </Field>

            <FieldSeparator>Or continue with</FieldSeparator>
            <Field>
              {/*  className={cn("grid w-full gap-2 grid-cols-2 sm:grid-cols-3")} */}
              <Button
                variant="outline"
                className="w-full gap-2"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  try {
                      await signIn.social({
                        provider: "github",
                        callbackURL: "/dashboard/overview"
                      });
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                <GithubIcon className="w-4 h-4" />
                <span className="translate-y-px">Sign in with GitHub</span>
              </Button>

              {/* <Button
                  variant="outline"
                  className="w-full gap-2"
                  disabled={loading}
                  onClick={async () => {
                    setLoading(true);
                    try {
                      await signIn.social({
                        provider: "google",
                        callbackURL: "/dashboard/overview"
                      });
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  <GoogleIcon className="w-4 h-4" />
                  Google
                </Button>

                <Button
                  variant="outline"
                  className="w-full gap-2"
                  disabled={loading}
                  onClick={async () => {
                    setLoading(true);
                    try {
                      await signIn.social({
                        provider: "twitter",
                        callbackURL: "/dashboard/overview"
                      });
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  <TwitterIcon className="w-4 h-4" />
                  Twitter
                </Button>

                <Button
                  variant="outline"
                  className="w-full gap-2"
                  disabled={loading}
                  onClick={async () => {
                    setLoading(true);
                    try {
                      await signIn.social({
                        provider: "linkedin",
                        callbackURL: "/dashboard/overview"
                      });
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  <LinkedinIcon className="w-4 h-4" />
                  LinkedIn
                </Button>

                <Button
                  variant="outline"
                  className="w-full gap-2"
                  disabled={loading}
                  onClick={async () => {
                    setLoading(true);
                    try {
                      await signIn.social({
                        provider: "gitlab",
                        callbackURL: "/dashboard/overview"
                      });
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  <GitlabIcon className="w-4 h-4" />
                  GitLab
                </Button>

                <Button
                  variant="outline"
                  className="w-full gap-2"
                  disabled={loading}
                  onClick={async () => {
                    setLoading(true);
                    try {
                      await signIn.social({
                        provider: "apple",
                        callbackURL: "/dashboard/overview"
                      });
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  <AppleIcon className="w-4 h-4" />
                  Apple
                </Button>

                <Button
                  variant="outline"
                  className="w-full gap-2"
                  disabled={loading}
                  onClick={async () => {
                    setLoading(true);
                    try {
                      await signIn.social({
                        provider: "microsoft",
                        callbackURL: "/dashboard/overview"
                      });
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  <MicrosoftIcon className="w-4 h-4" />
                  Microsoft
                </Button>

                <Button
                  variant="outline"
                  className="w-full gap-2"
                  disabled={loading}
                  onClick={async () => {
                    setLoading(true);
                    try {
                      await signIn.social({
                        provider: "discord",
                        callbackURL: "/dashboard/overview"
                      });
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  <DiscordIcon className="w-4 h-4" />
                  Discord
                </Button>

                <Button
                  variant="outline"
                  className="w-full gap-2"
                  disabled={loading}
                  onClick={async () => {
                    setLoading(true);
                    try {
                      await signIn.social({
                        provider: "facebook",
                        callbackURL: "/dashboard/overview"
                      });
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  <FacebookIcon className="w-4 h-4" />
                  Facebook
                </Button> */}

              <FieldDescription className="px-6 text-center">
                No account yet? <Link to="/sign-up">Sign up</Link>
              </FieldDescription>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
