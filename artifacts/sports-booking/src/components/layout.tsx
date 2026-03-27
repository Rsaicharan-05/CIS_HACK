import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "./ui";
import { Trophy, CalendarDays, Users, LayoutDashboard, MapPin, LogOut, Medal, Activity } from "lucide-react";
import { cn } from "@/lib/utils";

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [location] = useLocation();

  const navItems = [
    { label: "Facilities", href: "/facilities" },
    { label: "Tournaments", href: "/tournaments" },
  ];

  if (isAuthenticated) {
    navItems.push({ label: "My Bookings", href: "/bookings" });
    navItems.push({ label: "My Teams", href: "/teams" });
  }

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="bg-primary text-white p-1.5 rounded-lg group-hover:rotate-12 transition-transform">
                <Trophy className="w-5 h-5" />
              </div>
              <span className="font-display font-bold text-xl tracking-tight">Collegiate<span className="text-primary">Sports</span></span>
            </Link>
            
            <div className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <Link key={item.href} href={item.href} className={cn(
                  "px-4 py-2 rounded-lg text-sm font-medium transition-colors hover:bg-secondary/80",
                  location.startsWith(item.href) ? "bg-secondary text-foreground" : "text-muted-foreground"
                )}>
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <div className="flex items-center gap-4">
                {isAdmin && (
                  <Link href="/admin" className="text-sm font-semibold text-primary hover:underline">
                    Admin Panel
                  </Link>
                )}
                <div className="hidden sm:block text-sm text-right">
                  <p className="font-semibold text-foreground leading-none">{user?.name}</p>
                  <p className="text-xs text-muted-foreground">{user?.email}</p>
                </div>
                <Button variant="outline" size="sm" onClick={logout}>
                  <LogOut className="w-4 h-4 mr-2" /> Logout
                </Button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link href="/login">
                  <Button variant="ghost">Log in</Button>
                </Link>
                <Link href="/register">
                  <Button>Sign up</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

export function AdminSidebar({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  
  const links = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/facilities", label: "Facilities", icon: MapPin },
    { href: "/admin/bookings", label: "Bookings", icon: CalendarDays },
    { href: "/admin/tournaments", label: "Tournaments", icon: Trophy },
    { href: "/admin/users", label: "Users", icon: Users },
  ];

  return (
    <div className="min-h-screen flex w-full bg-gray-50">
      <aside className="w-64 flex-shrink-0 admin-sidebar flex flex-col hidden md:flex">
        <div className="h-16 flex items-center px-6 border-b border-white/5">
          <Link href="/" className="flex items-center gap-2 group">
            <Activity className="w-6 h-6 text-primary" />
            <span className="font-display font-bold text-xl text-white tracking-tight">Admin<span className="text-primary">Panel</span></span>
          </Link>
        </div>
        <div className="p-4 flex flex-col gap-2 flex-1">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = location === link.href;
            return (
              <Link key={link.href} href={link.href} className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
                isActive ? "bg-primary text-white font-medium shadow-lg shadow-primary/20" : "text-gray-400 hover:text-white hover:bg-white/5"
              )}>
                <Icon className="w-5 h-5" />
                {link.label}
              </Link>
            );
          })}
        </div>
      </aside>
      <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
        {children}
      </main>
    </div>
  );
}

export function PageContainer({ children, className }: { children: React.ReactNode, className?: string }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className={cn("flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12", className)}>
        {children}
      </main>
    </div>
  );
}
