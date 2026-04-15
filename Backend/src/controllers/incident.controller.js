const { StatusCodes } = require("http-status-codes");
const prisma = require("../prisma");
const { sendSuccess, sendError } = require("../utils/response");
const {
  sendIncidentCreatedNotificationEmail,
  sendIncidentResolvedEmail,
} = require("../services/email.service");
const {
  createNotification,
  createNotificationsForUsers,
} = require("../services/notification.service");

const normalizeText = (value = "") => {
  return String(value).trim().toLowerCase().replace(/\s+/g, " ");
};

const hasLetter = (value = "") => /[a-zA-Z]/.test(value);

const validateIncidentInput = ({
  title,
  description,
  buildingId,
  locationDetail,
  categoryId,
  customCategoryName,
  selectedCategoryName,
  checkDescription = true,
}) => {
  const cleanTitle = String(title || "").trim();
  const cleanDescription = String(description || "").trim();
  const cleanLocationDetail = String(locationDetail || "").trim();

  if (!cleanTitle || !buildingId || !cleanLocationDetail || !categoryId) {
    return {
      ok: false,
      message: "title, buildingId, locationDetail and categoryId are required",
    };
  }

  if (checkDescription && !cleanDescription) {
    return {
      ok: false,
      message: "description is required",
    };
  }

  if (cleanTitle.length < 5) {
    return {
      ok: false,
      message: "Title must be at least 5 characters long",
    };
  }

  if (!hasLetter(cleanTitle)) {
    return {
      ok: false,
      message: "Title must contain meaningful text",
    };
  }

  if (checkDescription && cleanDescription.length < 10) {
    return {
      ok: false,
      message: "Description must be at least 10 characters long",
    };
  }

  if (checkDescription && !hasLetter(cleanDescription)) {
    return {
      ok: false,
      message: "Description must contain meaningful text",
    };
  }

  if (cleanLocationDetail.length < 2) {
    return {
      ok: false,
      message: "Location detail must be at least 2 characters long",
    };
  }

  if (selectedCategoryName?.toLowerCase() === "other") {
    const customName = String(customCategoryName || "").trim();

    if (!customName) {
      return {
        ok: false,
        message: "Please provide a custom category when 'Other' is selected",
      };
    }

    if (customName.length < 3 || !hasLetter(customName)) {
      return {
        ok: false,
        message: "Custom category must contain meaningful text",
      };
    }
  }

  return {
    ok: true,
    cleanTitle,
    cleanDescription,
    cleanLocationDetail,
  };
};

