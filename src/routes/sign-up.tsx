import { createFileRoute } from '@tanstack/react-router'
import SignUp from '~/components/better-auth/sign-up'

export const Route = createFileRoute('/sign-up')({
  component: SignUpPage,
})

function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <SignUp />
    </div>
  )
}
