const { StatusCodes } = require("http-status-codes");
const prisma = require("../prisma");
const { sendSuccess, sendError } = require("../utils/response");

const formatBuilding = (building) => ({
  id: building.id,
  name: building.name,
  code: building.code ?? null,
  description: building.description ?? null,
  isActive: building.isActive,
  createdAt: building.createdAt,
  updatedAt: building.updatedAt,
  incidentsCount: building._count?.incidents ?? 0,
  maintenanceCount: building._count?.maintenances ?? 0,
});

const getSupervisorBuildings = async (req, res) => {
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

    const buildings = await prisma.building.findMany({
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
        code: true,
        description: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            incidents: {
              where: {
                routedDepartmentId: departmentId,
              },
            },
            maintenances: {
              where: {
                departmentId,
              },
            },
          },
        },
      },
    });

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Supervisor buildings fetched successfully",
      {
        buildings: buildings.map(formatBuilding),
      },
    );
  } catch (error) {
    console.error("GET SUPERVISOR BUILDINGS ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const getSupervisorHotspots = async (req, res) => {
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
            incidents: {
              where: {
                routedDepartmentId: departmentId,
              },
            },
            maintenances: {
              where: {
                departmentId,
              },
            },
          },
        },
      },
    });

    const hotspots = buildings
      .map((building) => ({
        buildingId: building.id,
        buildingName: building.name,
        buildingCode: building.code ?? null,
        description: building.description ?? null,
        incidentCount: building._count.incidents,
        maintenanceCount: building._count.maintenances,
        createdAt: building.createdAt,
      }))
      .filter((item) => item.incidentCount > 0 || item.maintenanceCount > 0);

    const totalBuildings = hotspots.length;
    const totalIncidents = hotspots.reduce(
      (sum, item) => sum + item.incidentCount,
      0,
    );
    const totalMaintenanceTasks = hotspots.reduce(
      (sum, item) => sum + item.maintenanceCount,
      0,
    );

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Supervisor hotspots fetched successfully",
      {
        summary: {
          totalBuildings,
          totalIncidents,
          totalMaintenanceTasks,
        },
        hotspots,
      },
    );
  } catch (error) {
    console.error("GET SUPERVISOR HOTSPOTS ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const getSupervisorHotspotByBuildingId = async (req, res) => {
  try {
    const departmentId = req.user.departmentId;
    const { buildingId } = req.params;

    if (!departmentId) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Supervisor account is not linked to a department",
        {},
      );
    }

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
          routedDepartmentId: departmentId,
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
          departmentId,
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
      "Supervisor hotspot detail fetched successfully",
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
    console.error("GET SUPERVISOR HOTSPOT DETAIL ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

module.exports = {
  getSupervisorBuildings,
  getSupervisorHotspots,
  getSupervisorHotspotByBuildingId,
};
