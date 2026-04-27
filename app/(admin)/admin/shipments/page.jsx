'use client'
export const dynamic = 'force-dynamic'
import { useState, useEffect } from 'react'
import {
  Package, Search, Filter, Plus,
  MoreHorizontal, Download, Edit2, Trash2
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import StatusBadge from '@/components/shipments/StatusBadge'
import styles from './admin-shipments.module.css'

export default function AdminShipmentsPage() {
  const supabase = createClient()
  const [shipments, setShipments] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    fetchShipments()
    const ch = supabase
      .channel('admin-shipments-list')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shipments' }, fetchShipments)
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [])

  async function fetchShipments() {
    const { data } = await supabase
      .from('shipments')
      .select('*, clients(name)')
      .order('created_at', { ascending: false })

    if (data) setShipments(data)
    setLoading(false)
  }

  const filtered = shipments.filter(s => {
    const matchesSearch = s.tracking_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (s.clients?.name || '').toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || s.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const exportData = () => {
    const csvContent = "data:text/csv;charset=utf-8,"
      + "Tracking ID,Client,Origin,Destination,Status,Value\n"
      + filtered.map(s => `${s.tracking_id},${s.clients?.name},${s.origin_city},${s.destination_city},${s.status},${s.value_usd}`).join("\n")
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", "banguissa_shipments.csv")
    document.body.appendChild(link)
    link.click()
  }

  return (
    <div className={styles.page}>
      <div className="page-header">
        <div className="page-header-top">
          <div>
            <h1 className="page-title">Manage Shipments</h1>
            <p className="page-subtitle">Full operational control over global cargo movements.</p>
          </div>
          <div className="page-actions">
            <button className="btn btn-outline btn-sm" onClick={exportData}>
              <Download size={14} /> Export CSV
            </button>
            <button className="btn btn-primary btn-sm">
              <Plus size={14} /> Create Shipment
            </button>
          </div>
        </div>
      </div>

      <div className={`card ${styles.filterBar}`}>
        <div className={styles.searchWrap}>
          <Search size={16} color="var(--color-text-muted)" />
          <input
            type="text"
            placeholder="Search by ID or Client..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className={styles.filters}>
          <select
            className={styles.select}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="ordered">Ordered</option>
            <option value="in_transit">In Transit</option>
            <option value="customs">Customs</option>
            <option value="delivered">Delivered</option>
            <option value="delayed">Delayed</option>
          </select>
          <button className="btn btn-ghost btn-sm">
            <Filter size={14} /> Advanced
          </button>
        </div>
      </div>

      <div className="card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Shipment ID</th>
              <th>Client</th>
              <th>Origin → Destination</th>
              <th>Transport</th>
              <th>Status</th>
              <th>Value</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i}>
                  {[...Array(7)].map((_, j) => (
                    <td key={j}><div className="skeleton" style={{ height: 16, borderRadius: 4 }} /></td>
                  ))}
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan="7">
                  <div className="empty-state">
                    <Package size={40} strokeWidth={1} />
                    <p>No shipments found matching your criteria.</p>
                  </div>
                </td>
              </tr>
            ) : filtered.map(s => (
              <tr key={s.id}>
                <td className="table-id">#{s.tracking_id}</td>
                <td className="text-sm font-medium">{s.clients?.name || '—'}</td>
                <td>
                  <div className="route-display">
                    <span>{s.origin_city}</span>
                    <span className="route-arrow">→</span>
                    <span>{s.destination_city}</span>
                  </div>
                </td>
                <td className="text-sm text-secondary text-upper">{s.transport_mode.replace('_', ' ')}</td>
                <td><StatusBadge status={s.status} /></td>
                <td className="font-semibold">${Number(s.value_usd || 0).toLocaleString()}</td>
                <td>
                  <div className={styles.actions}>
                    <button className={styles.actionBtn} title="Edit"><Edit2 size={14} /></button>
                    <button className={styles.actionBtn} title="Delete"><Trash2 size={14} /></button>
                    <button className={styles.actionBtn}><MoreHorizontal size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
