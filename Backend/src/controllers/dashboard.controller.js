const { StatusCodes } = require("http-status-codes");
const prisma = require("../prisma");
const { sendSuccess, sendError } = require("../utils/response");

const getStartOfWeek = () => {
  const now = new Date();
  const startOfWeek = new Date(now);
  const day = startOfWeek.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;

  startOfWeek.setDate(startOfWeek.getDate() + diffToMonday);
  startOfWeek.setHours(0, 0, 0, 0);

  return startOfWeek;
};

const buildAverageResolutionTimeHours = (incidents) => {
  let totalResolutionHours = 0;
  let resolvedCount = 0;

  for (const incident of incidents) {
    const firstResolvedHistory = incident.statusHistory[0];

    if (!firstResolvedHistory) continue;

    const diffMs =
      new Date(firstResolvedHistory.createdAt).getTime() -
      new Date(incident.createdAt).getTime();

    if (diffMs >= 0) {
      totalResolutionHours += diffMs / (1000 * 60 * 60);
      resolvedCount += 1;
    }
  }

  if (resolvedCount === 0) return 0;

  return Math.round(totalResolutionHours / resolvedCount);
};

const buildRecentActivity = ({
  createdIncidents,
  statusHistory,
  createdIncidentLabel = "New incident reported",
}) => {
  const createdActivities = createdIncidents.map((incident) => ({
    type: "INCIDENT_CREATED",
    message: `${createdIncidentLabel}: ${incident.title}`,
    createdAt: incident.createdAt,
    actorName: incident.reportedBy?.name || "Unknown user",
    actorRole: incident.reportedBy?.role || "STUDENT",
    incidentId: incident.id,
  }));

  const historyActivities = statusHistory.map((history) => {
    const lowerNote = String(history.note || "").toLowerCase();

    let type = "INCIDENT_STATUS_CHANGED";
    let message = `Incident status changed to ${history.status}`;

    if (lowerNote.includes("assigned to technician")) {
      type = "INCIDENT_ASSIGNED";
      message = history.note;
    } else if (history.status === "RESOLVED") {
      type = "INCIDENT_RESOLVED";
      message = `Incident resolved: ${history.incident?.title || "Unknown incident"}`;
    } else if (history.status === "CLOSED") {
      type = "INCIDENT_CLOSED";
      message = `Incident closed: ${history.incident?.title || "Unknown incident"}`;
    }

    return {
      type,
      message,
      createdAt: history.createdAt,
      actorName: history.changedBy?.name || "Unknown user",
      actorRole: history.changedBy?.role || null,
      incidentId: history.incident?.id || null,
    };
  });

  return [...createdActivities, ...historyActivities]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 8);
};

