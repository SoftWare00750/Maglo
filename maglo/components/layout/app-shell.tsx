"use client"

import { useEffect, type ReactNode } from "react"
import { useAuthGuard } from "@/lib/auth-guard"
import Sidebar from "@/components/ui/sidebar"
import TopBar from "@/components/ui/top-bar"

interface AppShellProps {
  title: string
  children: ReactNode
}

/** Shared page frame: auth guard, loading state, sidebar and top bar. */
export default function AppShell({ title, children }: AppShellProps) {
  const { user, isLoading } = useAuthGuard()

  useEffect(() => {
    document.title = `${title} - Maglo`
  }, [title])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar />
      <div className="lg:ml-56">
        <TopBar title={title} />
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
