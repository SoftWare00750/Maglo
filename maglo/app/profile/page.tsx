"use client"

import Link from "next/link"
import { Mail, Phone, Building2, CalendarDays, BadgeCheck, ShieldAlert, Pencil } from "lucide-react"
import AppShell from "@/components/layout/app-shell"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { useMaglo } from "@/lib/context"
import { formatCurrency } from "@/lib/format"

function ProfileContent() {
  const { user, invoices, getTotalInvoices } = useMaglo()
  if (!user) return null

  const joined = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
    : "—"

  const rows = [
    { icon: Mail, label: "Email", value: user.email },
    { icon: Phone, label: "Phone", value: user.prefs.phone },
    { icon: Building2, label: "Company", value: user.prefs.company },
    { icon: CalendarDays, label: "Member since", value: joined },
  ]

  return (
    <div className="max-w-3xl space-y-6">
      <Card className="bg-white p-5 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <Avatar className="w-20 h-20 sm:w-24 sm:h-24 bg-primary text-primary-foreground">
            <AvatarFallback>
              <span className="text-2xl sm:text-3xl font-bold">{user.avatar}</span>
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold text-foreground truncate">{user.name}</h2>
            <p className="text-muted-foreground truncate">{user.email}</p>
            <span
              className={`mt-2 inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${
                user.emailVerified ? "bg-green-100 text-green-700" : "bg-orange-100 text-orange-700"
              }`}
            >
              {user.emailVerified ? <BadgeCheck size={14} /> : <ShieldAlert size={14} />}
              {user.emailVerified ? "Email verified" : "Email not verified"}
            </span>
          </div>
          <Link href="/profile/edit">
            <Button className="w-full sm:w-auto gap-2">
              <Pencil size={16} /> Edit profile
            </Button>
          </Link>
        </div>

        {user.prefs.bio && (
          <div className="mt-6 pt-6 border-t border-border">
            <h3 className="text-sm font-semibold text-foreground mb-1">About</h3>
            <p className="text-sm text-muted-foreground whitespace-pre-line">{user.prefs.bio}</p>
          </div>
        )}
      </Card>

      <Card className="bg-white p-5 sm:p-8">
        <h3 className="text-lg font-semibold text-foreground mb-4">Details</h3>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {rows.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-start gap-3 min-w-0">
              <div className="p-2 bg-secondary rounded-lg">
                <Icon size={16} className="text-muted-foreground" />
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-sm font-medium text-foreground truncate">{value || "Not set"}</dd>
              </div>
            </div>
          ))}
        </dl>
      </Card>

      <div className="grid grid-cols-2 gap-4">
        <Card className="bg-white p-5">
          <p className="text-xs text-muted-foreground">Invoices created</p>
          <p className="text-2xl font-bold text-foreground mt-1">{invoices.length}</p>
        </Card>
        <Card className="bg-white p-5">
          <p className="text-xs text-muted-foreground">Total invoiced</p>
          <p className="text-2xl font-bold text-foreground mt-1">{formatCurrency(getTotalInvoices())}</p>
        </Card>
      </div>
    </div>
  )
}

export default function ProfilePage() {
  return (
    <AppShell title="My Profile">
      <ProfileContent />
    </AppShell>
  )
}
