"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Search, Download, ArrowDownLeft, ChevronLeft, ChevronRight } from "lucide-react"
import AppShell from "@/components/layout/app-shell"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { useMaglo, type Invoice } from "@/lib/context"
import { formatCurrency, formatDate, isOverdue, parseDate } from "@/lib/format"

type TxStatus = "Completed" | "Pending" | "Overdue"

interface Transaction {
  id: string
  invoiceId: string
  invoiceNumber: string
  client: string
  avatar: string
  date: string
  dueDate: string
  amount: number
  vat: number
  status: TxStatus
}

// Every invoice is an income transaction: paid = completed, otherwise pending (or overdue past its due date)
function toTransaction(inv: Invoice): Transaction {
  const status: TxStatus = inv.status === "Paid" ? "Completed" : isOverdue(inv.dueDate, inv.status) ? "Overdue" : "Pending"
  return {
    id: `tx-${inv.id}`,
    invoiceId: inv.id,
    invoiceNumber: inv.invoiceNumber,
    client: inv.clientName,
    avatar: inv.clientAvatar || inv.clientName.substring(0, 2).toUpperCase(),
    date: inv.issuedDate,
    dueDate: inv.dueDate,
    amount: inv.total,
    vat: inv.vatAmount,
    status,
  }
}

const STATUS_STYLE: Record<TxStatus, string> = {
  Completed: "bg-green-100 text-green-700",
  Pending: "bg-orange-100 text-orange-700",
  Overdue: "bg-red-100 text-red-700",
}

const PAGE_SIZE = 10

