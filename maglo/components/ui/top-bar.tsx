// components/ui/top-bar.tsx
"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMaglo } from "@/lib/context"
import { useMobileNav } from "@/lib/use-mobile-nav"
import { Search, Bell, ChevronDown, Menu, User as UserIcon, UserCog, Settings, LogOut } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

interface TopBarProps {
  title?: string
}

export default function TopBar({ title }: TopBarProps) {
  const { user, logout } = useMaglo()
  const { toggleMobileMenu } = useMobileNav()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Close the account menu on outside click or Escape
  useEffect(() => {
    if (!menuOpen) return
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false)
    document.addEventListener("mousedown", onClick)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onClick)
      document.removeEventListener("keydown", onKey)
    }
  }, [menuOpen])

  const handleLogout = async () => {
    setMenuOpen(false)
    try {
      await logout()
      router.push("/")
      router.refresh()
    } catch (error) {
      console.error("Logout failed:", error)
    }
  }

  const itemClass =
    "w-full flex items-center gap-3 px-3 py-2 text-sm text-left rounded-md text-gray-700 hover:bg-gray-100 transition-colors"

  return (
    <div className="border-b border-gray-200 bg-white sticky top-0 z-30">
      <div className="px-4 sm:px-6 lg:px-8 py-3 sm:py-4 flex items-center justify-between gap-3 sm:gap-6">
        {/* Mobile Menu Button */}
        <button
          onClick={toggleMobileMenu}
          className="lg:hidden p-2 hover:bg-gray-50 rounded-lg transition-colors"
        >
          <Menu size={24} className="text-gray-600" />
        </button>

        {/* Page Title */}
        {title && (
          <h1 className="text-lg sm:text-xl lg:text-2xl xl:text-3xl font-bold text-foreground truncate flex-1 lg:flex-initial">
            {title}
          </h1>
        )}

        {/* Spacer to push icons to the right - only on desktop */}
        <div className="hidden lg:block flex-1"></div>

        {/* Right Side Icons */}
        <div className="flex items-center gap-2 sm:gap-3 lg:gap-6">
          {/* Search Icon - Hidden on mobile */}
          <button className="hidden sm:block p-2 hover:bg-gray-50 rounded-lg transition-colors">
            <Search size={20} className="text-gray-600" strokeWidth={2} />
          </button>

          {/* Notification Bell */}
          <button className="p-2 hover:bg-gray-50 rounded-lg transition-colors relative">
            <Bell size={18} className="sm:hidden text-gray-600" strokeWidth={2} />
            <Bell size={22} className="hidden sm:block text-gray-600" strokeWidth={2} />
            <span className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
          </button>

          {/* User Profile menu */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="flex items-center gap-2 sm:gap-3 hover:bg-gray-50 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg transition-colors"
            >
              <Avatar className="w-8 h-8 sm:w-10 sm:h-10 bg-gray-200 text-gray-700 font-semibold">
                <AvatarFallback>{user?.avatar || "?"}</AvatarFallback>
              </Avatar>
              <span className="hidden sm:inline text-sm font-semibold text-gray-900 truncate max-w-[80px] md:max-w-[120px] lg:max-w-none">
                {user?.name || "Account"}
              </span>
              <ChevronDown
                size={16}
                className={`hidden sm:block text-gray-600 transition-transform ${menuOpen ? "rotate-180" : ""}`}
                strokeWidth={2}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-64 rounded-xl border border-gray-200 bg-white shadow-lg p-1.5 z-50"
              >
                <div className="px-3 py-2.5 border-b border-gray-100 mb-1">
                  <p className="text-sm font-semibold text-gray-900 truncate">{user?.name}</p>
                  <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                </div>
                <Link href="/profile" role="menuitem" onClick={() => setMenuOpen(false)} className={itemClass}>
                  <UserIcon size={16} /> View profile
                </Link>
                <Link href="/profile/edit" role="menuitem" onClick={() => setMenuOpen(false)} className={itemClass}>
                  <UserCog size={16} /> Edit profile
                </Link>
                <Link href="/settings" role="menuitem" onClick={() => setMenuOpen(false)} className={itemClass}>
                  <Settings size={16} /> Settings
                </Link>
                <div className="my-1 border-t border-gray-100" />
                <button role="menuitem" onClick={handleLogout} className={`${itemClass} text-red-600 hover:bg-red-50`}>
                  <LogOut size={16} /> Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
