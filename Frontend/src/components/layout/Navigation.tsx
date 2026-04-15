import React from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useMe, useLogout } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import {
  Plus,
  FileText,
  LayoutDashboard,
  BarChart3,
  LogOut,
  Menu,
  X,
  Shield,
  Wrench,
} from "lucide-react";

export function Navigation() {
  const { data: user } = useMe();
  const logout = useLogout();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  if (!user) return null;

  const isAdmin = user.role === "ADMIN";
  const isSupervisor = user.role === "SUPERVISOR";
  const isTechnician = user.role === "TECHNICIAN";
  const isStaff = isAdmin || isSupervisor || isTechnician;

  const displayName = user.fullName?.trim() || user.email?.trim() || "User";

  const navItems = isStaff
    ? isAdmin
      ? [
          {
            href: "/admin/dashboard",
            label: "Dashboard",
            icon: LayoutDashboard,
          },
          {
            href: "/admin/incidents",
            label: "Incidents",
            icon: FileText,
          },
          {
            href: "/admin/reports",
            label: "Analytics",
            icon: BarChart3,
          },
        ]
      : isSupervisor
        ? [
            {
              href: "/supervisor/dashboard",
              label: "Dashboard",
              icon: Shield,
            },
            {
              href: "/supervisor/incidents",
              label: "Incidents",
              icon: FileText,
            },
          ]
        : [
            {
              href: "/technician/dashboard",
              label: "Dashboard",
              icon: Wrench,
            },
            {
              href: "/technician/incidents",
              label: "Incidents",
              icon: FileText,
            },
          ]
    : [
        { href: "/student/new", label: "New Report", icon: Plus },
        {
          href: "/student/my-incidents",
          label: "My Incidents",
          icon: FileText,
        },
      ];

  const handleLogout = () => {
    logout.mutate();
  };

  const isActivePath = (href: string) => {
    if (location.pathname === href) return true;
    return location.pathname.startsWith(`${href}/`);
  };

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border bg-white">
      <div className="container mx-auto px-4">
        <div className="flex h-14 items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <span className="text-sm font-bold text-white">U</span>
            </div>
            <span className="hidden font-semibold text-foreground sm:inline">
              Campus Incidents
            </span>
          </Link>

          <div className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = isActivePath(item.href);

              return (
                <Link key={item.href} to={item.href}>
                  <Button
                    variant="ghost"
                    className={cn(
                      "relative h-9 gap-2",
                      isActive && "bg-primary/5 text-primary",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                    {isActive && (
                      <motion.div
                        layoutId="nav-indicator"
                        className="absolute -bottom-px left-0 right-0 h-0.5 bg-primary"
                        transition={{ duration: 0.2 }}
                      />
                    )}
                  </Button>
                </Link>
              );
            })}
          </div>

          <div className="hidden items-center gap-4 md:flex">
            <div className="text-sm">
              <span className="text-muted-foreground">Signed in as </span>
              <span className="font-medium text-foreground">{displayName}</span>
              <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                {user.role}
              </span>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              disabled={logout.isPending}
              className="h-9 text-muted-foreground hover:text-destructive"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </Button>
        </div>

        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="border-t border-border py-4 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = isActivePath(item.href);

                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Button
                      variant={isActive ? "secondary" : "ghost"}
                      className={cn(
                        "h-10 w-full justify-start gap-2",
                        isActive && "bg-primary/5 text-primary",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Button>
                  </Link>
                );
              })}

              <Button
                variant="ghost"
                className="mt-2 h-10 w-full justify-start gap-2 text-destructive"
                onClick={handleLogout}
                disabled={logout.isPending}
              >
                <LogOut className="h-4 w-4" />
                Logout
              </Button>
            </div>

            <div className="mt-4 border-t border-border pt-4 text-sm text-muted-foreground">
              <p>Signed in as {displayName}</p>
            </div>
          </motion.div>
        )}
      </div>
    </nav>
  );
}
