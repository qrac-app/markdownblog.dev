import { createFileRoute } from '@tanstack/react-router'
import { OTPForm } from '~/components/otp-form'

export const Route = createFileRoute('/_public/verify')({
  component: VerifyPage,
})

function VerifyPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <OTPForm className="max-w-md" />
    </div>
  )
}
