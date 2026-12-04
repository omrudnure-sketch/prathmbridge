import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { PageTransition } from '../components/ui/PageTransition'
import { NotFoundView } from '../components/ui/NotFoundView'

export default function NotFound() {
  useDocumentMeta({
    title: 'Page Not Found',
    description: 'The requested page could not be found on PrathmBridge.',
    path: '/404',
    noindex: true,
    schemas: [],
  })

  return (
    <PageTransition>
      <NotFoundView />
    </PageTransition>
  )
}
