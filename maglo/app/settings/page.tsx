"use client"

import type React from "react"
import { useState } from "react"
import Link from "next/link"
import { LogOut } from "lucide-react"
import AppShell from "@/components/layout/app-shell"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ToastContainer } from "@/components/toasts/toast-container"
import { useMaglo } from "@/lib/context"
import { useToast } from "@/lib/toast"
import { account, getAppwriteErrorMessage } from "@/lib/appwrite"
import { savePrefs, DEFAULT_NOTIFICATIONS, type NotificationPrefs } from "@/lib/prefs"

function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative flex-shrink-0 w-11 h-6 rounded-full transition-colors ${checked ? "bg-primary" : "bg-gray-300"}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${checked ? "translate-x-5" : ""}`} />
      </button>
    </div>
  )
}

function SettingsContent() {
  const { user, checkAuth } = useMaglo()
  const { toasts, addToast, removeToast } = useToast()

  // Preferences
  const [defaultVat, setDefaultVat] = useState(String(user?.prefs.defaultVat ?? 5))
  const [notifications, setNotifications] = useState<NotificationPrefs>({ ...DEFAULT_NOTIFICATIONS, ...user?.prefs.notifications })
  const [savingPrefs, setSavingPrefs] = useState(false)
  const [vatError, setVatError] = useState("")

  // Password
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({})
  const [savingPw, setSavingPw] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  if (!user) return null

  const savePreferences = async (e: React.FormEvent) => {
    e.preventDefault()
    const vat = Number.parseFloat(defaultVat)
    if (!Number.isFinite(vat) || vat < 0 || vat > 100) {
      setVatError("Enter a VAT rate between 0 and 100")
      return
    }
    setVatError("")
    setSavingPrefs(true)
    try {
      await savePrefs({ defaultVat: vat, notifications })
      await checkAuth()
      addToast("Preferences saved", "success")
    } catch (err: any) {
      addToast(getAppwriteErrorMessage(err, "Could not save preferences."), "error")
    } finally {
      setSavingPrefs(false)
    }
  }

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!currentPassword) errs.current = "Enter your current password"
    if (newPassword.length < 8) errs.next = "Password must be at least 8 characters"
    else if (newPassword === currentPassword) errs.next = "New password must be different"
    if (confirmPassword !== newPassword) errs.confirm = "Passwords do not match"
    setPwErrors(errs)
    if (Object.keys(errs).length) return

    setSavingPw(true)
    try {
      await account.updatePassword(newPassword, currentPassword)
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
      addToast("Password updated", "success")
    } catch (err: any) {
      addToast(getAppwriteErrorMessage(err, "Could not update password."), "error")
    } finally {
      setSavingPw(false)
    }
  }

  const signOutOtherDevices = async () => {
    setSigningOut(true)
    try {
      const { sessions } = await account.listSessions()
      const others = sessions.filter((s) => !s.current)
      await Promise.all(others.map((s) => account.deleteSession(s.$id)))
      addToast(others.length ? `Signed out of ${others.length} other device${others.length > 1 ? "s" : ""}` : "No other devices are signed in", "success")
    } catch (err: any) {
      addToast(getAppwriteErrorMessage(err, "Could not sign out other devices."), "error")
    } finally {
      setSigningOut(false)
    }
  }

  const err = "text-xs text-red-500"

  return (
    <>
      <div className="max-w-3xl space-y-6">
        {/* Account */}
        <Card className="bg-white p-5 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-foreground">Account</h2>
              <p className="text-sm text-muted-foreground truncate">
                {user.name} · {user.email}
              </p>
            </div>
            <Link href="/profile/edit">
              <Button variant="outline" className="w-full sm:w-auto">
                Edit profile
              </Button>
            </Link>
          </div>
        </Card>

        {/* Preferences */}
        <form onSubmit={savePreferences}>
          <Card className="bg-white p-5 sm:p-8">
            <h2 className="text-lg font-semibold text-foreground">Invoice preferences</h2>
            <div className="mt-4 max-w-xs space-y-2">
              <label className="text-sm font-medium text-foreground">Default VAT rate (%)</label>
              <Input type="number" min={0} max={100} step="0.1" value={defaultVat} onChange={(e) => setDefaultVat(e.target.value)} disabled={savingPrefs} className={vatError ? "border-red-500" : ""} />
              {vatError ? <p className={err}>{vatError}</p> : <p className="text-xs text-muted-foreground">Pre-filled when you create a new invoice.</p>}
            </div>

            <h2 className="text-lg font-semibold text-foreground mt-8">Notifications</h2>
            <div className="divide-y divide-border">
              <Toggle checked={notifications.invoicePaid} onChange={(v) => setNotifications({ ...notifications, invoicePaid: v })} label="Invoice paid" description="Tell me when an invoice is marked as paid." />
              <Toggle checked={notifications.dueReminders} onChange={(v) => setNotifications({ ...notifications, dueReminders: v })} label="Due date reminders" description="Remind me before invoices fall due." />
              <Toggle checked={notifications.weeklySummary} onChange={(v) => setNotifications({ ...notifications, weeklySummary: v })} label="Weekly summary" description="A weekly recap of income, pending payments and VAT." />
            </div>

            <div className="flex justify-end mt-6">
              <Button type="submit" disabled={savingPrefs}>
                {savingPrefs ? "Saving..." : "Save preferences"}
              </Button>
            </div>
          </Card>
        </form>

        {/* Security */}
        <form onSubmit={changePassword}>
          <Card className="bg-white p-5 sm:p-8">
            <h2 className="text-lg font-semibold text-foreground">Change password</h2>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2 sm:col-span-2">
                <label className="text-sm font-medium text-foreground">Current password</label>
                <Input type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} disabled={savingPw} className={pwErrors.current ? "border-red-500" : ""} />
                {pwErrors.current && <p className={err}>{pwErrors.current}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">New password</label>
                <Input type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} disabled={savingPw} className={pwErrors.next ? "border-red-500" : ""} />
                {pwErrors.next && <p className={err}>{pwErrors.next}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Confirm new password</label>
                <Input type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} disabled={savingPw} className={pwErrors.confirm ? "border-red-500" : ""} />
                {pwErrors.confirm && <p className={err}>{pwErrors.confirm}</p>}
              </div>
            </div>
            <div className="flex justify-end mt-6">
              <Button type="submit" disabled={savingPw}>
                {savingPw ? "Updating..." : "Update password"}
              </Button>
            </div>
          </Card>
        </form>

        <Card className="bg-white p-5 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Devices</h2>
              <p className="text-sm text-muted-foreground">Sign out everywhere except this browser, for example if you lost a device.</p>
            </div>
            <Button variant="outline" onClick={signOutOtherDevices} disabled={signingOut} className="gap-2 w-full sm:w-auto">
              <LogOut size={16} /> {signingOut ? "Signing out..." : "Sign out other devices"}
            </Button>
          </div>
        </Card>
      </div>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </>
  )
}

export default function SettingsPage() {
  return (
    <AppShell title="Settings">
      <SettingsContent />
    </AppShell>
  )
}
