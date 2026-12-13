"use client"

import { useState } from "react"
import Link from "next/link"
import { Search, FilePlus, Wallet, Settings, UserCog, ChevronDown, Mail, type LucideIcon } from "lucide-react"
import AppShell from "@/components/layout/app-shell"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ToastContainer } from "@/components/toasts/toast-container"
import { useMaglo } from "@/lib/context"
import { useToast } from "@/lib/toast"

const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || ""

const GUIDES: { icon: LucideIcon; title: string; text: string; href: string }[] = [
  { icon: FilePlus, title: "Create an invoice", text: "Add a client, line items and VAT, then send it.", href: "/invoices/create" },
  { icon: Wallet, title: "Set up wallets", text: "Track balances across bank, cash and mobile money.", href: "/wallets" },
  { icon: Settings, title: "Tune your settings", text: "Default VAT, notifications and password.", href: "/settings" },
  { icon: UserCog, title: "Update your profile", text: "Change your name, email, phone and company.", href: "/profile/edit" },
]

const FAQS: { q: string; a: string }[] = [
  {
    q: "How do I create an invoice?",
    a: "Go to Invoices and click Create Invoice. Enter the client's details, add your line items, set the due date and VAT rate, and save. The subtotal, VAT and total are calculated for you.",
  },
  {
    q: "How do I mark an invoice as paid?",
    a: "Open the Invoices page, click the three-dot menu on the invoice row and choose Mark as Paid. You can also switch it back to Pending or Unpaid there.",
  },
  {
    q: "How is VAT calculated?",
    a: "VAT is the VAT rate multiplied by the invoice subtotal. The default rate is 5%, and you can change that default under Settings. You can still adjust the rate on each invoice. The dashboard counts VAT only from paid invoices.",
  },
  {
    q: "What do the transaction statuses mean?",
    a: "Each invoice appears on the Transactions page. Completed means the invoice is paid, Pending means it is awaiting payment, and Overdue means it is unpaid and past its due date.",
  },
  {
    q: "Do wallets move real money?",
    a: "No. Wallets are a record-keeping tool. They show the balances you enter yourself, so you can see your total in one place. Update a balance by editing the wallet.",
  },
  {
    q: "How do I change my name or email?",
    a: "Click your name at the top right and choose Edit profile. Changing your email requires your current password.",
  },
  {
    q: "How do I change my password?",
    a: "Go to Settings, scroll to Change password, enter your current password and the new one (at least 8 characters).",
  },
  {
    q: "Can I export my transactions?",
    a: "Yes. On the Transactions page, click Export CSV. It exports the transactions that match your current search and filters.",
  },
]

function HelpContent() {
  const { user } = useMaglo()
  const { toasts, addToast, removeToast } = useToast()
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState<number | null>(0)
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")

  const q = query.trim().toLowerCase()
  const faqs = FAQS.filter((f) => !q || f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q))

  const contact = (e: React.FormEvent) => {
    e.preventDefault()
    if (!subject.trim() || !message.trim()) {
      addToast("Please add a subject and a message", "error")
      return
    }
    if (!SUPPORT_EMAIL) {
      addToast("Support email is not configured yet.", "warning")
      return
    }
    const body = `${message}\n\n— ${user?.name} (${user?.email})`
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  return (
    <>
      <div className="max-w-4xl space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {GUIDES.map(({ icon: Icon, title, text, href }) => (
            <Link key={title} href={href}>
              <Card className="bg-white p-5 h-full hover:shadow-md transition-shadow flex gap-4">
                <div className="p-2.5 bg-primary/20 rounded-lg h-fit">
                  <Icon size={20} />
                </div>
                <div>
                  <p className="font-semibold text-foreground">{title}</p>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </div>
              </Card>
            </Link>
          ))}
        </div>

        <section>
          <h2 className="text-lg font-semibold text-foreground mb-3">Frequently asked questions</h2>
          <div className="relative mb-4">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search help articles"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {faqs.length === 0 ? (
            <Card className="bg-white p-8 text-center text-sm text-muted-foreground">No articles match “{query}”. Try different words or contact support below.</Card>
          ) : (
            <Card className="bg-white divide-y divide-border">
              {faqs.map((f, i) => {
                const isOpen = open === i || !!q
                return (
                  <div key={f.q}>
                    <button
                      type="button"
                      onClick={() => setOpen(open === i ? null : i)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 text-left px-5 py-4 hover:bg-secondary/40 transition-colors"
                    >
                      <span className="font-medium text-foreground text-sm sm:text-base">{f.q}</span>
                      <ChevronDown size={18} className={`flex-shrink-0 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    </button>
                    {isOpen && <p className="px-5 pb-4 text-sm text-muted-foreground">{f.a}</p>}
                  </div>
                )
              })}
            </Card>
          )}
        </section>

        <section>
          <form onSubmit={contact}>
            <Card className="bg-white p-5 sm:p-8 space-y-4">
              <div className="flex items-center gap-3">
                <Mail size={20} className="text-muted-foreground" />
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Still need help?</h2>
                  <p className="text-sm text-muted-foreground">Send us a message and we will get back to you by email.</p>
                </div>
              </div>
              <Input placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
              <textarea
                rows={5}
                placeholder="Describe your issue"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <div className="flex justify-end">
                <Button type="submit">Send message</Button>
              </div>
            </Card>
          </form>
        </section>
      </div>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </>
  )
}

export default function HelpPage() {
  return (
    <AppShell title="Help & Support">
      <HelpContent />
    </AppShell>
  )
}
