import { Link, createFileRoute } from '@tanstack/react-router'
import { useAction } from 'convex/react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { convexQuery } from '@convex-dev/react-query'
import { api } from '../../convex/_generated/api'
import { Button } from '~/components/ui/button'

export const Route = createFileRoute('/anotherPage')({
  component: AnotherPage,
})

function AnotherPage() {
  const callMyAction = useAction(api.myFunctions.myAction)

  const { data } = useSuspenseQuery(
    convexQuery(api.myFunctions.listNumbers, { count: 10 }),
  )

  return (
    <main>
      <p>Numbers: {data.numbers.join(', ')}</p>
      <p>Click the button below to add a random number to the database.</p>
      <Button
        variant="secondary"
        onClick={() => {
          callMyAction({
            first: Math.round(Math.random() * 100),
          }).then(() => alert('Number added!'))
        }}
      >
        Call action to add a random number
      </Button>
      <Link to="/">
        Back
      </Link>
    </main>
  )
}
