'use client'
import { Search, Bell, HelpCircle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

export default function Topbar({ searchPlaceholder = 'Search by ID, route, or container...' }) {
  const { user, profile, signOut } = useAuth()

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : (user?.email?.[0] || 'U').toUpperCase()

  return (
    <header className="topbar">
      {/* Search */}
      <div className="topbar-search">
        <div className="topbar-search-inner">
          <Search size={15} color="var(--color-text-muted)" />
          <input type="text" placeholder={searchPlaceholder} />
        </div>
      </div>

      <div className="topbar-spacer" />

      {/* Icons */}
      <div className="topbar-actions">
        <button className="topbar-icon-btn" title="Notifications" aria-label="Notifications">
          <Bell size={18} />
          <span className="topbar-notif-dot" />
        </button>
        <button className="topbar-icon-btn" title="Help" aria-label="Help">
          <HelpCircle size={18} />
        </button>

        {/* User */}
        <div className="topbar-user">
          <div className="topbar-user-info">
            <div className="topbar-user-name">{profile?.full_name || user?.email}</div>
            <div className="topbar-user-role">
              {profile?.role === 'superadmin' ? 'SUPERUSER ACCESS'
                : profile?.role === 'admin' ? 'Admin Portal'
                : profile?.company || 'Logistics Manager'}
            </div>
          </div>
          <div className="topbar-avatar">
            {profile?.avatar_url
              ? <img src={profile.avatar_url} alt={profile.full_name} />
              : initials}
          </div>
        </div>
      </div>
    </header>
  )
}
