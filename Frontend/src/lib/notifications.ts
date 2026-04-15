// Simple in-memory notification store for demo

export interface AppNotification {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warning';
  timestamp: string;
  read: boolean;
}

const NOTIF_KEY = 'mock_notifications';

const SEED_NOTIFICATIONS: AppNotification[] = [
  { id: 'n-001', message: 'New incident routed to Facilities: Broken light at Hostel B', type: 'info', timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(), read: false },
  { id: 'n-002', message: 'Supervisor notified: Facilities', type: 'info', timestamp: new Date(Date.now() - 35 * 60 * 1000).toISOString(), read: false },
  { id: 'n-003', message: 'New incident routed to Security: Broken CCTV at Parking B', type: 'warning', timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), read: true },
  { id: 'n-004', message: 'Maintenance task completed: Library Elevator Inspection', type: 'success', timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(), read: true },
];

function getNotifications(): AppNotification[] {
  const stored = localStorage.getItem(NOTIF_KEY);
  if (!stored) {
    localStorage.setItem(NOTIF_KEY, JSON.stringify(SEED_NOTIFICATIONS));
    return SEED_NOTIFICATIONS;
  }
  try { return JSON.parse(stored); } catch { return SEED_NOTIFICATIONS; }
}

function saveNotifications(n: AppNotification[]) {
  localStorage.setItem(NOTIF_KEY, JSON.stringify(n));
}

export function mockGetNotifications(): AppNotification[] {
  return getNotifications();
}

export function mockAddNotification(message: string, type: AppNotification['type'] = 'info'): void {
  const notifs = getNotifications();
  notifs.unshift({
    id: `n-${Date.now()}`,
    message,
    type,
    timestamp: new Date().toISOString(),
    read: false,
  });
  saveNotifications(notifs.slice(0, 50));
}

export function mockMarkAllRead(): void {
  const notifs = getNotifications().map(n => ({ ...n, read: true }));
  saveNotifications(notifs);
}

export function mockGetUnreadCount(): number {
  return getNotifications().filter(n => !n.read).length;
}
