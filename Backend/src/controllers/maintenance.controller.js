const { StatusCodes } = require("http-status-codes");
const prisma = require("../prisma");
const { sendSuccess, sendError } = require("../utils/response");
const {
  createNotification,
  createNotificationsForUsers,
} = require("../services/notification.service");

const MAINTENANCE_STATUSES = [
  "SCHEDULED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

const MAINTENANCE_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"];

const normalizeOptionalText = (value) => {
  if (value === undefined || value === null) return null;
  const clean = String(value).trim();
  return clean ? clean : null;
};

const parseDateValue = (value) => {
  if (!value) return null;

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
};

const buildMaintenanceResponse = (maintenance) => ({
  id: maintenance.id,
  title: maintenance.title,
  description: maintenance.description,
  type: maintenance.type,
  priority: maintenance.priority,
  status: maintenance.status,
  progress: maintenance.progress,
  locationDetail: maintenance.locationDetail,
  scheduledDate: maintenance.scheduledDate,
  createdAt: maintenance.createdAt,
  updatedAt: maintenance.updatedAt,
  building: maintenance.building
    ? {
        id: maintenance.building.id,
        name: maintenance.building.name,
        code: maintenance.building.code,
      }
    : null,
  department: maintenance.department
    ? {
        id: maintenance.department.id,
        name: maintenance.department.name,
      }
    : null,
  assignedTo: maintenance.assignedTo
    ? {
        id: maintenance.assignedTo.id,
        fullName: maintenance.assignedTo.name,
        email: maintenance.assignedTo.email,
        role: maintenance.assignedTo.role,
      }
    : null,
  incident: maintenance.incident
    ? {
        id: maintenance.incident.id,
        title: maintenance.incident.title,
        status: maintenance.incident.status,
        locationDetail: maintenance.incident.locationDetail ?? null,
      }
    : null,
});

const validateAndPrepareMaintenanceInput = async ({
  title,
  description,
  type,
  priority,
  buildingId,
  locationDetail,
  departmentId,
  assignedToId,
  scheduledDate,
  status,
  progress,
}) => {
  const cleanTitle = String(title || "").trim();
  const cleanDescription = normalizeOptionalText(description);
  const cleanType = normalizeOptionalText(type);
  const cleanLocationDetail = normalizeOptionalText(locationDetail);
  const cleanPriority = String(priority || "")
    .trim()
    .toUpperCase();
  const cleanStatus = status ? String(status).trim().toUpperCase() : undefined;

  if (!cleanTitle) {
    return { ok: false, message: "title is required" };
  }

  if (!cleanPriority || !MAINTENANCE_PRIORITIES.includes(cleanPriority)) {
    return {
      ok: false,
      message: "priority must be one of LOW, MEDIUM, HIGH, URGENT",
    };
  }

  if (!buildingId) {
    return { ok: false, message: "buildingId is required" };
  }

  if (!departmentId) {
    return { ok: false, message: "departmentId is required" };
  }

  if (cleanStatus && !MAINTENANCE_STATUSES.includes(cleanStatus)) {
    return {
      ok: false,
      message:
        "status must be one of SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED",
    };
  }

  let parsedProgress = progress;

  if (
    parsedProgress === undefined ||
    parsedProgress === null ||
    parsedProgress === ""
  ) {
    parsedProgress = cleanStatus === "COMPLETED" ? 100 : 0;
  } else {
    parsedProgress = Number(parsedProgress);
  }

  if (
    !Number.isInteger(parsedProgress) ||
    parsedProgress < 0 ||
    parsedProgress > 100
  ) {
    return {
      ok: false,
      message: "progress must be an integer between 0 and 100",
    };
  }

  const parsedScheduledDate =
    scheduledDate === undefined ? undefined : parseDateValue(scheduledDate);

  if (scheduledDate !== undefined && scheduledDate && !parsedScheduledDate) {
    return { ok: false, message: "scheduledDate is invalid" };
  }

  const building = await prisma.building.findUnique({
    where: { id: buildingId },
    select: {
      id: true,
      name: true,
      code: true,
    },
  });

  if (!building) {
    return { ok: false, message: "Building not found" };
  }

  const department = await prisma.department.findUnique({
    where: { id: departmentId },
    select: {
      id: true,
      name: true,
      isActive: true,
    },
  });

  if (!department) {
    return { ok: false, message: "Department not found" };
  }

  if (!department.isActive) {
    return { ok: false, message: "Cannot use an inactive department" };
  }

  let assignedUser = null;

  if (assignedToId) {
    assignedUser = await prisma.user.findUnique({
      where: { id: assignedToId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        departmentId: true,
        isActive: true,
      },
    });

    if (!assignedUser) {
      return { ok: false, message: "Assigned staff user not found" };
    }

    if (!assignedUser.isActive) {
      return {
        ok: false,
        message: "Cannot assign maintenance to an inactive staff user",
      };
    }

    if (!["TECHNICIAN", "SUPERVISOR"].includes(assignedUser.role)) {
      return {
        ok: false,
        message:
          "Maintenance can only be assigned to a supervisor or technician",
      };
    }

    if (assignedUser.departmentId !== departmentId) {
      return {
        ok: false,
        message: "Assigned staff user must belong to the selected department",
      };
    }
  }

  return {
    ok: true,
    data: {
      cleanTitle,
      cleanDescription,
      cleanType,
      cleanPriority,
      cleanLocationDetail,
      cleanStatus,
      parsedProgress,
      parsedScheduledDate,
      building,
      department,
      assignedUser,
    },
  };
};

const createMaintenance = async (req, res) => {
  try {
    const {
      title,
      description,
      type,
      priority,
      buildingId,
      locationDetail,
      departmentId,
      assignedToId,
      scheduledDate,
      status,
      progress,
    } = req.body;

    if (
      req.user.role === "SUPERVISOR" &&
      String(departmentId) !== String(req.user.departmentId)
    ) {
      return sendError(
        res,
        StatusCodes.FORBIDDEN,
        "You can only create maintenance tasks in your department",
        {},
      );
    }

    const prepared = await validateAndPrepareMaintenanceInput({
      title,
      description,
      type,
      priority,
      buildingId,
      locationDetail,
      departmentId,
      assignedToId,
      scheduledDate,
      status,
      progress,
    });

    if (!prepared.ok) {
      return sendError(res, StatusCodes.BAD_REQUEST, prepared.message, {});
    }

    const {
      cleanTitle,
      cleanDescription,
      cleanType,
      cleanPriority,
      cleanLocationDetail,
      cleanStatus,
      parsedProgress,
      parsedScheduledDate,
      assignedUser,
      building,
    } = prepared.data;

    const maintenance = await prisma.maintenance.create({
      data: {
        title: cleanTitle,
        description: cleanDescription,
        type: cleanType,
        priority: cleanPriority,
        buildingId,
        locationDetail: cleanLocationDetail,
        departmentId,
        assignedToId: assignedUser?.id ?? null,
        scheduledDate: parsedScheduledDate ?? null,
        status: cleanStatus || "SCHEDULED",
        progress: cleanStatus === "COMPLETED" ? 100 : parsedProgress,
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
        building: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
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
            locationDetail: true,
          },
        },
      },
    });

    try {
      const adminUsers = await prisma.user.findMany({
        where: {
          role: "ADMIN",
          isActive: true,
        },
        select: { id: true },
      });

      const supervisorUsers = await prisma.user.findMany({
        where: {
          role: "SUPERVISOR",
          departmentId,
          isActive: true,
        },
        select: { id: true },
      });

      await createNotificationsForUsers({
        recipientIds: [
          ...adminUsers.map((user) => user.id),
          ...supervisorUsers.map((user) => user.id),
        ],
        title: "Maintenance Created",
        message: `${cleanTitle} created for ${building.name}`,
        type: "INFO",
        link: `/admin/maintenance/${maintenance.id}`,
      });

      if (assignedUser?.id) {
        await createNotification({
          recipientId: assignedUser.id,
          title: "Maintenance Assigned",
          message: `You have been assigned: ${cleanTitle}`,
          type: "INFO",
          link: `/technician/maintenance/${maintenance.id}`,
        });
      }
    } catch (notificationError) {
      console.error(
        "CREATE MAINTENANCE NOTIFICATION ERROR:",
        notificationError,
      );
    }

    return sendSuccess(
      res,
      StatusCodes.CREATED,
      "Maintenance created successfully",
      {
        maintenance: buildMaintenanceResponse(maintenance),
      },
    );
  } catch (error) {
    console.error("CREATE MAINTENANCE ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const convertIncidentToMaintenance = async (req, res) => {
  try {
    const { id: incidentId } = req.params;
    const {
      title,
      description,
      type,
      priority,
      buildingId,
      locationDetail,
      assignedToId,
      scheduledDate,
      status,
      progress,
    } = req.body;

    const incident = await prisma.incident.findUnique({
      where: { id: incidentId },
      select: {
        id: true,
        title: true,
        description: true,
        locationDetail: true,
        buildingId: true,
        routedDepartmentId: true,
        status: true,
      },
    });

    if (!incident) {
      return sendError(res, StatusCodes.NOT_FOUND, "Incident not found", {});
    }

    if (!incident.routedDepartmentId) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "This incident has no routed department and cannot be converted to maintenance",
        {},
      );
    }

    if (
      req.user.role === "SUPERVISOR" &&
      String(incident.routedDepartmentId) !== String(req.user.departmentId)
    ) {
      return sendError(
        res,
        StatusCodes.FORBIDDEN,
        "You can only convert incidents in your department",
        {},
      );
    }

    const existingMaintenance = await prisma.maintenance.findFirst({
      where: {
        incidentId: incident.id,
      },
      select: {
        id: true,
        title: true,
        status: true,
      },
    });

    if (existingMaintenance) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "This incident has already been converted to maintenance",
        {
          maintenance: existingMaintenance,
        },
      );
    }

    const prepared = await validateAndPrepareMaintenanceInput({
      title: title || incident.title,
      description: description || incident.description,
      type,
      priority,
      buildingId: buildingId || incident.buildingId,
      locationDetail: locationDetail || incident.locationDetail,
      departmentId: incident.routedDepartmentId,
      assignedToId,
      scheduledDate,
      status,
      progress,
    });

    if (!prepared.ok) {
      return sendError(res, StatusCodes.BAD_REQUEST, prepared.message, {});
    }

    const {
      cleanTitle,
      cleanDescription,
      cleanType,
      cleanPriority,
      cleanLocationDetail,
      cleanStatus,
      parsedProgress,
      parsedScheduledDate,
      assignedUser,
    } = prepared.data;

    const maintenance = await prisma.maintenance.create({
      data: {
        title: cleanTitle,
        description: cleanDescription,
        type: cleanType,
        priority: cleanPriority,
        buildingId: buildingId || incident.buildingId,
        locationDetail: cleanLocationDetail,
        departmentId: incident.routedDepartmentId,
        assignedToId: assignedUser?.id ?? null,
        incidentId: incident.id,
        scheduledDate: parsedScheduledDate ?? null,
        status: cleanStatus || "SCHEDULED",
        progress: cleanStatus === "COMPLETED" ? 100 : parsedProgress,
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
        building: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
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
            locationDetail: true,
          },
        },
      },
    });

    await prisma.incident.update({
      where: { id: incident.id },
      data: {
        status: incident.status === "PENDING" ? "IN_PROGRESS" : incident.status,
      },
    });

    try {
      const adminUsers = await prisma.user.findMany({
        where: {
          role: "ADMIN",
          isActive: true,
        },
        select: { id: true },
      });

      const supervisorUsers = await prisma.user.findMany({
        where: {
          role: "SUPERVISOR",
          departmentId: incident.routedDepartmentId,
          isActive: true,
        },
        select: { id: true },
      });

      await createNotificationsForUsers({
        recipientIds: [
          ...adminUsers.map((user) => user.id),
          ...supervisorUsers.map((user) => user.id),
        ],
        title: "Maintenance Created From Incident",
        message: `${cleanTitle} was created from incident ${incident.title}`,
        type: "INFO",
        link: `/admin/maintenance/${maintenance.id}`,
      });

      if (assignedUser?.id) {
        await createNotification({
          recipientId: assignedUser.id,
          title: "Maintenance Assigned",
          message: `You have been assigned: ${cleanTitle}`,
          type: "INFO",
          link: `/technician/maintenance/${maintenance.id}`,
        });
      }
    } catch (notificationError) {
      console.error(
        "CONVERT INCIDENT TO MAINTENANCE NOTIFICATION ERROR:",
        notificationError,
      );
    }

    return sendSuccess(
      res,
      StatusCodes.CREATED,
      "Maintenance task created from incident successfully",
      {
        maintenance: buildMaintenanceResponse(maintenance),
      },
    );
  } catch (error) {
    console.error("CONVERT INCIDENT TO MAINTENANCE ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const getMaintenances = async (req, res) => {
  try {
    const { status, priority, departmentId, assignedToId, buildingId, search } =
      req.query;

    const where = {};

    if (req.user.role === "SUPERVISOR") {
      where.departmentId = req.user.departmentId;
    }

    if (req.user.role === "TECHNICIAN") {
      where.assignedToId = req.user.id;
    }

    if (status) {
      const cleanStatus = String(status).trim().toUpperCase();
      if (MAINTENANCE_STATUSES.includes(cleanStatus)) {
        where.status = cleanStatus;
      }
    }

    if (priority) {
      const cleanPriority = String(priority).trim().toUpperCase();
      if (MAINTENANCE_PRIORITIES.includes(cleanPriority)) {
        where.priority = cleanPriority;
      }
    }

    if (departmentId && req.user.role === "ADMIN") {
      where.departmentId = departmentId;
    }

    if (
      assignedToId &&
      (req.user.role === "ADMIN" || req.user.role === "SUPERVISOR")
    ) {
      where.assignedToId = assignedToId;
    }

    if (buildingId) {
      where.buildingId = buildingId;
    }

    if (search) {
      const searchText = String(search).trim();

      where.OR = [
        {
          title: {
            contains: searchText,
            mode: "insensitive",
          },
        },
        {
          description: {
            contains: searchText,
            mode: "insensitive",
          },
        },
        {
          locationDetail: {
            contains: searchText,
            mode: "insensitive",
          },
        },
        {
          building: {
            name: {
              contains: searchText,
              mode: "insensitive",
            },
          },
        },
        {
          department: {
            name: {
              contains: searchText,
              mode: "insensitive",
            },
          },
        },
      ];
    }

    const maintenances = await prisma.maintenance.findMany({
      where,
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
        building: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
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
            locationDetail: true,
          },
        },
      },
    });

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Maintenance tasks fetched successfully",
      {
        maintenances: maintenances.map(buildMaintenanceResponse),
      },
    );
  } catch (error) {
    console.error("GET MAINTENANCES ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const getMaintenanceById = async (req, res) => {
  try {
    const { id } = req.params;

    const maintenance = await prisma.maintenance.findUnique({
      where: { id },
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
        building: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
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
            locationDetail: true,
          },
        },
      },
    });

    if (!maintenance) {
      return sendError(
        res,
        StatusCodes.NOT_FOUND,
        "Maintenance task not found",
        {},
      );
    }

    if (req.user.role === "SUPERVISOR") {
      if (
        String(maintenance.department?.id) !== String(req.user.departmentId)
      ) {
        return sendError(
          res,
          StatusCodes.FORBIDDEN,
          "You are not allowed to view this maintenance task",
          {},
        );
      }
    }

    if (req.user.role === "TECHNICIAN") {
      if (String(maintenance.assignedTo?.id) !== String(req.user.id)) {
        return sendError(
          res,
          StatusCodes.FORBIDDEN,
          "You are not allowed to view this maintenance task",
          {},
        );
      }
    }

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Maintenance task fetched successfully",
      {
        maintenance: buildMaintenanceResponse(maintenance),
      },
    );
  } catch (error) {
    console.error("GET MAINTENANCE BY ID ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const updateMaintenance = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      type,
      priority,
      buildingId,
      locationDetail,
      departmentId,
      assignedToId,
      scheduledDate,
      status,
      progress,
    } = req.body;

    const existingMaintenance = await prisma.maintenance.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        type: true,
        priority: true,
        buildingId: true,
        locationDetail: true,
        departmentId: true,
        assignedToId: true,
        scheduledDate: true,
        status: true,
        progress: true,
        incidentId: true,
      },
    });

    if (!existingMaintenance) {
      return sendError(
        res,
        StatusCodes.NOT_FOUND,
        "Maintenance task not found",
        {},
      );
    }

    if (
      req.user.role === "SUPERVISOR" &&
      String(existingMaintenance.departmentId) !== String(req.user.departmentId)
    ) {
      return sendError(
        res,
        StatusCodes.FORBIDDEN,
        "You are not allowed to update this maintenance task",
        {},
      );
    }

    if (
      req.user.role === "TECHNICIAN" &&
      String(existingMaintenance.assignedToId) !== String(req.user.id)
    ) {
      return sendError(
        res,
        StatusCodes.FORBIDDEN,
        "You are not allowed to update this maintenance task",
        {},
      );
    }

    if (req.user.role === "TECHNICIAN") {
      const restrictedFields = [
        title,
        description,
        type,
        priority,
        buildingId,
        locationDetail,
        departmentId,
        assignedToId,
        scheduledDate,
      ];

      const isTryingToEditRestrictedField = restrictedFields.some(
        (value) => value !== undefined,
      );

      if (isTryingToEditRestrictedField) {
        return sendError(
          res,
          StatusCodes.FORBIDDEN,
          "Technicians can only update maintenance status and progress",
          {},
        );
      }
    }

    const nextTitle =
      title !== undefined ? String(title).trim() : existingMaintenance.title;

    const nextDescription =
      description !== undefined
        ? normalizeOptionalText(description)
        : existingMaintenance.description;

    const nextType =
      type !== undefined
        ? normalizeOptionalText(type)
        : existingMaintenance.type;

    const nextPriority =
      priority !== undefined
        ? String(priority).trim().toUpperCase()
        : existingMaintenance.priority;

    const nextBuildingId =
      buildingId !== undefined ? buildingId : existingMaintenance.buildingId;

    const nextLocationDetail =
      locationDetail !== undefined
        ? normalizeOptionalText(locationDetail)
        : existingMaintenance.locationDetail;

    const nextDepartmentId =
      departmentId !== undefined
        ? departmentId
        : existingMaintenance.departmentId;

    const nextAssignedToId =
      assignedToId !== undefined
        ? assignedToId || null
        : existingMaintenance.assignedToId;

    const nextStatus =
      status !== undefined
        ? String(status).trim().toUpperCase()
        : existingMaintenance.status;

    let nextProgress;
    if (progress !== undefined) {
      nextProgress = Number(progress);
    } else if (nextStatus === "COMPLETED") {
      nextProgress = 100;
    } else {
      nextProgress = existingMaintenance.progress;
    }

    if (!nextTitle) {
      return sendError(res, StatusCodes.BAD_REQUEST, "title is required", {});
    }

    if (!MAINTENANCE_PRIORITIES.includes(nextPriority)) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "priority must be one of LOW, MEDIUM, HIGH, URGENT",
        {},
      );
    }

    if (!MAINTENANCE_STATUSES.includes(nextStatus)) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "status must be one of SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED",
        {},
      );
    }

    if (
      !Number.isInteger(nextProgress) ||
      nextProgress < 0 ||
      nextProgress > 100
    ) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "progress must be an integer between 0 and 100",
        {},
      );
    }

    const parsedScheduledDate =
      scheduledDate !== undefined
        ? scheduledDate
          ? parseDateValue(scheduledDate)
          : null
        : existingMaintenance.scheduledDate;

    if (scheduledDate !== undefined && scheduledDate && !parsedScheduledDate) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "scheduledDate is invalid",
        {},
      );
    }

    const building = await prisma.building.findUnique({
      where: { id: nextBuildingId },
      select: { id: true },
    });

    if (!building) {
      return sendError(res, StatusCodes.NOT_FOUND, "Building not found", {});
    }

    const department = await prisma.department.findUnique({
      where: { id: nextDepartmentId },
      select: {
        id: true,
        isActive: true,
      },
    });

    if (!department) {
      return sendError(res, StatusCodes.NOT_FOUND, "Department not found", {});
    }

    if (!department.isActive) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Cannot use an inactive department",
        {},
      );
    }

    if (
      req.user.role === "SUPERVISOR" &&
      String(nextDepartmentId) !== String(req.user.departmentId)
    ) {
      return sendError(
        res,
        StatusCodes.FORBIDDEN,
        "You can only update maintenance tasks in your department",
        {},
      );
    }

    let assignedUser = null;

    if (nextAssignedToId) {
      assignedUser = await prisma.user.findUnique({
        where: { id: nextAssignedToId },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          departmentId: true,
          isActive: true,
        },
      });

      if (!assignedUser) {
        return sendError(
          res,
          StatusCodes.NOT_FOUND,
          "Assigned staff user not found",
          {},
        );
      }

      if (!assignedUser.isActive) {
        return sendError(
          res,
          StatusCodes.BAD_REQUEST,
          "Cannot assign maintenance to an inactive staff user",
          {},
        );
      }

      if (!["TECHNICIAN", "SUPERVISOR"].includes(assignedUser.role)) {
        return sendError(
          res,
          StatusCodes.BAD_REQUEST,
          "Maintenance can only be assigned to a supervisor or technician",
          {},
        );
      }

      if (String(assignedUser.departmentId) !== String(nextDepartmentId)) {
        return sendError(
          res,
          StatusCodes.BAD_REQUEST,
          "Assigned staff user must belong to the selected department",
          {},
        );
      }
    }

    const updatedMaintenance = await prisma.maintenance.update({
      where: { id },
      data: {
        title: nextTitle,
        description: nextDescription,
        type: nextType,
        priority: nextPriority,
        buildingId: nextBuildingId,
        locationDetail: nextLocationDetail,
        departmentId: nextDepartmentId,
        assignedToId: assignedUser?.id ?? null,
        scheduledDate: parsedScheduledDate,
        status: nextStatus,
        progress: nextStatus === "COMPLETED" ? 100 : nextProgress,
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
        building: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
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
            locationDetail: true,
          },
        },
      },
    });

    try {
      const statusChanged =
        existingMaintenance.status !== updatedMaintenance.status;
      const progressChanged =
        existingMaintenance.progress !== updatedMaintenance.progress;

      if (
        (statusChanged || progressChanged) &&
        updatedMaintenance.assignedTo?.id
      ) {
        await createNotification({
          recipientId: updatedMaintenance.assignedTo.id,
          title: "Maintenance Updated",
          message: `${updatedMaintenance.title} updated to ${updatedMaintenance.status} (${updatedMaintenance.progress}%)`,
          type: updatedMaintenance.status === "COMPLETED" ? "SUCCESS" : "INFO",
          link: `/technician/maintenance/${updatedMaintenance.id}`,
        });
      }
    } catch (notificationError) {
      console.error(
        "UPDATE MAINTENANCE NOTIFICATION ERROR:",
        notificationError,
      );
    }

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Maintenance updated successfully",
      {
        maintenance: buildMaintenanceResponse(updatedMaintenance),
      },
    );
  } catch (error) {
    console.error("UPDATE MAINTENANCE ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

module.exports = {
  createMaintenance,
  convertIncidentToMaintenance,
  getMaintenances,
  getMaintenanceById,
  updateMaintenance,
};
