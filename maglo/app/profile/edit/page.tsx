"use client"

import type React from "react"
import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import AppShell from "@/components/layout/app-shell"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { ToastContainer } from "@/components/toasts/toast-container"
import { useMaglo } from "@/lib/context"
import { useToast } from "@/lib/toast"
import { account, getAppwriteErrorMessage } from "@/lib/appwrite"
import { savePrefs } from "@/lib/prefs"

function EditProfileForm() {
  const { user, checkAuth } = useMaglo()
  const router = useRouter()
  const { toasts, addToast, removeToast } = useToast()

  const [name, setName] = useState(user?.name ?? "")
  const [email, setEmail] = useState(user?.email ?? "")
  const [phone, setPhone] = useState(user?.prefs.phone ?? "")
  const [company, setCompany] = useState(user?.prefs.company ?? "")
  const [bio, setBio] = useState(user?.prefs.bio ?? "")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  if (!user) return null

  const emailChanged = email.trim().toLowerCase() !== user.email.toLowerCase()

  const validate = () => {
    const e: Record<string, string> = {}
    if (name.trim().length < 2) e.name = "Name must be at least 2 characters"
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Please enter a valid email"
    if (emailChanged && !password) e.password = "Enter your current password to change your email"
    if (phone && !/^[+\d][\d\s()-]{6,19}$/.test(phone)) e.phone = "Please enter a valid phone number"
    if (bio.length > 300) e.bio = "Bio must be 300 characters or fewer"
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    if (!validate()) {
      addToast("Please fix the errors below", "error")
      return
    }

    setSaving(true)
    try {
      // Email first: it is the step most likely to fail (wrong password / email taken)
      if (emailChanged) await account.updateEmail(email.trim(), password)
      if (name.trim() !== user.name) await account.updateName(name.trim())
      await savePrefs({ phone: phone.trim(), company: company.trim(), bio: bio.trim() })
      await checkAuth()

      addToast("Profile updated", "success")
      setTimeout(() => router.push("/profile"), 800)
    } catch (error: any) {
      console.error("Update profile error:", error)
      addToast(getAppwriteErrorMessage(error, "Could not update profile. Please try again."), "error")
    } finally {
      setSaving(false)
    }
  }

  const label = "text-sm font-medium text-foreground"
  const err = "text-xs text-red-500 mt-1"

  return (
    <>
      <form onSubmit={handleSubmit} className="max-w-3xl">
        <Card className="bg-white p-5 sm:p-8 space-y-6">
          <div className="flex items-center gap-4">
            <Avatar className="w-16 h-16 bg-primary text-primary-foreground">
              <AvatarFallback>
                <span className="text-xl font-bold">{name.trim().substring(0, 2).toUpperCase() || "?"}</span>
              </AvatarFallback>
            </Avatar>
            <p className="text-sm text-muted-foreground">Your avatar is generated from your initials.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className={label}>Full name</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} disabled={saving} className={errors.name ? "border-red-500" : ""} />
              {errors.name && <p className={err}>{errors.name}</p>}
            </div>

            <div className="space-y-2">
              <label className={label}>Email</label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={saving} className={errors.email ? "border-red-500" : ""} />
              {errors.email && <p className={err}>{errors.email}</p>}
            </div>

            <div className="space-y-2">
              <label className={label}>Phone</label>
              <Input type="tel" placeholder="+234 800 000 0000" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={saving} className={errors.phone ? "border-red-500" : ""} />
              {errors.phone && <p className={err}>{errors.phone}</p>}
            </div>

            <div className="space-y-2">
              <label className={label}>Company</label>
              <Input placeholder="Your business name" value={company} onChange={(e) => setCompany(e.target.value)} disabled={saving} />
            </div>
          </div>

          <div className="space-y-2">
            <label className={label}>Bio</label>
            <textarea
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              disabled={saving}
              placeholder="A short description about you or your business"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            />
            <div className="flex justify-between">
              {errors.bio ? <p className={err}>{errors.bio}</p> : <span />}
              <p className="text-xs text-muted-foreground">{bio.length}/300</p>
            </div>
          </div>

          {emailChanged && (
            <div className="space-y-2 rounded-lg bg-orange-50 border border-orange-200 p-4">
              <label className={label}>Current password</label>
              <p className="text-xs text-muted-foreground">Required to change your email address.</p>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={saving} className={errors.password ? "border-red-500" : ""} />
              {errors.password && <p className={err}>{errors.password}</p>}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
            <Link href="/profile">
              <Button type="button" variant="outline" className="w-full sm:w-auto" disabled={saving}>
                Cancel
              </Button>
            </Link>
            <Button type="submit" className="w-full sm:w-auto" disabled={saving}>
              {saving ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </Card>
      </form>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </>
  )
}

export default function EditProfilePage() {
  return (
    <AppShell title="Edit Profile">
      <EditProfileForm />
    </AppShell>
  )
}
