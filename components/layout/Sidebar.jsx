'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Package, MapPin, FileText,
  CreditCard, Settings, HelpCircle, Plus,
  Zap, Users
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

const clientNav = [
  { href: '/shipments',              label: 'Dashboard',         icon: LayoutDashboard },
  { href: '/shipments/active',       label: 'Active Shipments',  icon: Package },
  { href: '/tracking',               label: 'Live Tracking',     icon: MapPin },
  { href: '/documents',              label: 'Documentation',     icon: FileText },
  { href: '/billing',                label: 'Billing',           icon: CreditCard },
]

const adminNav = [
  { href: '/admin/dashboard',        label: 'Dashboard',         icon: LayoutDashboard },
  { href: '/admin/shipments',        label: 'Active Shipments',  icon: Package },
  { href: '/admin/clients',          label: 'Clients',           icon: Users },
  { href: '/admin/documents',        label: 'Documentation',     icon: FileText },
  { href: '/admin/billing',          label: 'Billing',           icon: CreditCard },
]

export default function Sidebar({ variant = 'client' }) {
  const pathname = usePathname()
  const navItems = variant === 'admin' ? adminNav : clientNav

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-inner">
          <div className="sidebar-logo-icon">
            <Zap size={18} strokeWidth={2.5} />
          </div>
          <div className="sidebar-logo-text">
            <div className="sidebar-logo-name">Banguissa</div>
            <div className="sidebar-logo-sub">Cargo Logistics</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={`sidebar-nav-item${isActive ? ' active' : ''}`}
            >
              <Icon size={17} strokeWidth={2} />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Bottom */}
      <div className="sidebar-bottom">
        <button className="sidebar-cta">
          <Plus size={16} strokeWidth={2.5} />
          Book Shipment
        </button>
        <Link href="/settings" className="sidebar-nav-item">
          <Settings size={16} strokeWidth={2} /> Settings
        </Link>
        <Link href="/support" className="sidebar-nav-item">
          <HelpCircle size={16} strokeWidth={2} /> Support
        </Link>
      </div>
    </aside>
  )
}
