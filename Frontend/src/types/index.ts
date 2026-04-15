export type UserRole = "STUDENT" | "ADMIN" | "SUPERVISOR" | "TECHNICIAN";

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  departmentId?: string | null;
  department?: {
    id: string;
    name: string;
  } | null;
  isActive?: boolean;
  mustSetPassword?: boolean;
  createdAt: string;
}

export type IncidentStatus = "PENDING" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";

export interface Category {
  id: string;
  name: string;
  createdAt?: string;
}

export interface Building {
  id: string;
  name: string;
  code?: string | null;
  description?: string | null;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  incidentsCount?: number;
  maintenanceCount?: number;
}

export interface Department {
  id: string;
  name: string;
  notificationEmail?: string | null;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface IncidentMedia {
  id: string;
  type: "IMAGE" | "VIDEO";
  url: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  createdAt?: string;
}

export interface IncidentAssignedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  departmentId?: string | null;
}

export interface IncidentReportedUser {
  id: string;
  name: string;
  email: string;
}

export interface Incident {
  id: string;
  title: string;
  description?: string;
  status: IncidentStatus;
  locationDetail: string;
  createdAt: string;
  updatedAt?: string;
  category: Category;
  customCategoryName?: string | null;
  building: Building;
  routedDepartment?: {
    id: string;
    name: string;
  } | null;
  assignedTo?: IncidentAssignedUser | null;
  reportedBy?: IncidentReportedUser | null;
  media?: IncidentMedia[];
}

export interface StatusHistoryEntry {
  id: string;
  status: IncidentStatus;
  note?: string | null;
  createdAt: string;
  changedBy?: {
    id: string;
    name: string;
    role: UserRole;
  } | null;
}

export interface IncidentWithHistory extends Incident {
  description: string;
  updatedAt: string;
  media: IncidentMedia[];
  statusHistory?: StatusHistoryEntry[];
}

export interface DuplicateCheckResult {
  duplicateWarning: boolean;
  possibleDuplicates: Incident[];
}

export interface CreateIncidentResponse {
  incident: IncidentWithHistory;
  duplicateWarning?: boolean;
  possibleDuplicates?: Incident[];
}

export interface LoginRequest {
  email: string;
  password: string;
  portal: "STUDENT" | "STAFF";
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
}

export interface VerifyStaffAccessCodeRequest {
  email: string;
  accessCode: string;
}

export interface VerifyStaffAccessCodeResponse {
  onboardingToken: string;
  user: User;
}

export interface SetStaffPasswordRequest {
  onboardingToken: string;
  password: string;
}

export interface CreateIncidentRequest {
  title: string;
  description: string;
  buildingId: string;
  locationDetail: string;
  categoryId: string;
  customCategoryName?: string;
  media?: File[];
}

export interface UpdateStatusRequest {
  status: IncidentStatus;
  note?: string;
}

export interface TechnicianOption {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  departmentId?: string | null;
  departmentName?: string | null;
}

export interface DashboardSummary {
  openIncidents: number;
  pendingMaintenance: number;
  resolvedThisWeek: number;
  avgResolutionTimeHours: number;
}

export interface DashboardRecentReport {
  id: string;
  title: string;
  categoryName: string | null;
  status: IncidentStatus;
  createdAt: string;
}

export interface DashboardRecentActivity {
  type: string;
  message: string;
  createdAt: string;
  actorName: string;
  actorRole: UserRole | "STUDENT" | null;
  incidentId: string | null;
}

export interface AdminDashboardData {
  summary: DashboardSummary;
  recentReports: DashboardRecentReport[];
  recentActivity: DashboardRecentActivity[];
}

export type MaintenanceStatus =
  | "SCHEDULED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export type MaintenancePriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface MaintenanceTask {
  id: string;
  title: string;
  description: string;
  status: MaintenanceStatus;
  priority: MaintenancePriority;
  progress: number;
  type?: string | null;
  scheduledDate?: string | null;
  createdAt?: string;
  updatedAt?: string;
  assignedDepartmentId?: string | null;
  assignedDepartmentName?: string | null;
  assigneeId?: string | null;
  assigneeName?: string | null;
  sourceIncidentId?: string | null;
  buildingId?: string | null;
  buildingName?: string | null;
  locationDetail?: string | null;
}

export interface CreateMaintenanceRequest {
  title: string;
  description?: string;
  type?: string;
  priority: MaintenancePriority;
  buildingId: string;
  locationDetail?: string;
  departmentId: string;
  assignedToId?: string;
  scheduledDate?: string;
  status?: MaintenanceStatus;
  progress?: number;
}

export interface UpdateMaintenanceRequest {
  status?: MaintenanceStatus;
  progress?: number;
  priority?: MaintenancePriority;
  scheduledDate?: string | null;
}