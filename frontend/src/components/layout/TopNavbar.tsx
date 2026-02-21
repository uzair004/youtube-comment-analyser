"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Menu,
  ChevronDown,
  Video,
  GitCompare,
  KeyRound,
  Compass,
  Trophy,
  BookOpen,
  User,
  LogOut,
  LogIn,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { useAuth, type User as AuthUser } from "@/hooks/useAuth"

function isRouteActive(pathname: string, url: string): boolean {
  if (url === "/") return pathname === "/"
  return pathname === url || pathname.startsWith(url + "/")
}

const creatorsItems = [
  { title: "Analyze Video", href: "/", icon: Video },
  { title: "Compare", href: "/compare", icon: GitCompare },
  { title: "API Access", href: "/api-keys", icon: KeyRound },
]

const exploreItems = [
  { title: "Browse Emotions", href: "/explore", icon: Compass },
  { title: "Leaderboards", href: "/explore/funny", icon: Trophy },
  { title: "Blog", href: "/blog", icon: BookOpen },
]

export function TopNavbar() {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, isAuthenticated, logout } = useAuth()

  if (pathname.startsWith('/auth')) return null

  const isCreatorsActive = creatorsItems.some((item) => isRouteActive(pathname, item.href))
  const isExploreActive = exploreItems.some((item) => isRouteActive(pathname, item.href))

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 items-center gap-4 px-4 md:px-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <span className="text-lg font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">
            CommentPulse
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1 ml-4">
          {/* Explore Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className={`gap-1 ${isExploreActive ? "text-foreground" : "text-muted-foreground"}`}
              >
                Explore
                <ChevronDown className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" sideOffset={8}>
              {exploreItems.map((item) => (
                <DropdownMenuItem key={item.href} asChild>
                  <Link
                    href={item.href}
                    className={`cursor-pointer ${
                      isRouteActive(pathname, item.href) ? "bg-accent" : ""
                    }`}
                  >
                    <item.icon className="mr-2 size-4" />
                    {item.title}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* For Creators Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className={`gap-1 ${isCreatorsActive ? "text-foreground" : "text-muted-foreground"}`}
              >
                For Creators
                <span className="size-1.5 rounded-full bg-gradient-to-r from-purple-400 to-pink-400" />
                <ChevronDown className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" sideOffset={8}>
              {creatorsItems.map((item) => (
                <DropdownMenuItem key={item.href} asChild>
                  <Link
                    href={item.href}
                    className={`cursor-pointer ${
                      isRouteActive(pathname, item.href) ? "bg-accent" : ""
                    }`}
                  >
                    <item.icon className="mr-2 size-4" />
                    {item.title}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Blog link */}
          <Link
            href="/blog"
            className={`inline-flex items-center justify-center rounded-md px-3 h-8 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground ${
              isRouteActive(pathname, "/blog") ? "text-foreground" : "text-muted-foreground"
            }`}
          >
            Blog
          </Link>
        </nav>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Desktop Avatar */}
        <div className="hidden md:flex items-center">
          <NavUserDesktop user={user} isAuthenticated={isAuthenticated} onLogout={logout} />
        </div>

        {/* Mobile Hamburger */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden touch-target">
              <Menu className="size-5" />
              <span className="sr-only">Open menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-80 p-0">
            <SheetHeader className="border-b border-border px-4 py-3">
              <SheetTitle className="text-left">
                <span className="text-lg font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">
                  CommentPulse
                </span>
              </SheetTitle>
            </SheetHeader>
            <div className="flex flex-col gap-6 overflow-y-auto p-4">
              {/* Explore */}
              <div>
                <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Explore
                </p>
                <div className="space-y-1">
                  {exploreItems.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                        isRouteActive(pathname, item.href)
                          ? "bg-accent text-accent-foreground font-medium"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                      }`}
                    >
                      <item.icon className="size-4" />
                      {item.title}
                    </Link>
                  ))}
                </div>
              </div>

              {/* For Creators */}
              <div>
                <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  For Creators
                </p>
                <div className="space-y-1">
                  {creatorsItems.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                        isRouteActive(pathname, item.href)
                          ? "bg-accent text-accent-foreground font-medium"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                      }`}
                    >
                      <item.icon className="size-4" />
                      {item.title}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Account */}
              <div>
                <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Account
                </p>
                <div className="space-y-1">
                  {isAuthenticated ? (
                    <>
                      <Link
                        href="/profile"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                      >
                        <User className="size-4" />
                        Profile
                      </Link>
                      <Link
                        href="/api-keys"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                      >
                        <KeyRound className="size-4" />
                        API Keys
                      </Link>
                      <button
                        onClick={() => {
                          setMobileOpen(false)
                          logout()
                        }}
                        className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                      >
                        <LogOut className="size-4" />
                        Sign Out
                      </button>
                    </>
                  ) : (
                    <Link
                      href="/auth"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                    >
                      <LogIn className="size-4" />
                      Sign In
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}

interface NavUserDesktopProps {
  user: AuthUser | null
  isAuthenticated: boolean
  onLogout: () => Promise<void>
}

function NavUserDesktop({ user, isAuthenticated, onLogout }: NavUserDesktopProps) {
  if (!isAuthenticated) {
    return (
      <Button variant="ghost" size="sm" asChild>
        <Link href="/auth" className="gap-2">
          <LogIn className="size-4" />
          Sign In
        </Link>
      </Button>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full">
          <span className="flex size-8 items-center justify-center rounded-full bg-muted">
            <User className="size-4" />
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56 rounded-lg" align="end" sideOffset={8}>
        <div className="flex items-center gap-2 px-2 py-1.5 text-left text-sm">
          <span className="flex size-8 items-center justify-center rounded-full bg-muted">
            <User className="size-4" />
          </span>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-semibold">{user?.name || "My Account"}</span>
            <span className="truncate text-xs text-muted-foreground">{user?.email || user?.role}</span>
          </div>
        </div>
        <DropdownMenuItem asChild>
          <Link href="/profile" className="cursor-pointer">
            <User className="mr-2 size-4" />
            Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/api-keys" className="cursor-pointer">
            <KeyRound className="mr-2 size-4" />
            API Keys
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem className="cursor-pointer" onClick={onLogout}>
          <LogOut className="mr-2 size-4" />
          Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