const getSupervisorDashboard = async (req, res) => {
  try {
    const departmentId = req.user.departmentId;

    if (!departmentId) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Supervisor account is not linked to a department",
        {},
      );
    }

    const startOfWeek = getStartOfWeek();

    const [
      openIncidents,
      resolvedThisWeek,
      recentReports,
      recentCreatedIncidents,
      recentStatusHistory,
      resolvedIncidentsWithHistory,
      department,
    ] = await Promise.all([
      prisma.incident.count({
        where: {
          routedDepartmentId: departmentId,
          status: {
            in: ["PENDING", "IN_PROGRESS"],
          },
        },
      }),

      prisma.incident.count({
        where: {
          routedDepartmentId: departmentId,
          status: "RESOLVED",
          statusHistory: {
            some: {
              status: "RESOLVED",
              createdAt: {
                gte: startOfWeek,
              },
            },
          },
        },
      }),

      prisma.incident.findMany({
        where: {
          routedDepartmentId: departmentId,
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 5,
        select: {
          id: true,
          title: true,
          status: true,
          createdAt: true,
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),

      prisma.incident.findMany({
        where: {
          routedDepartmentId: departmentId,
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 10,
        select: {
          id: true,
          title: true,
          createdAt: true,
          reportedBy: {
            select: {
              id: true,
              name: true,
              role: true,
            },
          },
        },
      }),

      prisma.incidentStatusHistory.findMany({
        where: {
          incident: {
            routedDepartmentId: departmentId,
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 10,
        select: {
          id: true,
          status: true,
          note: true,
          createdAt: true,
          incident: {
            select: {
              id: true,
              title: true,
            },
          },
          changedBy: {
            select: {
              id: true,
              name: true,
              role: true,
            },
          },
        },
      }),

      prisma.incident.findMany({
        where: {
          routedDepartmentId: departmentId,
          status: {
            in: ["RESOLVED", "CLOSED"],
          },
        },
        select: {
          id: true,
          createdAt: true,
          statusHistory: {
            where: {
              status: "RESOLVED",
            },
            orderBy: {
              createdAt: "asc",
            },
            take: 1,
            select: {
              createdAt: true,
            },
          },
        },
      }),

      prisma.department.findUnique({
        where: { id: departmentId },
        select: {
          id: true,
          name: true,
        },
      }),
    ]);

    const avgResolutionTimeHours = buildAverageResolutionTimeHours(
      resolvedIncidentsWithHistory,
    );

    const recentActivity = buildRecentActivity({
      createdIncidents: recentCreatedIncidents,
      statusHistory: recentStatusHistory,
      createdIncidentLabel: "New incident reported",
    });

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Supervisor dashboard fetched successfully",
      {
        summary: {
          openIncidents,
          pendingMaintenance: 0,
          resolvedThisWeek,
          avgResolutionTimeHours,
        },
        department: department || null,
        recentReports: recentReports.map((incident) => ({
          id: incident.id,
          title: incident.title,
          categoryName: incident.category?.name || null,
          status: incident.status,
          createdAt: incident.createdAt,
        })),
        recentActivity,
      },
    );
  } catch (error) {
    console.error("GET SUPERVISOR DASHBOARD ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const getTechnicianDashboard = async (req, res) => {
  try {
    const technicianId = req.user.id;

    const startOfWeek = getStartOfWeek();

    const [
      openIncidents,
      resolvedThisWeek,
      recentReports,
      recentAssignedIncidents,
      recentStatusHistory,
      resolvedIncidentsWithHistory,
    ] = await Promise.all([
      prisma.incident.count({
        where: {
          assignedToId: technicianId,
          status: {
            in: ["PENDING", "IN_PROGRESS"],
          },
        },
      }),

      prisma.incident.count({
        where: {
          assignedToId: technicianId,
          status: "RESOLVED",
          statusHistory: {
            some: {
              status: "RESOLVED",
              createdAt: {
                gte: startOfWeek,
              },
            },
          },
        },
      }),

      prisma.incident.findMany({
        where: {
          assignedToId: technicianId,
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 5,
        select: {
          id: true,
          title: true,
          status: true,
          createdAt: true,
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),

      prisma.incident.findMany({
        where: {
          assignedToId: technicianId,
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 10,
        select: {
          id: true,
          title: true,
          createdAt: true,
          reportedBy: {
            select: {
              id: true,
              name: true,
              role: true,
            },
          },
        },
      }),

      prisma.incidentStatusHistory.findMany({
        where: {
          incident: {
            assignedToId: technicianId,
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 10,
        select: {
          id: true,
          status: true,
          note: true,
          createdAt: true,
          incident: {
            select: {
              id: true,
              title: true,
            },
          },
          changedBy: {
            select: {
              id: true,
              name: true,
              role: true,
            },
          },
        },
      }),

      prisma.incident.findMany({
        where: {
          assignedToId: technicianId,
          status: {
            in: ["RESOLVED", "CLOSED"],
          },
        },
        select: {
          id: true,
          createdAt: true,
          statusHistory: {
            where: {
              status: "RESOLVED",
            },
            orderBy: {
              createdAt: "asc",
            },
            take: 1,
            select: {
              createdAt: true,
            },
          },
        },
      }),
    ]);

    const avgResolutionTimeHours = buildAverageResolutionTimeHours(
      resolvedIncidentsWithHistory,
    );

    const recentActivity = buildRecentActivity({
      createdIncidents: recentAssignedIncidents,
      statusHistory: recentStatusHistory,
      createdIncidentLabel: "Incident on your queue",
    });

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Technician dashboard fetched successfully",
      {
        summary: {
          openIncidents,
          pendingMaintenance: 0,
          resolvedThisWeek,
          avgResolutionTimeHours,
        },
        recentReports: recentReports.map((incident) => ({
          id: incident.id,
          title: incident.title,
          categoryName: incident.category?.name || null,
          status: incident.status,
          createdAt: incident.createdAt,
        })),
        recentActivity,
      },
    );
  } catch (error) {
    console.error("GET TECHNICIAN DASHBOARD ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

module.exports = {
  getSupervisorDashboard,
  getTechnicianDashboard,
};
