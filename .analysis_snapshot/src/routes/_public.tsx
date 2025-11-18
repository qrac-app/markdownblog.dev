import { Outlet, createFileRoute } from '@tanstack/react-router'
import Navigation from '~/components/navbar'
import Footer from '~/components/footer'
import Main from '~/components/main'

export const Route = createFileRoute('/_public')({
  component: PublicLayout,
})

function PublicLayout() {
  return (
    <>
      <Navigation />
      <Main>
        <Outlet />
      </Main>
      <Footer />
    </>
  )
}
