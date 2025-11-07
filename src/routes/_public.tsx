import { Outlet, createFileRoute } from '@tanstack/react-router'
import Navigation from '~/components/navbar'
import Footer from '~/components/footer'
import Main from '~/components/main'
import { SidebarInset } from '~/components/ui/sidebar'

export const Route = createFileRoute('/_public')({
  component: PublicLayout,
})

function PublicLayout() {
  return (
    <SidebarInset>
      <Navigation />
      <Main>
        <Outlet />
      </Main>
      <Footer />
    </SidebarInset>
  )
}
