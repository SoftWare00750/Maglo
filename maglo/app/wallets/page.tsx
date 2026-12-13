"use client"

import type React from "react"
import { useState } from "react"
import { Plus, Pencil, Trash2, Landmark, Banknote, CreditCard, Smartphone, PiggyBank, type LucideIcon } from "lucide-react"
import AppShell from "@/components/layout/app-shell"
import Modal from "@/components/ui/modal"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ToastContainer } from "@/components/toasts/toast-container"
import { useMaglo } from "@/lib/context"
import { useToast } from "@/lib/toast"
import { getAppwriteErrorMessage, ID } from "@/lib/appwrite"
import { savePrefs, type Wallet } from "@/lib/prefs"
import { formatCurrency } from "@/lib/format"

const TYPES: Wallet["type"][] = ["Bank", "Cash", "Card", "Mobile Money", "Savings"]

const TYPE_STYLE: Record<Wallet["type"], { icon: LucideIcon; bg: string }> = {
  Bank: { icon: Landmark, bg: "bg-blue-100 text-blue-700" },
  Cash: { icon: Banknote, bg: "bg-green-100 text-green-700" },
  Card: { icon: CreditCard, bg: "bg-purple-100 text-purple-700" },
  "Mobile Money": { icon: Smartphone, bg: "bg-orange-100 text-orange-700" },
  Savings: { icon: PiggyBank, bg: "bg-pink-100 text-pink-700" },
}

interface FormState {
  name: string
  type: Wallet["type"]
  balance: string
  note: string
}
const EMPTY: FormState = { name: "", type: "Bank", balance: "0", note: "" }

function WalletsContent() {
  const { user, checkAuth, getTotalPaid, getPendingPayments } = useMaglo()
  const { toasts, addToast, removeToast } = useToast()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY)
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  const wallets: Wallet[] = user?.prefs.wallets ?? []
  const totalBalance = wallets.reduce((s, w) => s + w.balance, 0)

  const persist = async (next: Wallet[], okMessage: string) => {
    setSaving(true)
    try {
      await savePrefs({ wallets: next })
      await checkAuth()
      addToast(okMessage, "success")
      return true
    } catch (e: any) {
      console.error("Save wallets error:", e)
      addToast(getAppwriteErrorMessage(e, "Could not save wallet. Please try again."), "error")
      return false
    } finally {
      setSaving(false)
    }
  }

  const openAdd = () => {
    setEditingId(null)
    setForm(EMPTY)
    setError("")
    setModalOpen(true)
  }

  const openEdit = (w: Wallet) => {
    setEditingId(w.id)
    setForm({ name: w.name, type: w.type, balance: String(w.balance), note: w.note ?? "" })
    setError("")
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const balance = Number.parseFloat(form.balance)
    if (!form.name.trim()) return setError("Wallet name is required")
    if (!Number.isFinite(balance)) return setError("Enter a valid balance")
    if (!editingId && wallets.length >= 20) return setError("You can have at most 20 wallets")

    const wallet: Wallet = {
      id: editingId ?? ID.unique(),
      name: form.name.trim(),
      type: form.type,
      balance,
      note: form.note.trim() || undefined,
    }
    const next = editingId ? wallets.map((w) => (w.id === editingId ? wallet : w)) : [...wallets, wallet]
    if (await persist(next, editingId ? "Wallet updated" : "Wallet added")) setModalOpen(false)
  }

  const handleDelete = async (w: Wallet) => {
    if (confirm(`Delete wallet "${w.name}"? This cannot be undone.`)) {
      await persist(
        wallets.filter((x) => x.id !== w.id),
        "Wallet deleted"
      )
    }
  }

  const summary = [
    { label: "Total balance", value: totalBalance },
    { label: "Received from paid invoices", value: getTotalPaid() },
    { label: "Awaiting payment", value: getPendingPayments() },
  ]

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6">
        {summary.map((s, i) => (
          <Card key={s.label} className={`p-5 ${i === 0 ? "bg-primary text-primary-foreground" : "bg-white"}`}>
            <p className={`text-sm ${i === 0 ? "opacity-80" : "text-muted-foreground"}`}>{s.label}</p>
            <p className="text-2xl font-bold mt-1 break-words">{formatCurrency(s.value)}</p>
          </Card>
        ))}
      </div>

      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-foreground">Your wallets</h2>
        <Button onClick={openAdd} className="gap-2">
          <Plus size={16} /> Add wallet
        </Button>
      </div>

      {wallets.length === 0 ? (
        <Card className="bg-white p-10 text-center">
          <p className="font-medium text-foreground">No wallets yet</p>
          <p className="text-sm text-muted-foreground mt-1">Add your bank accounts, cash and mobile money to see your total balance in one place.</p>
          <Button onClick={openAdd} className="mt-4 gap-2">
            <Plus size={16} /> Add your first wallet
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {wallets.map((w) => {
            const { icon: Icon, bg } = TYPE_STYLE[w.type] ?? TYPE_STYLE.Bank
            return (
              <Card key={w.id} className="bg-white p-5">
                <div className="flex items-start justify-between">
                  <div className={`p-2.5 rounded-lg ${bg}`}>
                    <Icon size={20} />
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(w)} className="p-2 hover:bg-secondary rounded-lg" aria-label={`Edit ${w.name}`}>
                      <Pencil size={16} className="text-muted-foreground" />
                    </button>
                    <button onClick={() => handleDelete(w)} className="p-2 hover:bg-red-50 rounded-lg" aria-label={`Delete ${w.name}`}>
                      <Trash2 size={16} className="text-red-500" />
                    </button>
                  </div>
                </div>
                <p className="mt-4 font-semibold text-foreground truncate">{w.name}</p>
                <p className="text-xs text-muted-foreground">{w.type}</p>
                <p className="mt-3 text-2xl font-bold text-foreground break-words">{formatCurrency(w.balance)}</p>
                {w.note && <p className="mt-2 text-xs text-muted-foreground truncate">{w.note}</p>}
              </Card>
            )
          })}
        </div>
      )}

      <Modal open={modalOpen} title={editingId ? "Edit wallet" : "Add wallet"} onClose={() => !saving && setModalOpen(false)}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Name</label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. GTBank Current" maxLength={40} disabled={saving} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Type</label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as Wallet["type"] })}
              disabled={saving}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Balance (₦)</label>
            <Input type="number" step="0.01" value={form.balance} onChange={(e) => setForm({ ...form, balance: e.target.value })} disabled={saving} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Note (optional)</label>
            <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="e.g. Ends in 4821" maxLength={60} disabled={saving} />
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editingId ? "Save changes" : "Add wallet"}
            </Button>
          </div>
        </form>
      </Modal>

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </>
  )
}

export default function WalletsPage() {
  return (
    <AppShell title="My Wallets">
      <WalletsContent />
    </AppShell>
  )
}