const getSelectedCategory = async (categoryId) => {
  return prisma.category.findUnique({
    where: { id: categoryId },
    select: {
      id: true,
      name: true,
      mappedDepartmentId: true,
      mappedDepartment: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
};

const getSelectedBuilding = async (buildingId) => {
  return prisma.building.findUnique({
    where: { id: buildingId },
    select: { id: true, name: true, code: true },
  });
};

const resolveFinalCategoryIdForCheck = async (
  selectedCategory,
  customCategoryName,
) => {
  return selectedCategory.id;
};

const resolveFinalCategoryForCreate = async (
  selectedCategory,
  customCategoryName,
) => {
  return selectedCategory;
};

const findPossibleDuplicates = async ({
  finalCategoryId,
  buildingId,
  title,
  locationDetail,
}) => {
  if (!finalCategoryId) {
    return [];
  }

  const now = new Date();
  const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const possibleDuplicatesRaw = await prisma.incident.findMany({
    where: {
      categoryId: finalCategoryId,
      buildingId,
      createdAt: {
        gte: last24Hours,
      },
      status: {
        in: ["PENDING", "IN_PROGRESS"],
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      title: true,
      description: true,
      locationDetail: true,
      customCategoryName: true,
      status: true,
      createdAt: true,
      category: {
        select: {
          id: true,
          name: true,
        },
      },
      building: {
        select: {
          id: true,
          name: true,
          code: true,
        },
      },
      media: {
        select: {
          id: true,
          type: true,
          url: true,
          fileName: true,
          fileSize: true,
          mimeType: true,
          createdAt: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      },
    },
  });

  const normalizedLocationDetail = normalizeText(locationDetail);
  const normalizedTitle = normalizeText(title);

  return possibleDuplicatesRaw.filter((incident) => {
    const existingLocationDetail = normalizeText(incident.locationDetail);
    const existingTitle = normalizeText(incident.title);

    const sameLocationDetail =
      existingLocationDetail === normalizedLocationDetail;

    const titleLooksSimilar =
      existingTitle === normalizedTitle ||
      existingTitle.includes(normalizedTitle) ||
      normalizedTitle.includes(existingTitle);

    return sameLocationDetail || titleLooksSimilar;
  });
};

const notifyIncidentCreated = async (incidentId) => {
  const incident = await prisma.incident.findUnique({
    where: { id: incidentId },
    select: {
      id: true,
      title: true,
      description: true,
      locationDetail: true,
      customCategoryName: true,
      createdAt: true,
      routedDepartmentId: true,
      category: {
        select: {
          id: true,
          name: true,
        },
      },
      building: {
        select: {
          id: true,
          name: true,
          code: true,
        },
      },
      routedDepartment: {
        select: {
          id: true,
          name: true,
          notificationEmail: true,
        },
      },
      reportedBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  if (!incident) return;

  const emailRecipients = new Set();
  const inAppRecipientIds = new Set();

  if (incident.routedDepartment?.notificationEmail) {
    emailRecipients.add(incident.routedDepartment.notificationEmail);
  }

  if (incident.routedDepartmentId) {
    const supervisors = await prisma.user.findMany({
      where: {
        role: "SUPERVISOR",
        departmentId: incident.routedDepartmentId,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
      },
    });

    supervisors.forEach((user) => {
      if (user.email) emailRecipients.add(user.email);
      if (user.id) inAppRecipientIds.add(user.id);
    });
  }

  const admins = await prisma.user.findMany({
    where: {
      role: "ADMIN",
      isActive: true,
    },
    select: {
      id: true,
      email: true,
    },
  });

  admins.forEach((user) => {
    if (user.email) emailRecipients.add(user.email);
    if (user.id) inAppRecipientIds.add(user.id);
  });

  try {
    await createNotificationsForUsers({
      recipientIds: Array.from(inAppRecipientIds),
      title: "New Incident Reported",
      message: `${incident.title} at ${incident.building?.name || "Unknown building"}`,
      type: "INFO",
      link: `/admin/incidents/${incident.id}`,
    });
  } catch (notificationError) {
    console.error(
      `INCIDENT IN-APP NOTIFICATION ERRORS for incident ${incident.id}:`,
      notificationError,
    );
  }

  const recipientList = Array.from(emailRecipients);

  if (recipientList.length === 0) {
    return;
  }

  const sendResults = await Promise.allSettled(
    recipientList.map((email) =>
      sendIncidentCreatedNotificationEmail({
        to: email,
        incidentTitle: incident.title,
        incidentDescription: incident.description,
        categoryName:
          incident.category?.name?.toLowerCase() === "other" &&
          incident.customCategoryName
            ? `Other (${incident.customCategoryName})`
            : incident.category?.name || "Unknown",
        buildingName: incident.building?.name || "Unknown",
        buildingCode: incident.building?.code || null,
        locationDetail: incident.locationDetail,
        reportedByName: incident.reportedBy?.name || "Unknown",
        routedDepartmentName: incident.routedDepartment?.name || null,
        createdAt: incident.createdAt,
      }),
    ),
  );

  const failures = sendResults.filter((result) => result.status === "rejected");

  if (failures.length > 0) {
    console.error(
      `INCIDENT EMAIL NOTIFICATION ERRORS: ${failures.length} email(s) failed for incident ${incident.id}`,
      failures,
    );
  }
};

const checkDuplicateIncidents = async (req, res) => {
  try {
    const {
      title,
      description,
      buildingId,
      locationDetail,
      categoryId,
      customCategoryName,
    } = req.body;

    const selectedCategory = await getSelectedCategory(categoryId);
    if (!selectedCategory) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Selected category is invalid",
      );
    }

    const selectedBuilding = await getSelectedBuilding(buildingId);
    if (!selectedBuilding) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Selected building is invalid",
      );
    }

    const validation = validateIncidentInput({
      title,
      description,
      buildingId,
      locationDetail,
      categoryId,
      customCategoryName,
      selectedCategoryName: selectedCategory.name,
      checkDescription: false,
    });

    if (!validation.ok) {
      return sendError(res, StatusCodes.BAD_REQUEST, validation.message);
    }

    const finalCategoryId = await resolveFinalCategoryIdForCheck(
      selectedCategory,
      customCategoryName,
    );

    const possibleDuplicates = await findPossibleDuplicates({
      finalCategoryId,
      buildingId,
      title: validation.cleanTitle,
      locationDetail: validation.cleanLocationDetail,
    });

    return sendSuccess(
      res,
      StatusCodes.OK,
      possibleDuplicates.length > 0
        ? "Possible duplicate incidents found"
        : "No duplicate incidents found",
      {
        duplicateWarning: possibleDuplicates.length > 0,
        possibleDuplicates,
      },
    );
  } catch (error) {
    console.error("CHECK DUPLICATES ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
    );
  }
};

const createIncident = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      title,
      description,
      buildingId,
      locationDetail,
      categoryId,
      customCategoryName,
    } = req.body;

    const selectedCategory = await getSelectedCategory(categoryId);
    if (!selectedCategory) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Selected category is invalid",
      );
    }

    const selectedBuilding = await getSelectedBuilding(buildingId);
    if (!selectedBuilding) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Selected building is invalid",
      );
    }

    const validation = validateIncidentInput({
      title,
      description,
      buildingId,
      locationDetail,
      categoryId,
      customCategoryName,
      selectedCategoryName: selectedCategory.name,
      checkDescription: true,
    });

    if (!validation.ok) {
      return sendError(res, StatusCodes.BAD_REQUEST, validation.message);
    }

    const finalCategory = await resolveFinalCategoryForCreate(
      selectedCategory,
      customCategoryName,
    );

    const possibleDuplicates = await findPossibleDuplicates({
      finalCategoryId: finalCategory.id,
      buildingId,
      title: validation.cleanTitle,
      locationDetail: validation.cleanLocationDetail,
    });

    const finalCustomCategoryName =
      finalCategory.name.toLowerCase() === "other"
        ? String(customCategoryName || "").trim()
        : null;

    const incident = await prisma.incident.create({
      data: {
        title: validation.cleanTitle,
        description: validation.cleanDescription,
        buildingId,
        locationDetail: validation.cleanLocationDetail,
        categoryId: finalCategory.id,
        customCategoryName: finalCustomCategoryName,
        routedDepartmentId: finalCategory.mappedDepartmentId ?? null,
        reportedById: userId,
      },
      select: {
        id: true,
        title: true,
        description: true,
        locationDetail: true,
        customCategoryName: true,
        status: true,
        createdAt: true,
        routedDepartmentId: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        building: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        routedDepartment: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (req.files && req.files.length > 0) {
      const mediaData = req.files.map((file) => {
        const mediaType = file.mimetype.startsWith("video/")
          ? "VIDEO"
          : "IMAGE";

        return {
          incidentId: incident.id,
          type: mediaType,
          url: `/uploads/incidents/${file.filename}`,
          fileName: file.originalname,
          fileSize: file.size,
          mimeType: file.mimetype,
        };
      });

      await prisma.incidentMedia.createMany({
        data: mediaData,
      });
    }

    const fullIncident = await prisma.incident.findUnique({
      where: { id: incident.id },
      select: {
        id: true,
        title: true,
        description: true,
        locationDetail: true,
        customCategoryName: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        building: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        routedDepartment: {
          select: {
            id: true,
            name: true,
          },
        },
        media: {
          select: {
            id: true,
            type: true,
            url: true,
            fileName: true,
            fileSize: true,
            mimeType: true,
            createdAt: true,
          },
        },
      },
    });

    try {
      await notifyIncidentCreated(incident.id);
    } catch (notificationError) {
      console.error("INCIDENT CREATED NOTIFICATION ERROR:", notificationError);
    }

    return sendSuccess(
      res,
      StatusCodes.CREATED,
      possibleDuplicates.length > 0
        ? "incident created successfully, but a similar incident may already exist"
        : "incident created successfully",
      {
        incident: fullIncident,
        duplicateWarning: possibleDuplicates.length > 0,
        possibleDuplicates,
      },
    );
  } catch (error) {
    console.error("CREATE INCIDENT ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
    );
  }
};

const getMyIncidents = async (req, res) => {
  try {
    const userId = req.user.id;

    const incidents = await prisma.incident.findMany({
      where: {
        reportedById: userId,
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        title: true,
        description: true,
        locationDetail: true,
        customCategoryName: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        building: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        routedDepartment: {
          select: {
            id: true,
            name: true,
          },
        },
        media: {
          select: {
            id: true,
            type: true,
            url: true,
          },
        },
      },
    });

    return sendSuccess(res, StatusCodes.OK, "my incidents fetched", {
      incidents,
    });
  } catch (error) {
    console.error("GET MY INCIDENTS ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
    );
  }
};

const getIncidentById = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const incident = await prisma.incident.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        locationDetail: true,
        customCategoryName: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        reportedById: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        building: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        routedDepartment: {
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
        reportedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        media: {
          select: {
            id: true,
            type: true,
            url: true,
            fileName: true,
            fileSize: true,
            mimeType: true,
            createdAt: true,
          },
        },
        statusHistory: {
          select: {
            id: true,
            status: true,
            note: true,
            createdAt: true,
            changedBy: {
              select: {
                id: true,
                name: true,
                role: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (!incident) {
      return sendError(res, StatusCodes.NOT_FOUND, "incident not found");
    }

    if (incident.reportedById !== userId) {
      return sendError(res, StatusCodes.FORBIDDEN, "access denied");
    }

    return sendSuccess(res, StatusCodes.OK, "incident fetched", {
      incident,
    });
  } catch (error) {
    console.error("GET INCIDENT ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
    );
  }
};

const getAdminIncidents = async (req, res) => {
  try {
    const { status, statuses, categoryId, search, assignment } = req.query;

    const where = {};

    if (status) {
      where.status = String(status).trim().toUpperCase();
    }

    if (statuses) {
      const statusList = String(statuses)
        .split(",")
        .map((item) => item.trim().toUpperCase())
        .filter(Boolean);

      if (statusList.length > 0) {
        where.status = {
          in: statusList,
        };
      }
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (assignment) {
      const assignmentFilter = String(assignment).trim().toUpperCase();

      if (assignmentFilter === "ASSIGNED") {
        where.assignedToId = {
          not: null,
        };
      }

      if (assignmentFilter === "UNASSIGNED") {
        where.assignedToId = null;
      }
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
          customCategoryName: {
            contains: searchText,
            mode: "insensitive",
          },
        },
        {
          reportedBy: {
            name: {
              contains: searchText,
              mode: "insensitive",
            },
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
      ];
    }

    const incidents = await prisma.incident.findMany({
      where,
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        title: true,
        description: true,
        locationDetail: true,
        customCategoryName: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        building: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        routedDepartment: {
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
        reportedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        media: {
          select: {
            id: true,
            type: true,
            url: true,
            createdAt: true,
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 1,
        },
      },
    });

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Admin incidents fetched successfully",
      {
        incidents,
      },
    );
  } catch (error) {
    console.error("GET ADMIN INCIDENTS ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const getAdminIncidentById = async (req, res) => {
  try {
    const { id } = req.params;

    const incident = await prisma.incident.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        locationDetail: true,
        customCategoryName: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        building: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        routedDepartment: {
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
            departmentId: true,
          },
        },
        reportedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        media: {
          select: {
            id: true,
            type: true,
            url: true,
            fileName: true,
            fileSize: true,
            mimeType: true,
            createdAt: true,
          },
        },
        statusHistory: {
          select: {
            id: true,
            status: true,
            note: true,
            createdAt: true,
            changedBy: {
              select: {
                id: true,
                name: true,
                role: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (!incident) {
      return sendError(res, StatusCodes.NOT_FOUND, "Incident not found", {});
    }

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Admin incident fetched successfully",
      {
        incident,
      },
    );
  } catch (error) {
    console.error("GET ADMIN INCIDENT BY ID ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const assignIncident = async (req, res) => {
  try {
    const adminUserId = req.user.id;
    const { id } = req.params;
    const { assignedToId } = req.body;

    if (!assignedToId) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "assignedToId is required",
        {},
      );
    }

    const incident = await prisma.incident.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        status: true,
        routedDepartmentId: true,
      },
    });

    if (!incident) {
      return sendError(res, StatusCodes.NOT_FOUND, "Incident not found", {});
    }

    const staffUser = await prisma.user.findUnique({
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

    if (!staffUser) {
      return sendError(res, StatusCodes.NOT_FOUND, "Staff user not found", {});
    }

    if (staffUser.role !== "TECHNICIAN") {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Incidents can only be assigned to technicians",
        {},
      );
    }

    if (!staffUser.isActive) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Cannot assign incident to an inactive technician",
        {},
      );
    }

    if (
      incident.routedDepartmentId &&
      staffUser.departmentId !== incident.routedDepartmentId
    ) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Technician must belong to the routed department for this incident",
        {},
      );
    }

    const updatedIncident = await prisma.incident.update({
      where: { id },
      data: {
        assignedToId: staffUser.id,
      },
      select: {
        id: true,
        title: true,
        status: true,
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
        routedDepartment: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    await prisma.incidentStatusHistory.create({
      data: {
        incidentId: incident.id,
        changedById: adminUserId,
        status: updatedIncident.status,
        note: `Incident assigned to technician ${staffUser.name}`,
      },
    });

    try {
      await createNotification({
        recipientId: staffUser.id,
        title: "Incident Assigned",
        message: `You have been assigned: ${incident.title}`,
        type: "INFO",
        link: `/technician/incidents/${incident.id}`,
      });
    } catch (notificationError) {
      console.error(
        "INCIDENT ASSIGNMENT NOTIFICATION ERROR:",
        notificationError,
      );
    }

    return sendSuccess(res, StatusCodes.OK, "Incident assigned successfully", {
      incident: updatedIncident,
    });
  } catch (error) {
    console.error("ASSIGN INCIDENT ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const updateIncidentStatus = async (req, res) => {
  try {
    const changedByUserId = req.user.id;
    const { id } = req.params;
    const { status, note } = req.body;

    const allowedStatuses = ["PENDING", "IN_PROGRESS", "RESOLVED", "CLOSED"];
    const nextStatus = String(status || "")
      .trim()
      .toUpperCase();

    if (!allowedStatuses.includes(nextStatus)) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Valid status is required",
        {},
      );
    }

    const cleanNote = note ? String(note).trim() : null;

    const incident = await prisma.incident.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        status: true,
        locationDetail: true,
        assignedToId: true,
        building: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        reportedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!incident) {
      return sendError(res, StatusCodes.NOT_FOUND, "Incident not found", {});
    }

    const updatedIncident = await prisma.incident.update({
      where: { id },
      data: {
        status: nextStatus,
      },
      select: {
        id: true,
        title: true,
        description: true,
        locationDetail: true,
        customCategoryName: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        building: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        routedDepartment: {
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
        reportedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    await prisma.incidentStatusHistory.create({
      data: {
        incidentId: incident.id,
        changedById: changedByUserId,
        status: nextStatus,
        note: cleanNote,
      },
    });

    try {
      if (incident.assignedToId) {
        await createNotification({
          recipientId: incident.assignedToId,
          title: "Incident Status Updated",
          message: `${incident.title} is now ${nextStatus}`,
          type:
            nextStatus === "RESOLVED" || nextStatus === "CLOSED"
              ? "SUCCESS"
              : "INFO",
          link: `/technician/incidents/${incident.id}`,
        });
      }
    } catch (notificationError) {
      console.error("INCIDENT STATUS NOTIFICATION ERROR:", notificationError);
    }

    try {
      const becameResolved =
        incident.status !== "RESOLVED" && nextStatus === "RESOLVED";

      if (becameResolved && incident.reportedBy?.email) {
        await sendIncidentResolvedEmail({
          to: incident.reportedBy.email,
          studentName: incident.reportedBy.name,
          incidentTitle: incident.title,
          buildingName: incident.building?.name || "Unknown",
          buildingCode: incident.building?.code || null,
          locationDetail: incident.locationDetail,
          resolvedAt: new Date(),
          note: cleanNote,
        });
      }
    } catch (emailError) {
      console.error("INCIDENT RESOLVED EMAIL ERROR:", emailError);
    }

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Incident status updated successfully",
      {
        incident: updatedIncident,
      },
    );
  } catch (error) {
    console.error("UPDATE INCIDENT STATUS ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const getSupervisorIncidents = async (req, res) => {
  try {
    const departmentId = req.user.departmentId;
    const { status, statuses, categoryId, search, assignment } = req.query;

    if (!departmentId) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Supervisor account is not linked to a department",
        {},
      );
    }

    const where = {
      routedDepartmentId: departmentId,
    };

    if (status) {
      where.status = String(status).trim().toUpperCase();
    }

    if (statuses) {
      const statusList = String(statuses)
        .split(",")
        .map((item) => item.trim().toUpperCase())
        .filter(Boolean);

      if (statusList.length > 0) {
        where.status = {
          in: statusList,
        };
      }
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (assignment) {
      const assignmentFilter = String(assignment).trim().toUpperCase();

      if (assignmentFilter === "ASSIGNED") {
        where.assignedToId = {
          not: null,
        };
      }

      if (assignmentFilter === "UNASSIGNED") {
        where.assignedToId = null;
      }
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
          customCategoryName: {
            contains: searchText,
            mode: "insensitive",
          },
        },
        {
          reportedBy: {
            name: {
              contains: searchText,
              mode: "insensitive",
            },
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
      ];
    }

    const incidents = await prisma.incident.findMany({
      where,
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        title: true,
        description: true,
        locationDetail: true,
        customCategoryName: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        building: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        routedDepartment: {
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
        reportedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        media: {
          select: {
            id: true,
            type: true,
            url: true,
            createdAt: true,
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 1,
        },
      },
    });

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Supervisor incidents fetched successfully",
      { incidents },
    );
  } catch (error) {
    console.error("GET SUPERVISOR INCIDENTS ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const getTechnicianIncidents = async (req, res) => {
  try {
    const technicianId = req.user.id;
    const { status, statuses, categoryId, search } = req.query;

    const where = {
      assignedToId: technicianId,
    };

    if (status) {
      where.status = String(status).trim().toUpperCase();
    }

    if (statuses) {
      const statusList = String(statuses)
        .split(",")
        .map((item) => item.trim().toUpperCase())
        .filter(Boolean);

      if (statusList.length > 0) {
        where.status = {
          in: statusList,
        };
      }
    }

    if (categoryId) {
      where.categoryId = categoryId;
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
          customCategoryName: {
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
      ];
    }

    const incidents = await prisma.incident.findMany({
      where,
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        title: true,
        description: true,
        locationDetail: true,
        customCategoryName: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        building: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        routedDepartment: {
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
        reportedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        media: {
          select: {
            id: true,
            type: true,
            url: true,
            createdAt: true,
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 1,
        },
      },
    });

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Technician incidents fetched successfully",
      { incidents },
    );
  } catch (error) {
    console.error("GET TECHNICIAN INCIDENTS ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const getStaffIncidentById = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;
    const departmentId = req.user.departmentId;
    const { id } = req.params;

    const incident = await prisma.incident.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        locationDetail: true,
        customCategoryName: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        routedDepartmentId: true,
        assignedToId: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        building: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        routedDepartment: {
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
        reportedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        media: {
          select: {
            id: true,
            type: true,
            url: true,
            fileName: true,
            fileSize: true,
            mimeType: true,
            createdAt: true,
          },
        },
        statusHistory: {
          select: {
            id: true,
            status: true,
            note: true,
            createdAt: true,
            changedBy: {
              select: {
                id: true,
                name: true,
                role: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (!incident) {
      return sendError(res, StatusCodes.NOT_FOUND, "Incident not found", {});
    }

    if (role === "SUPERVISOR") {
      if (!departmentId || incident.routedDepartmentId !== departmentId) {
        return sendError(res, StatusCodes.FORBIDDEN, "Access denied", {});
      }
    } else if (role === "TECHNICIAN") {
      if (incident.assignedToId !== userId) {
        return sendError(res, StatusCodes.FORBIDDEN, "Access denied", {});
      }
    } else {
      return sendError(res, StatusCodes.FORBIDDEN, "Access denied", {});
    }

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Staff incident fetched successfully",
      {
        incident,
      },
    );
  } catch (error) {
    console.error("GET STAFF INCIDENT BY ID ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const assignIncidentAsSupervisor = async (req, res) => {
  try {
    const supervisorId = req.user.id;
    const supervisorDepartmentId = req.user.departmentId;
    const { id } = req.params;
    const { assignedToId } = req.body;

    if (!supervisorDepartmentId) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Supervisor account is not linked to a department",
        {},
      );
    }

    if (!assignedToId) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "assignedToId is required",
        {},
      );
    }

    const incident = await prisma.incident.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        status: true,
        routedDepartmentId: true,
      },
    });

    if (!incident) {
      return sendError(res, StatusCodes.NOT_FOUND, "Incident not found", {});
    }

    if (incident.routedDepartmentId !== supervisorDepartmentId) {
      return sendError(
        res,
        StatusCodes.FORBIDDEN,
        "You can only assign incidents in your department",
        {},
      );
    }

    const technician = await prisma.user.findUnique({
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

    if (!technician) {
      return sendError(res, StatusCodes.NOT_FOUND, "Technician not found", {});
    }

    if (technician.role !== "TECHNICIAN") {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Incidents can only be assigned to technicians",
        {},
      );
    }

    if (!technician.isActive) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Cannot assign incident to an inactive technician",
        {},
      );
    }

    if (technician.departmentId !== supervisorDepartmentId) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Technician must belong to your department",
        {},
      );
    }

    const updatedIncident = await prisma.incident.update({
      where: { id },
      data: {
        assignedToId: technician.id,
      },
      select: {
        id: true,
        title: true,
        status: true,
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
        routedDepartment: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    await prisma.incidentStatusHistory.create({
      data: {
        incidentId: incident.id,
        changedById: supervisorId,
        status: updatedIncident.status,
        note: `Incident assigned to technician ${technician.name} by supervisor`,
      },
    });

    try {
      await createNotification({
        recipientId: technician.id,
        title: "Incident Assigned",
        message: `You have been assigned: ${incident.title}`,
        type: "INFO",
        link: `/technician/incidents/${incident.id}`,
      });
    } catch (notificationError) {
      console.error(
        "SUPERVISOR INCIDENT ASSIGNMENT NOTIFICATION ERROR:",
        notificationError,
      );
    }

    return sendSuccess(res, StatusCodes.OK, "Incident assigned successfully", {
      incident: updatedIncident,
    });
  } catch (error) {
    console.error("ASSIGN INCIDENT AS SUPERVISOR ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const updateIncidentStatusAsStaff = async (req, res) => {
  try {
    const changedByUserId = req.user.id;
    const role = req.user.role;
    const departmentId = req.user.departmentId;
    const { id } = req.params;
    const { status, note } = req.body;

    const allowedStatuses = ["PENDING", "IN_PROGRESS", "RESOLVED", "CLOSED"];
    const nextStatus = String(status || "")
      .trim()
      .toUpperCase();

    if (!allowedStatuses.includes(nextStatus)) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Valid status is required",
        {},
      );
    }

    const cleanNote = note ? String(note).trim() : null;

    const incident = await prisma.incident.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        status: true,
        locationDetail: true,
        routedDepartmentId: true,
        assignedToId: true,
        building: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        reportedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!incident) {
      return sendError(res, StatusCodes.NOT_FOUND, "Incident not found", {});
    }

    if (role === "SUPERVISOR") {
      if (!departmentId || incident.routedDepartmentId !== departmentId) {
        return sendError(res, StatusCodes.FORBIDDEN, "Access denied", {});
      }
    } else if (role === "TECHNICIAN") {
      if (incident.assignedToId !== changedByUserId) {
        return sendError(res, StatusCodes.FORBIDDEN, "Access denied", {});
      }
    } else {
      return sendError(res, StatusCodes.FORBIDDEN, "Access denied", {});
    }

    const updatedIncident = await prisma.incident.update({
      where: { id },
      data: {
        status: nextStatus,
      },
      select: {
        id: true,
        title: true,
        description: true,
        locationDetail: true,
        customCategoryName: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        building: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        routedDepartment: {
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
        reportedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    await prisma.incidentStatusHistory.create({
      data: {
        incidentId: incident.id,
        changedById: changedByUserId,
        status: nextStatus,
        note: cleanNote,
      },
    });

    try {
      if (
        incident.assignedToId &&
        String(incident.assignedToId) !== String(changedByUserId)
      ) {
        await createNotification({
          recipientId: incident.assignedToId,
          title: "Incident Status Updated",
          message: `${incident.title} is now ${nextStatus}`,
          type:
            nextStatus === "RESOLVED" || nextStatus === "CLOSED"
              ? "SUCCESS"
              : "INFO",
          link: `/technician/incidents/${incident.id}`,
        });
      }
    } catch (notificationError) {
      console.error(
        "STAFF INCIDENT STATUS NOTIFICATION ERROR:",
        notificationError,
      );
    }

    try {
      const becameResolved =
        incident.status !== "RESOLVED" && nextStatus === "RESOLVED";

      if (becameResolved && incident.reportedBy?.email) {
        await sendIncidentResolvedEmail({
          to: incident.reportedBy.email,
          studentName: incident.reportedBy.name,
          incidentTitle: incident.title,
          buildingName: incident.building?.name || "Unknown",
          buildingCode: incident.building?.code || null,
          locationDetail: incident.locationDetail,
          resolvedAt: new Date(),
          note: cleanNote,
        });
      }
    } catch (emailError) {
      console.error("STAFF INCIDENT RESOLVED EMAIL ERROR:", emailError);
    }

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Incident status updated successfully",
      { incident: updatedIncident },
    );
  } catch (error) {
    console.error("UPDATE INCIDENT STATUS AS STAFF ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

module.exports = {
  checkDuplicateIncidents,
  createIncident,
  getMyIncidents,
  getIncidentById,
  getAdminIncidents,
  getAdminIncidentById,
  assignIncident,
  updateIncidentStatus,
  getSupervisorIncidents,
  getTechnicianIncidents,
  getStaffIncidentById,
  assignIncidentAsSupervisor,
  updateIncidentStatusAsStaff,
};
