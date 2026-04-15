import React, { useState } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { useMe, useLogout } from "@/hooks/useAuth";
import {
  useNotifications,
  useUnreadNotificationsCount,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
} from "@/hooks/useIncidents";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  LayoutDashboard,
  AlertTriangle,
  Wrench,
  MapPin,
  Users,
  BarChart3,
  LogOut,
  Search,
  Bell,
  ChevronLeft,
  ChevronRight,
  User,
  Settings,
  Menu,
  ShieldCheck,
  Building2,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { format } from "date-fns";
import { toast } from "sonner";
import type { UserRole } from "@/types";

type StaffNavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

function getRoleBasePath(role: UserRole) {
  if (role === "ADMIN") return "/admin";
  if (role === "SUPERVISOR") return "/supervisor";
  if (role === "TECHNICIAN") return "/technician";
  return "/student";
}

function getStaffHome(role: UserRole) {
  const base = getRoleBasePath(role);
  return `${base}/dashboard`;
}

function getNavItems(role: UserRole): StaffNavItem[] {
  const base = getRoleBasePath(role);

  if (role === "ADMIN") {
    return [
      { href: `${base}/dashboard`, label: "Dashboard", icon: LayoutDashboard },
      { href: `${base}/incidents`, label: "Incidents", icon: AlertTriangle },
      { href: `${base}/maintenance`, label: "Maintenance", icon: Wrench },
      { href: `${base}/hotspots`, label: "Hotspots", icon: MapPin },
      { href: `${base}/buildings`, label: "Buildings", icon: Building2 },
      { href: `${base}/students`, label: "Students", icon: Users },
      { href: `${base}/staff`, label: "Staff", icon: ShieldCheck },
      {
        href: `${base}/reports`,
        label: "Reports & Analytics",
        icon: BarChart3,
      },
      { href: `${base}/departments`, label: "Departments", icon: Building2 },
    ];
  }

  if (role === "SUPERVISOR") {
    return [
      { href: `${base}/dashboard`, label: "Dashboard", icon: LayoutDashboard },
      { href: `${base}/incidents`, label: "Incidents", icon: AlertTriangle },
      { href: `${base}/maintenance`, label: "Maintenance", icon: Wrench },
      { href: `${base}/hotspots`, label: "Hotspots", icon: MapPin },
      { href: `${base}/buildings`, label: "Buildings", icon: Building2 },
    ];
  }

  if (role === "TECHNICIAN") {
    return [
      { href: `${base}/dashboard`, label: "Dashboard", icon: LayoutDashboard },
      { href: `${base}/incidents`, label: "Incidents", icon: AlertTriangle },
      { href: `${base}/maintenance`, label: "Maintenance", icon: Wrench },
    ];
  }

  return [];
}

