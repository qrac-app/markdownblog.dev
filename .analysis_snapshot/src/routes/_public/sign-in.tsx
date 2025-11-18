import { createFileRoute } from '@tanstack/react-router'
import SignIn from '~/components/better-auth/sign-in'

export const Route = createFileRoute('/_public/sign-in')({
  component: SignInPage,
})

function SignInPage() {
  return (
    <div className="min-h-dvh relative">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full p-4">
        <SignIn />
      </div>
    </div>
  )
}
