import { createFileRoute } from '@tanstack/react-router'
import SignUp from '~/components/better-auth/sign-up'

export const Route = createFileRoute('/_public/sign-up')({
  component: SignUpPage,
})

function SignUpPage() {
  return (
    <div className="min-h-dvh relative">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full p-4">
        <SignUp />
      </div>
    </div>
  )
}
