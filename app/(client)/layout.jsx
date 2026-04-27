import { AuthProvider } from '@/context/AuthContext'
import Sidebar from '@/components/layout/Sidebar'
import Topbar from '@/components/layout/Topbar'

export const metadata = { title: 'My Shipments' }

export default function ClientLayout({ children }) {
  return (
    <AuthProvider>
      <div className="app-shell">
        <Sidebar variant="client" />
        <div className="app-content">
          <Topbar />
          <main className="page-body">{children}</main>
        </div>
      </div>
    </AuthProvider>
  )
}
