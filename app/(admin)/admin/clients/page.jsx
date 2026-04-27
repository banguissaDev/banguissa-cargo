'use client'
export const dynamic = 'force-dynamic'
import { useState, useEffect } from 'react'
import {
  Users, Search, Plus, Mail,
  Globe, Building, Calendar, MoreVertical
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import styles from './admin-clients.module.css'

export default function AdminClientsPage() {
  const supabase = createClient()
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    fetchClients()
  }, [])

  async function fetchClients() {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'client')
      .order('created_at', { ascending: false })

    if (data) setClients(data)
    setLoading(false)
  }

  const filtered = clients.filter(c =>
    (c.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.company || '').toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className={styles.page}>
      <div className="page-header">
        <div className="page-header-top">
          <div>
            <h1 className="page-title">Client Accounts</h1>
            <p className="page-subtitle">Manage client access and company profiles.</p>
          </div>
          <div className="page-actions">
            <button className="btn btn-primary btn-sm">
              <Plus size={14} /> Add Client
            </button>
          </div>
        </div>
      </div>

      <div className={`card ${styles.filterBar}`}>
        <div className={styles.searchWrap}>
          <Search size={16} color="var(--color-text-muted)" />
          <input
            type="text"
            placeholder="Search by Name or Company..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className={styles.clientGrid}>
        {loading ? (
          [...Array(6)].map((_, i) => (
            <div key={i} className="card card-padded">
              <div className="skeleton" style={{ height: 48, width: 48, borderRadius: '50%', marginBottom: 16 }} />
              <div className="skeleton" style={{ height: 20, width: '70%', marginBottom: 8 }} />
              <div className="skeleton" style={{ height: 14, width: '40%' }} />
            </div>
          ))
        ) : filtered.length === 0 ? (
          <div className="card card-padded empty-state" style={{ gridColumn: '1 / -1' }}>
            <Users size={48} strokeWidth={1} />
            <p>No clients found.</p>
          </div>
        ) : filtered.map(c => (
          <div key={c.id} className={`card card-padded card-hover ${styles.clientCard}`}>
            <div className={styles.cardTop}>
              <div className="avatar" style={{ width: 48, height: 48, fontSize: 18 }}>
                {(c.full_name || 'U').slice(0, 2).toUpperCase()}
              </div>
              <button className="btn btn-ghost btn-sm" style={{ padding: 4 }}><MoreVertical size={16} /></button>
            </div>
            <h3 className={styles.clientName}>{c.full_name}</h3>
            <div className={styles.clientMeta}>
              <div className={styles.metaItem}>
                <Building size={14} />
                <span>{c.company || 'Private Client'}</span>
              </div>
              <div className={styles.metaItem}>
                <Calendar size={14} />
                <span>Joined {new Date(c.created_at).toLocaleDateString()}</span>
              </div>
            </div>
            <div className={styles.cardActions}>
              <button className="btn btn-outline btn-sm btn-full" onClick={() => window.location.href = `mailto:${c.email}`}>
                <Mail size={14} /> Email
              </button>
              <button className="btn btn-ghost btn-sm btn-full">
                View Profile
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
