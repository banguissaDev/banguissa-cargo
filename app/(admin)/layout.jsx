import { AuthProvider } from '@/context/AuthContext'
import Sidebar from '@/components/layout/Sidebar'
import Topbar from '@/components/layout/Topbar'

export const metadata = { title: 'Admin Portal' }

export default function AdminLayout({ children }) {
  return (
    <AuthProvider>
      <div className="app-shell">
        <Sidebar variant="admin" />
        <div className="app-content">
          <Topbar searchPlaceholder="Search shipments, containers, or clients..." />
          <main className="page-body">{children}</main>
        </div>
      </div>
    </AuthProvider>
  )
}
