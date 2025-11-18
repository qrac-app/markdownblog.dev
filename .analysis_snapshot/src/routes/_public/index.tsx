import { createFileRoute, Link } from '@tanstack/react-router'
import { Button } from '~/components/ui/button'

export const Route = createFileRoute('/_public/')({
  component: Landing,
})

function Landing() {
  return (
    <section className="mx-auto max-w-3xl py-24 px-4 text-center space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Markdown Blog</h1>
      <p className="text-muted-foreground">
        Generate and manage SEO-ready blog content for your projects.
      </p>
      <div className="flex flex-wrap gap-3 justify-center">
        <Button asChild>
          <Link to="/sign-in">Sign in</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link to="/sign-up">Create account</Link>
        </Button>
        <Button variant="ghost" asChild>
          <Link to="/pricing">Pricing</Link>
        </Button>
        <Button variant="secondary" asChild>
          <Link
            to="/dashboard/overview"
            search={{ projectId: undefined, companyId: undefined, blogId: undefined, postId: undefined }}
          >
            Go to dashboard
          </Link>
        </Button>
      </div>
    </section>
  )
}
