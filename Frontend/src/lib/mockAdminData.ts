// Extended Mock Data for Admin Portal

export interface MaintenanceRequest {
  id: string;
  title: string;
  description: string;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  progress: number;
  assigneeId?: string;
  assigneeName?: string;
  assignedDepartmentId?: string;
  assignedDepartmentName?: string;
  scheduledDate?: string;
  locationId: string;
  locationName: string;
  buildingId?: string;
  buildingName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Location {
  id: string;
  name: string;
  category: 'ACADEMIC' | 'ADMINISTRATIVE' | 'SPORTS' | 'RESIDENTIAL' | 'LIBRARY' | 'OTHER';
  building: string;
  floor?: string;
  incidentCount: number;
  maintenanceCount: number;
}

export interface Student {
  id: string;
  fullName: string;
  email: string;
  studentId: string;
  department: string;
  incidentCount: number;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  description: string;
  userId: string;
  userName: string;
  userRole: 'STUDENT' | 'STAFF';
  timestamp: string;
}

export interface Building {
  id: string;
  name: string;
  code: string;
  description?: string;
  departmentsCount: number;
  createdAt: string;
}

export interface Department {
  id: string;
  name: string;
  notificationEmail?: string;
  active: boolean;
}

export interface CategoryRouting {
  category: string;
  departmentId: string;
  departmentName: string;
}

const MOCK_MAINTENANCE_KEY = 'mock_maintenance';
const MOCK_LOCATIONS_KEY = 'mock_locations';
const MOCK_STUDENTS_KEY = 'mock_students';
const MOCK_ACTIVITY_KEY = 'mock_activity';
const MOCK_DEPARTMENTS_KEY = 'mock_departments';
const MOCK_CATEGORY_ROUTING_KEY = 'mock_category_routing';
const MOCK_BUILDINGS_KEY = 'mock_buildings';

const SEED_BUILDINGS: Building[] = [
  { id: 'bld-001', name: 'Building A - Main Academic', code: 'BLD-A', description: 'Primary academic building with lecture halls and labs', departmentsCount: 4, createdAt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'bld-002', name: 'Building B - Science', code: 'BLD-B', description: 'Science and engineering faculty building', departmentsCount: 3, createdAt: new Date(Date.now() - 300 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'bld-003', name: 'Library', code: 'LIB', description: 'Main campus library with study rooms', departmentsCount: 1, createdAt: new Date(Date.now() - 350 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'bld-004', name: 'Sports Complex', code: 'SPT', description: 'Indoor and outdoor sports facilities', departmentsCount: 2, createdAt: new Date(Date.now() - 280 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'bld-005', name: 'Student Residence Hall A', code: 'RES-A', description: 'Student accommodation block A', departmentsCount: 1, createdAt: new Date(Date.now() - 400 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'bld-006', name: 'Admin Building', code: 'ADM', description: 'Administrative offices and reception', departmentsCount: 5, createdAt: new Date(Date.now() - 420 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'bld-007', name: 'Student Center', code: 'STC', description: 'Cafeteria and student union offices', departmentsCount: 2, createdAt: new Date(Date.now() - 200 * 24 * 60 * 60 * 1000).toISOString() },
];

const SEED_DEPARTMENTS: Department[] = [
  { id: 'dept-001', name: 'Facilities', notificationEmail: 'facilities@usw.ac.uk', active: true },
  { id: 'dept-002', name: 'Security', notificationEmail: 'security@usw.ac.uk', active: true },
  { id: 'dept-003', name: 'ICT', notificationEmail: 'ict@usw.ac.uk', active: true },
];

const SEED_CATEGORY_ROUTING: CategoryRouting[] = [
  { category: 'ELECTRICAL', departmentId: 'dept-001', departmentName: 'Facilities' },
  { category: 'PLUMBING', departmentId: 'dept-001', departmentName: 'Facilities' },
  { category: 'HVAC', departmentId: 'dept-001', departmentName: 'Facilities' },
  { category: 'STRUCTURAL', departmentId: 'dept-001', departmentName: 'Facilities' },
  { category: 'SAFETY', departmentId: 'dept-002', departmentName: 'Security' },
  { category: 'CLEANING', departmentId: 'dept-001', departmentName: 'Facilities' },
  { category: 'OTHER', departmentId: 'dept-003', departmentName: 'ICT' },
];

const SEED_MAINTENANCE: MaintenanceRequest[] = [
  {
    id: 'mnt-001',
    title: 'HVAC System Overhaul - Building A',
    description: 'Complete inspection and maintenance of all HVAC units in Building A',
    status: 'IN_PROGRESS',
    priority: 'HIGH',
    progress: 65,
    assigneeId: 'staff-001',
    assigneeName: 'Mike Maintenance',
    assignedDepartmentId: 'dept-001',
    assignedDepartmentName: 'Facilities',
    scheduledDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    locationId: 'loc-001',
    locationName: 'Building A - Main Academic',
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mnt-002',
    title: 'Fire Alarm System Test',
    description: 'Quarterly fire alarm system testing across all buildings',
    status: 'SCHEDULED',
    priority: 'URGENT',
    progress: 0,
    assigneeId: 'staff-002',
    assigneeName: 'Sarah Fixer',
    assignedDepartmentId: 'dept-002',
    assignedDepartmentName: 'Security',
    scheduledDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    locationId: 'loc-002',
    locationName: 'All Campus',
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mnt-003',
    title: 'Library Elevator Inspection',
    description: 'Annual elevator safety inspection and maintenance',
    status: 'COMPLETED',
    priority: 'MEDIUM',
    progress: 100,
    assigneeId: 'staff-001',
    assigneeName: 'Mike Maintenance',
    assignedDepartmentId: 'dept-001',
    assignedDepartmentName: 'Facilities',
    scheduledDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    locationId: 'loc-003',
    locationName: 'Library',
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'mnt-004',
    title: 'Parking Lot Lighting Upgrade',
    description: 'Replace old lighting with energy-efficient LED fixtures',
    status: 'SCHEDULED',
    priority: 'LOW',
    progress: 0,
    assignedDepartmentId: 'dept-001',
    assignedDepartmentName: 'Facilities',
    scheduledDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    locationId: 'loc-008',
    locationName: 'Parking Lot B',
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mnt-005',
    title: 'Sports Complex Plumbing',
    description: 'Fix water pressure issues in locker room showers',
    status: 'IN_PROGRESS',
    priority: 'MEDIUM',
    progress: 40,
    assigneeId: 'staff-003',
    assigneeName: 'Tom Plumber',
    assignedDepartmentId: 'dept-001',
    assignedDepartmentName: 'Facilities',
    scheduledDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
    locationId: 'loc-004',
    locationName: 'Sports Complex',
    createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mnt-006',
    title: 'Lecture Hall Audio System Repair',
    description: 'Repair faulty microphone and speaker system in Room 101',
    status: 'SCHEDULED',
    priority: 'HIGH',
    progress: 0,
    assigneeId: 'staff-004',
    assigneeName: 'Lisa Electrician',
    assignedDepartmentId: 'dept-001',
    assignedDepartmentName: 'Facilities',
    scheduledDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    locationId: 'loc-001',
    locationName: 'Building A - Main Academic',
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mnt-007',
    title: 'Emergency Exit Sign Replacement',
    description: 'Replace damaged emergency exit signs in Student Residence',
    status: 'IN_PROGRESS',
    priority: 'URGENT',
    progress: 75,
    assigneeId: 'staff-002',
    assigneeName: 'Sarah Fixer',
    assignedDepartmentId: 'dept-002',
    assignedDepartmentName: 'Security',
    scheduledDate: new Date(Date.now()).toISOString(),
    locationId: 'loc-005',
    locationName: 'Student Residence Hall A',
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mnt-008',
    title: 'Cafeteria Ventilation Check',
    description: 'Routine ventilation and air quality inspection',
    status: 'COMPLETED',
    priority: 'LOW',
    progress: 100,
    assigneeId: 'staff-001',
    assigneeName: 'Mike Maintenance',
    assignedDepartmentId: 'dept-001',
    assignedDepartmentName: 'Facilities',
    scheduledDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    locationId: 'loc-007',
    locationName: 'Cafeteria',
    createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'mnt-009',
    title: 'Admin Building Security System',
    description: 'Upgrade access control system and CCTV cameras',
    status: 'SCHEDULED',
    priority: 'HIGH',
    progress: 0,
    assignedDepartmentId: 'dept-002',
    assignedDepartmentName: 'Security',
    scheduledDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
    locationId: 'loc-006',
    locationName: 'Admin Building',
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mnt-010',
    title: 'Window Sealing - Science Building',
    description: 'Reseal windows to prevent drafts and water leakage',
    status: 'CANCELLED',
    priority: 'MEDIUM',
    progress: 0,
    assigneeId: 'staff-003',
    assigneeName: 'Tom Plumber',
    assignedDepartmentId: 'dept-001',
    assignedDepartmentName: 'Facilities',
    scheduledDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    locationId: 'loc-002',
    locationName: 'Building B - Science',
    createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

const SEED_LOCATIONS: Location[] = [
  { id: 'loc-001', name: 'Building A - Main Academic', category: 'ACADEMIC', building: 'Building A', incidentCount: 12, maintenanceCount: 3 },
  { id: 'loc-002', name: 'Building B - Science', category: 'ACADEMIC', building: 'Building B', incidentCount: 8, maintenanceCount: 2 },
  { id: 'loc-003', name: 'Library', category: 'LIBRARY', building: 'Library', floor: 'All Floors', incidentCount: 5, maintenanceCount: 1 },
  { id: 'loc-004', name: 'Sports Complex', category: 'SPORTS', building: 'Sports Complex', incidentCount: 7, maintenanceCount: 2 },
  { id: 'loc-005', name: 'Student Residence Hall A', category: 'RESIDENTIAL', building: 'Residence A', incidentCount: 15, maintenanceCount: 4 },
  { id: 'loc-006', name: 'Admin Building', category: 'ADMINISTRATIVE', building: 'Admin', incidentCount: 3, maintenanceCount: 1 },
  { id: 'loc-007', name: 'Cafeteria', category: 'OTHER', building: 'Student Center', incidentCount: 6, maintenanceCount: 2 },
  { id: 'loc-008', name: 'Parking Lot B', category: 'OTHER', building: 'Outdoor', incidentCount: 2, maintenanceCount: 1 },
];

const SEED_STUDENTS: Student[] = [
  { id: 'stu-001', fullName: 'John Doe', email: 'john.doe@usw.ac.uk', studentId: 'USW2024001', department: 'Computer Science', incidentCount: 2, createdAt: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'stu-002', fullName: 'Jane Smith', email: 'jane.smith@usw.ac.uk', studentId: 'USW2024002', department: 'Engineering', incidentCount: 1, createdAt: new Date(Date.now() - 150 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'stu-003', fullName: 'Alex Johnson', email: 'alex.johnson@usw.ac.uk', studentId: 'USW2024003', department: 'Business', incidentCount: 1, createdAt: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'stu-004', fullName: 'Chris Williams', email: 'chris.williams@usw.ac.uk', studentId: 'USW2024004', department: 'Arts', incidentCount: 1, createdAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'stu-005', fullName: 'Emma Brown', email: 'emma.brown@usw.ac.uk', studentId: 'USW2024005', department: 'Sciences', incidentCount: 0, createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'stu-006', fullName: 'Michael Davis', email: 'michael.davis@usw.ac.uk', studentId: 'USW2024006', department: 'Computer Science', incidentCount: 3, createdAt: new Date(Date.now() - 200 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'stu-007', fullName: 'Sarah Wilson', email: 'sarah.wilson@usw.ac.uk', studentId: 'USW2024007', department: 'Engineering', incidentCount: 0, createdAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'stu-008', fullName: 'David Taylor', email: 'david.taylor@usw.ac.uk', studentId: 'USW2024008', department: 'Business', incidentCount: 2, createdAt: new Date(Date.now() - 100 * 24 * 60 * 60 * 1000).toISOString() },
];

const SEED_ACTIVITY: ActivityLog[] = [
  { id: 'act-001', action: 'INCIDENT_CREATED', description: 'New incident reported: Broken light in hallway B', userId: 'stu-001', userName: 'John Doe', userRole: 'STUDENT', timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() },
  { id: 'act-002', action: 'STATUS_UPDATED', description: 'Incident status changed to IN_PROGRESS', userId: 'staff-001', userName: 'Mike Maintenance', userRole: 'STAFF', timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString() },
  { id: 'act-003', action: 'INCIDENT_ASSIGNED', description: 'Incident assigned to Sarah Fixer', userId: 'staff-002', userName: 'Sarah Fixer', userRole: 'STAFF', timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString() },
  { id: 'act-004', action: 'MAINTENANCE_SCHEDULED', description: 'New maintenance scheduled: Fire Alarm System Test', userId: 'staff-001', userName: 'Mike Maintenance', userRole: 'STAFF', timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString() },
  { id: 'act-005', action: 'INCIDENT_RESOLVED', description: 'Incident resolved: Cracked window in library', userId: 'staff-002', userName: 'Sarah Fixer', userRole: 'STAFF', timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString() },
  { id: 'act-006', action: 'INCIDENT_CREATED', description: 'New incident reported: Water leak in restroom', userId: 'stu-002', userName: 'Jane Smith', userRole: 'STUDENT', timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() },
];

// Helper functions
function getFromStorage<T>(key: string, seed: T[]): T[] {
  const stored = localStorage.getItem(key);
  if (!stored) {
    localStorage.setItem(key, JSON.stringify(seed));
    return seed;
  }
  try {
    return JSON.parse(stored) as T[];
  } catch {
    return seed;
  }
}

function saveToStorage<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data));
}

// Department functions
export function mockGetDepartments(): Department[] {
  return getFromStorage(MOCK_DEPARTMENTS_KEY, SEED_DEPARTMENTS);
}

export function mockSaveDepartments(data: Department[]): void {
  saveToStorage(MOCK_DEPARTMENTS_KEY, data);
}

// Category Routing functions
export function mockGetCategoryRouting(): CategoryRouting[] {
  return getFromStorage(MOCK_CATEGORY_ROUTING_KEY, SEED_CATEGORY_ROUTING);
}

export function mockSaveCategoryRouting(data: CategoryRouting[]): void {
  saveToStorage(MOCK_CATEGORY_ROUTING_KEY, data);
}

export function mockGetDepartmentForCategory(category: string): CategoryRouting | undefined {
  const routing = mockGetCategoryRouting();
  return routing.find(r => r.category === category);
}

// Maintenance functions
export function mockGetMaintenance(): MaintenanceRequest[] {
  return getFromStorage(MOCK_MAINTENANCE_KEY, SEED_MAINTENANCE);
}

export function mockGetMaintenanceById(id: string): MaintenanceRequest | null {
  const items = mockGetMaintenance();
  return items.find(m => m.id === id) || null;
}

export function mockUpdateMaintenanceStatus(id: string, status: MaintenanceRequest['status'], progress: number): MaintenanceRequest | null {
  const items = mockGetMaintenance();
  const index = items.findIndex(m => m.id === id);
  if (index === -1) return null;
  
  items[index] = { ...items[index], status, progress, updatedAt: new Date().toISOString() };
  saveToStorage(MOCK_MAINTENANCE_KEY, items);
  return items[index];
}

// Locations functions
export function mockGetLocations(): Location[] {
  return getFromStorage(MOCK_LOCATIONS_KEY, SEED_LOCATIONS);
}

export function mockGetLocationById(id: string): Location | null {
  const items = mockGetLocations();
  return items.find(l => l.id === id) || null;
}

// Students functions
export function mockGetStudents(): Student[] {
  return getFromStorage(MOCK_STUDENTS_KEY, SEED_STUDENTS);
}

export function mockGetStudentById(id: string): Student | null {
  const items = mockGetStudents();
  return items.find(s => s.id === id) || null;
}

// Activity functions
export function mockGetActivity(): ActivityLog[] {
  return getFromStorage(MOCK_ACTIVITY_KEY, SEED_ACTIVITY);
}

export function mockAddActivity(action: string, description: string, userId: string, userName: string, userRole: 'STUDENT' | 'STAFF'): void {
  const items = mockGetActivity();
  items.unshift({
    id: `act-${Date.now()}`,
    action,
    description,
    userId,
    userName,
    userRole,
    timestamp: new Date().toISOString(),
  });
  saveToStorage(MOCK_ACTIVITY_KEY, items.slice(0, 50));
}

// Building functions
export function mockGetBuildings(): Building[] {
  return getFromStorage(MOCK_BUILDINGS_KEY, SEED_BUILDINGS);
}

export function mockSaveBuildings(data: Building[]): void {
  saveToStorage(MOCK_BUILDINGS_KEY, data);
}

// Dashboard KPIs
export function mockGetDashboardKPIs() {
  const incidents = JSON.parse(localStorage.getItem('mock_incidents') || '[]');
  const maintenance = mockGetMaintenance();
  
  const openIncidents = incidents.filter((i: any) => i.status === 'PENDING' || i.status === 'IN_PROGRESS').length;
  const pendingMaintenance = maintenance.filter(m => m.status === 'SCHEDULED' || m.status === 'IN_PROGRESS').length;
  
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const resolvedThisWeek = incidents.filter((i: any) => {
    const updated = new Date(i.updatedAt);
    return (i.status === 'RESOLVED' || i.status === 'CLOSED') && updated >= weekAgo;
  }).length;
  
  return {
    openIncidents,
    pendingMaintenance,
    resolvedThisWeek,
    avgResolutionTime: 48,
  };
}
