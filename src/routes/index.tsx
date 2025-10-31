import { Link, createFileRoute } from '@tanstack/react-router'
import { useMutation } from 'convex/react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { convexQuery } from '@convex-dev/react-query'
import { api } from '../../convex/_generated/api'
import { Button } from '~/components/ui/button'

export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  const {
    data: { viewer, numbers },
  } = useSuspenseQuery(convexQuery(api.myFunctions.listNumbers, { count: 10 }))

  const addNumber = useMutation(api.myFunctions.addNumber)

  return (
    <main>
      <p>Welcome {viewer ?? 'Anonymous'}!</p>
      <Button
        onClick={() => {
          void addNumber({ value: Math.floor(Math.random() * 10) })
        }}
      >
        Add a random number
      </Button>
      <p>
        Numbers:{' '}
        {numbers.length === 0 ? 'Click the button!' : numbers.join(', ')}
      </p>
      <p>
        Edit{' '}
        <code>
          convex/myFunctions.ts
        </code>{' '}
        to change your backend
      </p>
      <p>
        Edit{' '}
        <code>
          src/routes/index.tsx
        </code>{' '}
        to change your frontend
      </p>
      <p>
        Open{' '}
        <Link
          to="/anotherPage"
        >
          another page
        </Link>{' '}
        to send an action.
      </p>
    </main>
  )
}