export function AdminLayout() {
  const { data: user } = useMe();
  const logout = useLogout();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const { data: notifications = [], isLoading: notificationsLoading } =
    useNotifications();
  const { data: unreadCount = 0 } = useUnreadNotificationsCount();
  const { mutate: markAllRead, isPending: markingAllRead } =
    useMarkAllNotificationsRead();
  const { mutate: markOneRead } = useMarkNotificationRead();

  if (!user) return null;

  const navItems = getNavItems(user.role);
  const roleBasePath = getRoleBasePath(user.role);
  const roleHome = getStaffHome(user.role);
  const displayName = user.fullName?.trim() || user.email?.trim() || "User";

  React.useEffect(() => {
    const extraAllowedPaths = [
      `${roleBasePath}/profile`,
      `${roleBasePath}/settings`,
    ];

    const canAccessCurrentPath =
      navItems.some((item) => location.pathname.startsWith(item.href)) ||
      extraAllowedPaths.some((path) => location.pathname.startsWith(path)) ||
      location.pathname === roleHome;

    if (!canAccessCurrentPath) {
      toast.error("Access denied", {
        description: "You don't have permission to view that page.",
      });
      navigate(roleHome, { replace: true });
    }
  }, [location.pathname, navItems, navigate, roleHome, roleBasePath]);

  const handleLogout = () => {
    logout.mutate();
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(
        `${roleBasePath}/incidents?q=${encodeURIComponent(searchQuery)}`,
      );
    }
  };

  const handleMarkAllRead = () => {
    markAllRead(undefined, {
      onSuccess: () => {
        toast.success("All notifications marked as read");
      },
      onError: (error: unknown) => {
        const message =
          error instanceof Error ? error.message : "Failed to mark all as read";
        toast.error(message);
      },
    });
  };

  const handleNotificationClick = (
    notificationId: string,
    incidentId?: string | null,
  ) => {
    markOneRead(notificationId);

    if (incidentId) {
      navigate(`${roleBasePath}/incidents/${incidentId}`);
    }
  };

  const handleOpenProfile = () => {
    navigate(`${roleBasePath}/profile`);
  };

  const handleOpenSettings = () => {
    navigate(`${roleBasePath}/settings`);
  };

  const roleBadgeColor: Record<Exclude<UserRole, "STUDENT">, string> = {
    ADMIN: "bg-primary/10 text-primary border-primary/20",
    SUPERVISOR: "bg-blue-50 text-blue-700 border-blue-200",
    TECHNICIAN: "bg-green-50 text-green-700 border-green-200",
  };

  const roleBadgeClass =
    user.role === "STUDENT"
      ? "bg-gray-100 text-gray-700 border-gray-200"
      : roleBadgeColor[user.role];

  return (
    <div className="flex min-h-screen bg-background">
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/30 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      <motion.aside
        className={cn(
          "fixed left-0 top-0 z-50 flex h-screen flex-col border-r border-border bg-white shadow-sm",
          "transition-transform lg:sticky lg:translate-x-0 lg:shadow-none",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
        animate={{ width: collapsed ? 72 : 256 }}
        transition={{ duration: 0.2 }}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <Link to={roleHome} className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
              <span className="text-lg font-bold text-white">U</span>
            </div>

            <AnimatePresence>
              {!collapsed && (
                <motion.div
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: "auto" }}
                  exit={{ opacity: 0, width: 0 }}
                  className="min-w-0 overflow-hidden"
                >
                  <span className="block truncate font-semibold text-foreground whitespace-nowrap">
                    USW {user.role.charAt(0) + user.role.slice(1).toLowerCase()}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </Link>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed(!collapsed)}
            className="hidden h-8 w-8 text-muted-foreground hover:text-foreground lg:flex"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.href;

            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 transition-all duration-150",
                  "hover:bg-muted",
                  isActive && "bg-primary/5",
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="admin-nav-indicator"
                    className="absolute left-0 top-1/2 h-8 w-1 -translate-y-1/2 rounded-r-full bg-primary"
                    transition={{
                      type: "spring",
                      stiffness: 500,
                      damping: 30,
                    }}
                  />
                )}

                <Icon
                  className={cn(
                    "h-5 w-5 flex-shrink-0",
                    isActive
                      ? "text-primary"
                      : "text-muted-foreground group-hover:text-foreground",
                  )}
                />

                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: "auto" }}
                      exit={{ opacity: 0, width: 0 }}
                      className={cn(
                        "overflow-hidden whitespace-nowrap text-sm font-medium",
                        isActive
                          ? "text-primary"
                          : "text-muted-foreground group-hover:text-foreground",
                      )}
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-4">
          <div
            className={cn(
              "flex items-center gap-3",
              collapsed && "justify-center",
            )}
          >
            <Avatar className="h-9 w-9">
              <AvatarFallback className="bg-primary text-sm text-white">
                {displayName.charAt(0) || "U"}
              </AvatarFallback>
            </Avatar>

            <AnimatePresence>
              {!collapsed && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="min-w-0 flex-1 overflow-hidden"
                >
                  <p className="truncate text-sm font-medium text-foreground">
                    {displayName}
                  </p>
                  <Badge
                    variant="outline"
                    className={cn("px-1.5 py-0 text-[10px]", roleBadgeClass)}
                  >
                    {user.role}
                  </Badge>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-white px-3 sm:px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 lg:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>

            <form
              onSubmit={handleSearch}
              className="hidden items-center sm:flex"
            >
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search incidents..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-9 w-48 border-border bg-muted pl-9 md:w-64"
                />
              </div>
            </form>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative h-9 w-9"
                >
                  <Bell className="h-5 w-5 text-muted-foreground" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-medium text-white">
                      {unreadCount}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>

              <PopoverContent
                align="end"
                className="w-[min(20rem,calc(100vw-1rem))] p-0"
              >
                <div className="flex items-center justify-between border-b border-border p-3">
                  <span className="text-sm font-semibold">Notifications</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={handleMarkAllRead}
                    disabled={markingAllRead || unreadCount === 0}
                  >
                    Mark all read
                  </Button>
                </div>

                <ScrollArea className="h-[300px]">
                  {notificationsLoading ? (
                    <div className="p-4 text-sm text-muted-foreground">
                      Loading notifications...
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="p-4 text-sm text-muted-foreground">
                      No notifications yet
                    </div>
                  ) : (
                    <div className="divide-y divide-border">
                      {notifications.slice(0, 8).map((notification) => (
                        <button
                          key={notification.id}
                          type="button"
                          onClick={() =>
                            handleNotificationClick(
                              notification.id,
                              notification.incidentId,
                            )
                          }
                          className={cn(
                            "w-full p-3 text-left text-sm transition-colors hover:bg-muted/50",
                            !notification.read && "bg-primary/5",
                          )}
                        >
                          <p className="line-clamp-2 text-foreground">
                            {notification.message}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {format(
                              new Date(
                                notification.createdAt ||
                                  notification.timestamp ||
                                  new Date().toISOString(),
                              ),
                              "MMM d, h:mm a",
                            )}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </PopoverContent>
            </Popover>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-9 gap-2 px-2 sm:px-3">
                  <Avatar className="h-7 w-7">
                    <AvatarFallback className="bg-primary text-xs text-white">
                      {displayName.charAt(0) || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden max-w-[140px] truncate text-sm font-medium text-foreground md:inline">
                    {displayName}
                  </span>
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className="w-[min(14rem,calc(100vw-1rem))]"
              >
                <DropdownMenuLabel>
                  <div>
                    <p className="truncate">{displayName}</p>
                    <p className="text-xs font-normal text-muted-foreground">
                      {user.role} • {user.email}
                    </p>
                  </div>
                </DropdownMenuLabel>

                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleOpenProfile}>
                  <User className="mr-2 h-4 w-4" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleOpenSettings}>
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-3 sm:p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
