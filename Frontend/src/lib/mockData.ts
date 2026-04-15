import type { 
  Incident, 
  IncidentWithHistory, 
  IncidentStatus, 
  IncidentCategory,
  StatusHistoryEntry,
  Analytics 
} from '@/types';

const MOCK_INCIDENTS_KEY = 'mock_incidents';
const MOCK_ME_KEY = 'mock_me';

const SEED_INCIDENTS: Incident[] = [
  {
    id: 'inc-001',
    title: 'Broken light in hallway B',
    description: 'The ceiling light near room B-204 has been flickering for two days and now is completely out.',
    category: 'ELECTRICAL',
    status: 'PENDING',
    locationText: 'Building B, 2nd Floor, Hallway near B-204',
    reporterId: 'student-001',
    reporterName: 'John Doe',
    photoUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=450&fit=crop',
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'inc-002',
    title: 'Water leak in restroom',
    description: 'There is a persistent water leak under the sink in the mens restroom on the first floor.',
    category: 'PLUMBING',
    status: 'IN_PROGRESS',
    locationText: 'Building A, 1st Floor, Mens Restroom',
    reporterId: 'student-002',
    reporterName: 'Jane Smith',
    assignedToId: 'staff-001',
    assignedToName: 'Mike Maintenance',
    photoUrl: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?w=800&h=450&fit=crop',
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'inc-003',
    title: 'AC not working in lecture hall',
    description: 'The air conditioning unit in Lecture Hall C is blowing warm air. Very uncomfortable for students.',
    category: 'HVAC',
    status: 'PENDING',
    locationText: 'Building C, Ground Floor, Lecture Hall C-101',
    reporterId: 'student-003',
    reporterName: 'Alex Johnson',
    photoUrl: 'https://images.unsplash.com/photo-1631545806609-3c480b5cfe40?w=800&h=450&fit=crop',
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'inc-004',
    title: 'Cracked window in library',
    description: 'Large crack in the window near the study area. Could be a safety hazard.',
    category: 'STRUCTURAL',
    status: 'RESOLVED',
    locationText: 'Library, 3rd Floor, Study Area',
    reporterId: 'student-001',
    reporterName: 'John Doe',
    assignedToId: 'staff-002',
    assignedToName: 'Sarah Fixer',
    photoUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&h=450&fit=crop',
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'inc-005',
    title: 'Fire extinguisher expired',
    description: 'Noticed the fire extinguisher in the gym has an expired inspection tag from last year.',
    category: 'SAFETY',
    status: 'CLOSED',
    locationText: 'Sports Complex, Gym Entrance',
    reporterId: 'student-004',
    reporterName: 'Chris Williams',
    assignedToId: 'staff-001',
    assignedToName: 'Mike Maintenance',
    photoUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=450&fit=crop',
    createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

function getIncidentsFromStorage(): Incident[] {
  const stored = localStorage.getItem(MOCK_INCIDENTS_KEY);
  if (!stored) {
    localStorage.setItem(MOCK_INCIDENTS_KEY, JSON.stringify(SEED_INCIDENTS));
    return SEED_INCIDENTS;
  }
  try {
    return JSON.parse(stored) as Incident[];
  } catch {
    return SEED_INCIDENTS;
  }
}

function saveIncidentsToStorage(incidents: Incident[]): void {
  localStorage.setItem(MOCK_INCIDENTS_KEY, JSON.stringify(incidents));
}

function getMockUser() {
  const stored = localStorage.getItem(MOCK_ME_KEY);
  if (!stored) return null;
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

export interface MockIncidentFilters {
  status?: IncidentStatus;
  category?: IncidentCategory;
  q?: string;
}

export function mockListIncidents(filters?: MockIncidentFilters): Incident[] {
  let incidents = getIncidentsFromStorage();
  
  if (filters?.status) {
    incidents = incidents.filter(inc => inc.status === filters.status);
  }
  
  if (filters?.category) {
    incidents = incidents.filter(inc => inc.category === filters.category);
  }
  
  if (filters?.q) {
    const query = filters.q.toLowerCase();
    incidents = incidents.filter(inc => 
      inc.title.toLowerCase().includes(query) ||
      inc.description.toLowerCase().includes(query) ||
      inc.locationText.toLowerCase().includes(query)
    );
  }
  
  return incidents.sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function mockGetIncident(id: string): IncidentWithHistory | null {
  const incidents = getIncidentsFromStorage();
  const incident = incidents.find(inc => inc.id === id);
  
  if (!incident) return null;
  
  // Generate some mock status history
  const statusHistory: StatusHistoryEntry[] = [
    {
      id: `hist-${id}-1`,
      incidentId: id,
      status: 'PENDING',
      note: 'Incident reported',
      changedById: incident.reporterId,
      changedByName: incident.reporterName,
      createdAt: incident.createdAt,
    },
  ];
  
  if (incident.status !== 'PENDING') {
    statusHistory.push({
      id: `hist-${id}-2`,
      incidentId: id,
      status: 'IN_PROGRESS',
      note: 'Staff assigned and working on it',
      changedById: incident.assignedToId || 'staff-001',
      changedByName: incident.assignedToName || 'Staff Member',
      createdAt: new Date(new Date(incident.createdAt).getTime() + 24 * 60 * 60 * 1000).toISOString(),
    });
  }
  
  if (incident.status === 'RESOLVED' || incident.status === 'CLOSED') {
    statusHistory.push({
      id: `hist-${id}-3`,
      incidentId: id,
      status: incident.status,
      note: incident.status === 'RESOLVED' ? 'Issue has been fixed' : 'Ticket closed',
      changedById: incident.assignedToId || 'staff-001',
      changedByName: incident.assignedToName || 'Staff Member',
      createdAt: incident.updatedAt,
    });
  }
  
  return { ...incident, statusHistory };
}

export function mockCreateIncident(data: FormData): Incident {
  const user = getMockUser();
  const incidents = getIncidentsFromStorage();
  
  // Get base64 photo data URL if provided
  const photoDataUrl = data.get('photoDataUrl') as string | null;
  
  const newIncident: Incident = {
    id: `inc-${Date.now()}`,
    title: data.get('title') as string,
    description: data.get('description') as string,
    category: data.get('category') as IncidentCategory,
    locationText: data.get('locationText') as string,
    status: 'PENDING',
    reporterId: user?.id || 'unknown',
    reporterName: user?.fullName || 'Unknown User',
    photoUrl: photoDataUrl || undefined, // Store base64 data URL as photoUrl for consistency
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  incidents.unshift(newIncident);
  saveIncidentsToStorage(incidents);
  
  return newIncident;
}

export function mockAssignToMe(incidentId: string): Incident | null {
  const user = getMockUser();
  const incidents = getIncidentsFromStorage();
  const index = incidents.findIndex(inc => inc.id === incidentId);
  
  if (index === -1) return null;
  
  incidents[index] = {
    ...incidents[index],
    assignedToId: user?.id || 'staff-001',
    assignedToName: user?.fullName || 'Staff Member',
    status: incidents[index].status === 'PENDING' ? 'IN_PROGRESS' : incidents[index].status,
    updatedAt: new Date().toISOString(),
  };
  
  saveIncidentsToStorage(incidents);
  return incidents[index];
}

export function mockUpdateStatus(
  incidentId: string, 
  status: IncidentStatus, 
  note?: string
): Incident | null {
  const incidents = getIncidentsFromStorage();
  const index = incidents.findIndex(inc => inc.id === incidentId);
  
  if (index === -1) return null;
  
  incidents[index] = {
    ...incidents[index],
    status,
    updatedAt: new Date().toISOString(),
  };
  
  saveIncidentsToStorage(incidents);
  return incidents[index];
}

export function mockGetAnalytics(): Analytics {
  const incidents = getIncidentsFromStorage();
  
  // Category distribution
  const categoryMap = new Map<string, number>();
  incidents.forEach(inc => {
    categoryMap.set(inc.category, (categoryMap.get(inc.category) || 0) + 1);
  });
  const categoryDistribution = Array.from(categoryMap.entries()).map(([category, count]) => ({
    category,
    count,
  }));
  
  // Status distribution
  const statusMap = new Map<string, number>();
  incidents.forEach(inc => {
    statusMap.set(inc.status, (statusMap.get(inc.status) || 0) + 1);
  });
  const statusDistribution = Array.from(statusMap.entries()).map(([status, count]) => ({
    status,
    count,
  }));
  
  // Monthly trend (last 6 months)
  const now = new Date();
  const monthlyTrend: { month: string; count: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthStr = d.toLocaleString('default', { month: 'short', year: '2-digit' });
    const count = incidents.filter(inc => {
      const incDate = new Date(inc.createdAt);
      return incDate.getMonth() === d.getMonth() && incDate.getFullYear() === d.getFullYear();
    }).length;
    monthlyTrend.push({ month: monthStr, count });
  }
  
  const resolvedThisMonth = incidents.filter(inc => {
    const incDate = new Date(inc.updatedAt);
    return (inc.status === 'RESOLVED' || inc.status === 'CLOSED') &&
      incDate.getMonth() === now.getMonth() &&
      incDate.getFullYear() === now.getFullYear();
  }).length;
  
  return {
    categoryDistribution,
    statusDistribution,
    monthlyTrend,
    totalIncidents: incidents.length,
    resolvedThisMonth,
    averageResolutionTime: 48, // Mock: 48 hours average
  };
}