function TransactionsContent() {
  const { invoices } = useMaglo()
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<"All" | TxStatus>("All")
  const [sort, setSort] = useState<"newest" | "oldest" | "highest" | "lowest">("newest")
  const [page, setPage] = useState(1)

  const all = useMemo(() => invoices.map(toTransaction), [invoices])

  const totals = useMemo(() => {
    const sum = (s: TxStatus) => all.filter((t) => t.status === s).reduce((a, t) => a + t.amount, 0)
    return {
      received: sum("Completed"),
      pending: sum("Pending"),
      overdue: sum("Overdue"),
      vat: all.filter((t) => t.status === "Completed").reduce((a, t) => a + t.vat, 0),
    }
  }, [all])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = all.filter(
      (t) =>
        (status === "All" || t.status === status) &&
        (!q || t.client.toLowerCase().includes(q) || t.invoiceNumber.toLowerCase().includes(q))
    )
    const time = (t: Transaction) => parseDate(t.date)?.getTime() ?? 0
    return list.sort((a, b) =>
      sort === "newest" ? time(b) - time(a) : sort === "oldest" ? time(a) - time(b) : sort === "highest" ? b.amount - a.amount : a.amount - b.amount
    )
  }, [all, search, status, sort])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pageCount)
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  const exportCsv = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
    const header = ["Invoice", "Client", "Date", "Due date", "Amount", "VAT", "Status"]
    const lines = filtered.map((t) => [t.invoiceNumber, t.client, t.date, t.dueDate, t.amount.toFixed(2), t.vat.toFixed(2), t.status].map(esc).join(","))
    const blob = new Blob([[header.map(esc).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `maglo-transactions-${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const summary = [
    { label: "Received", value: totals.received, color: "text-green-600" },
    { label: "Pending", value: totals.pending, color: "text-orange-600" },
    { label: "Overdue", value: totals.overdue, color: "text-red-600" },
    { label: "VAT collected", value: totals.vat, color: "text-foreground" },
  ]

  const field =
    "bg-secondary border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        {summary.map((s) => (
          <Card key={s.label} className="bg-white p-4 sm:p-5">
            <p className="text-xs sm:text-sm text-muted-foreground">{s.label}</p>
            <p className={`text-lg sm:text-2xl font-bold mt-1 break-words ${s.color}`}>{formatCurrency(s.value)}</p>
          </Card>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by client or invoice number"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className={`${field} w-full pl-10 pr-4 py-2.5`}
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as typeof status)
            setPage(1)
          }}
          className={`${field} px-3 py-2.5`}
          aria-label="Filter by status"
        >
          <option value="All">All statuses</option>
          <option value="Completed">Completed</option>
          <option value="Pending">Pending</option>
          <option value="Overdue">Overdue</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className={`${field} px-3 py-2.5`} aria-label="Sort">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="highest">Highest amount</option>
          <option value="lowest">Lowest amount</option>
        </select>
        <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0} className="gap-2 h-auto py-2.5">
          <Download size={16} /> Export CSV
        </Button>
      </div>

      {filtered.length === 0 ? (
        <Card className="bg-white p-10 text-center">
          <p className="font-medium text-foreground">{all.length === 0 ? "No transactions yet" : "No transactions match your filters"}</p>
          <p className="text-sm text-muted-foreground mt-1">
            {all.length === 0 ? "Transactions appear here as you create invoices." : "Try a different search or status."}
          </p>
          {all.length === 0 && (
            <Link href="/invoices/create">
              <Button className="mt-4">Create invoice</Button>
            </Link>
          )}
        </Card>
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden md:block bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-secondary/50">
                  <tr>
                    {["TRANSACTION", "DATE", "DUE", "AMOUNT", "VAT", "STATUS"].map((h) => (
                      <th key={h} className="text-left py-4 px-4 lg:px-6 text-xs font-semibold text-muted-foreground">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((t) => (
                    <tr key={t.id} className="hover:bg-secondary/30 transition-colors">
                      <td className="py-4 px-4 lg:px-6">
                        <Link href={`/invoices/${t.invoiceId}`} className="flex items-center gap-3 hover:underline">
                          <Avatar className="w-9 h-9 bg-green-100 text-green-700">
                            <ArrowDownLeft size={16} />
                          </Avatar>
                          <div>
                            <p className="font-medium text-foreground text-sm">{t.client}</p>
                            <p className="text-xs text-muted-foreground">Inv. {t.invoiceNumber}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="py-4 px-4 lg:px-6 text-sm text-foreground">{formatDate(t.date)}</td>
                      <td className="py-4 px-4 lg:px-6 text-sm text-foreground">{formatDate(t.dueDate)}</td>
                      <td className="py-4 px-4 lg:px-6 text-sm font-semibold text-foreground">{formatCurrency(t.amount)}</td>
                      <td className="py-4 px-4 lg:px-6 text-sm text-muted-foreground">{formatCurrency(t.vat)}</td>
                      <td className="py-4 px-4 lg:px-6">
                        <Badge className={STATUS_STYLE[t.status]}>{t.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {rows.map((t) => (
              <Link key={t.id} href={`/invoices/${t.invoiceId}`} className="block">
                <Card className="bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar className="w-10 h-10 bg-green-100 text-green-700 flex-shrink-0">
                        <ArrowDownLeft size={16} />
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground truncate">{t.client}</p>
                        <p className="text-xs text-muted-foreground">Inv. {t.invoiceNumber} · {formatDate(t.date)}</p>
                      </div>
                    </div>
                    <p className="font-semibold text-foreground">{formatCurrency(t.amount)}</p>
                  </div>
                  <div className="flex items-center justify-between mt-3">
                    <Badge className={STATUS_STYLE[t.status]}>{t.status}</Badge>
                    <span className="text-xs text-muted-foreground">Due {formatDate(t.dueDate)}</span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>

          {pageCount > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                Page {current} of {pageCount} · {filtered.length} transactions
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Previous page">
                  <ChevronLeft size={16} />
                </Button>
                <Button variant="outline" size="sm" disabled={current === pageCount} onClick={() => setPage(current + 1)} aria-label="Next page">
                  <ChevronRight size={16} />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </>
  )
}

export default function TransactionsPage() {
  return (
    <AppShell title="Transactions">
      <TransactionsContent />
    </AppShell>
  )
}
