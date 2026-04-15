const { StatusCodes } = require("http-status-codes");
const prisma = require("../prisma");
const { sendSuccess, sendError } = require("../utils/response");

const getHotspots = async (req, res) => {
  try {
    const buildings = await prisma.building.findMany({
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
        code: true,
        description: true,
        createdAt: true,
        _count: {
          select: {
            incidents: true,
            maintenances: true,
          },
        },
      },
    });

    const hotspots = buildings.map((building) => ({
      buildingId: building.id,
      buildingName: building.name,
      buildingCode: building.code ?? null,
      description: building.description ?? null,
      incidentCount: building._count.incidents,
      maintenanceCount: building._count.maintenances,
      createdAt: building.createdAt,
    }));

    const totalBuildings = hotspots.length;
    const totalIncidents = hotspots.reduce(
      (sum, item) => sum + item.incidentCount,
      0,
    );
    const totalMaintenanceTasks = hotspots.reduce(
      (sum, item) => sum + item.maintenanceCount,
      0,
    );

    return sendSuccess(res, StatusCodes.OK, "Hotspots fetched successfully", {
      summary: {
        totalBuildings,
        totalIncidents,
        totalMaintenanceTasks,
      },
      hotspots,
    });
  } catch (error) {
    console.error("GET HOTSPOTS ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const getHotspotByBuildingId = async (req, res) => {
  try {
    const { buildingId } = req.params;

    const building = await prisma.building.findUnique({
      where: { id: buildingId },
      select: {
        id: true,
        name: true,
        code: true,
        description: true,
      },
    });

    if (!building) {
      return sendError(res, StatusCodes.NOT_FOUND, "Building not found", {});
    }

    const [incidents, maintenanceTasks] = await Promise.all([
      prisma.incident.findMany({
        where: {
          buildingId,
        },
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          title: true,
          description: true,
          locationDetail: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          category: {
            select: {
              id: true,
              name: true,
            },
          },
          routedDepartment: {
            select: {
              id: true,
              name: true,
            },
          },
          reportedBy: {
            select: {
              id: true,
              name: true,
              email: true,
              studentId: true,
            },
          },
          assignedTo: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
        },
      }),

      prisma.maintenance.findMany({
        where: {
          buildingId,
        },
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          title: true,
          description: true,
          type: true,
          priority: true,
          status: true,
          progress: true,
          locationDetail: true,
          scheduledDate: true,
          createdAt: true,
          updatedAt: true,
          department: {
            select: {
              id: true,
              name: true,
            },
          },
          assignedTo: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
          incident: {
            select: {
              id: true,
              title: true,
              status: true,
            },
          },
        },
      }),
    ]);

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Hotspot detail fetched successfully",
      {
        building,
        incidents: incidents.map((incident) => ({
          id: incident.id,
          title: incident.title,
          description: incident.description,
          locationDetail: incident.locationDetail,
          status: incident.status,
          createdAt: incident.createdAt,
          updatedAt: incident.updatedAt,
          category: incident.category
            ? {
                id: incident.category.id,
                name: incident.category.name,
              }
            : null,
          routedDepartment: incident.routedDepartment
            ? {
                id: incident.routedDepartment.id,
                name: incident.routedDepartment.name,
              }
            : null,
          reportedBy: incident.reportedBy
            ? {
                id: incident.reportedBy.id,
                fullName: incident.reportedBy.name,
                email: incident.reportedBy.email,
                studentId: incident.reportedBy.studentId ?? null,
              }
            : null,
          assignedTo: incident.assignedTo
            ? {
                id: incident.assignedTo.id,
                fullName: incident.assignedTo.name,
                email: incident.assignedTo.email,
                role: incident.assignedTo.role,
              }
            : null,
        })),
        maintenanceTasks: maintenanceTasks.map((task) => ({
          id: task.id,
          title: task.title,
          description: task.description,
          type: task.type,
          priority: task.priority,
          status: task.status,
          progress: task.progress,
          locationDetail: task.locationDetail,
          scheduledDate: task.scheduledDate,
          createdAt: task.createdAt,
          updatedAt: task.updatedAt,
          department: task.department
            ? {
                id: task.department.id,
                name: task.department.name,
              }
            : null,
          assignedTo: task.assignedTo
            ? {
                id: task.assignedTo.id,
                fullName: task.assignedTo.name,
                email: task.assignedTo.email,
                role: task.assignedTo.role,
              }
            : null,
          incident: task.incident
            ? {
                id: task.incident.id,
                title: task.incident.title,
                status: task.incident.status,
              }
            : null,
        })),
      },
    );
  } catch (error) {
    console.error("GET HOTSPOT DETAIL ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

module.exports = {
  getHotspots,
  getHotspotByBuildingId,
};
