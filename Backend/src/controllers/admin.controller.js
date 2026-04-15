const { StatusCodes } = require("http-status-codes");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const prisma = require("../prisma");
const { sendSuccess, sendError } = require("../utils/response");
const { sendStaffOnboardingEmail } = require("../services/email.service");

const STAFF_ROLES = ["ADMIN", "SUPERVISOR", "TECHNICIAN"];
const MANAGEABLE_CREATE_ROLES = ["ADMIN", "SUPERVISOR", "TECHNICIAN"];
const MANAGEABLE_UPDATE_ROLES = ["ADMIN", "SUPERVISOR", "TECHNICIAN"];

const buildSafeStaffUser = (user) => ({
  id: user.id,
  fullName: user.name,
  email: user.email,
  role: user.role,
  departmentId: user.departmentId ?? null,
  departmentName: user.department?.name ?? null,
  isActive: user.isActive,
  mustSetPassword: user.mustSetPassword,
  createdAt: user.createdAt,
});

const generateAccessCode = () => {
  return crypto.randomBytes(3).toString("hex").toUpperCase();
};

const signEmailOnboardingToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: "24h",
  });
};

const createStaff = async (req, res) => {
  try {
    const fullName = req.body.fullName || req.body.name;
    const emailRaw = req.body.email;
    const roleRaw = req.body.role;
    const departmentId =
      req.body.departmentId === "" ? null : req.body.departmentId;

    if (!fullName || !emailRaw || !roleRaw) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Full name, email, and role are required",
        {},
      );
    }

    const email = String(emailRaw).trim().toLowerCase();
    const role = String(roleRaw).trim().toUpperCase();

    if (!MANAGEABLE_CREATE_ROLES.includes(role)) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Role must be ADMIN, SUPERVISOR, or TECHNICIAN",
        {},
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "A user with this email already exists",
        {},
      );
    }

    let finalDepartmentId = null;

    if (["SUPERVISOR", "TECHNICIAN"].includes(role)) {
      if (!departmentId) {
        return sendError(
          res,
          StatusCodes.BAD_REQUEST,
          "Department is required for supervisors and technicians",
          {},
        );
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
        return sendError(
          res,
          StatusCodes.NOT_FOUND,
          "Department not found",
          {},
        );
      }

      if (!department.isActive) {
        return sendError(
          res,
          StatusCodes.BAD_REQUEST,
          "Cannot assign staff to an inactive department",
          {},
        );
      }

      finalDepartmentId = departmentId;
    }

    const temporaryAccessCode = generateAccessCode();
    const staffAccessCodeHash = await bcrypt.hash(temporaryAccessCode, 10);
    const accessCodeExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const user = await prisma.user.create({
      data: {
        name: fullName,
        email,
        role,
        departmentId: finalDepartmentId,
        passwordHash: null,
        isActive: true,
        mustSetPassword: true,
        staffAccessCodeHash,
        accessCodeExpiresAt,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        departmentId: true,
        isActive: true,
        mustSetPassword: true,
        createdAt: true,
        department: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    const emailOnboardingToken = signEmailOnboardingToken({
      userId: user.id,
      purpose: "staff_email_onboarding",
    });

    const onboardingLink = `${process.env.FRONTEND_URL}/staff/setup-password?token=${encodeURIComponent(emailOnboardingToken)}`;

    try {
      await sendStaffOnboardingEmail({
        to: email,
        fullName,
        accessCode: temporaryAccessCode,
        expiresAt: accessCodeExpiresAt,
        onboardingLink,
      });
    } catch (emailError) {
      console.error("EMAIL SEND ERROR:", emailError);

      return sendError(
        res,
        StatusCodes.INTERNAL_SERVER_ERROR,
        "Staff account created, but onboarding email could not be sent",
        process.env.NODE_ENV !== "production"
          ? {
              user: buildSafeStaffUser(user),
              temporaryAccessCode,
              accessCodeExpiresAt,
              onboardingLink,
            }
          : {},
      );
    }

    const responseData = {
      user: buildSafeStaffUser(user),
      accessCodeExpiresAt,
    };

    if (process.env.NODE_ENV !== "production") {
      responseData.temporaryAccessCode = temporaryAccessCode;
      responseData.onboardingLink = onboardingLink;
    }

    return sendSuccess(
      res,
      StatusCodes.CREATED,
      "Staff account created successfully",
      responseData,
    );
  } catch (error) {
    console.error("CREATE STAFF ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const resendOnboarding = async (req, res) => {
  try {
    const { id } = req.params;

    const existingUser = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        departmentId: true,
        isActive: true,
        mustSetPassword: true,
        createdAt: true,
        department: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!existingUser) {
      return sendError(res, StatusCodes.NOT_FOUND, "Staff user not found", {});
    }

    if (!STAFF_ROLES.includes(existingUser.role)) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "This user is not a staff account",
        {},
      );
    }

    if (!existingUser.mustSetPassword) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "This staff account has already completed onboarding",
        {},
      );
    }

    const temporaryAccessCode = generateAccessCode();
    const staffAccessCodeHash = await bcrypt.hash(temporaryAccessCode, 10);
    const accessCodeExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await prisma.user.update({
      where: { id: existingUser.id },
      data: {
        staffAccessCodeHash,
        accessCodeExpiresAt,
      },
    });

    const emailOnboardingToken = signEmailOnboardingToken({
      userId: existingUser.id,
      purpose: "staff_email_onboarding",
    });

    const onboardingLink = `${process.env.FRONTEND_URL}/staff/setup-password?token=${encodeURIComponent(emailOnboardingToken)}`;

    try {
      await sendStaffOnboardingEmail({
        to: existingUser.email,
        fullName: existingUser.name,
        accessCode: temporaryAccessCode,
        expiresAt: accessCodeExpiresAt,
        onboardingLink,
      });
    } catch (emailError) {
      console.error("RESEND ONBOARDING EMAIL ERROR:", emailError);

      return sendError(
        res,
        StatusCodes.INTERNAL_SERVER_ERROR,
        "Onboarding email could not be resent",
        process.env.NODE_ENV !== "production"
          ? {
              temporaryAccessCode,
              accessCodeExpiresAt,
              onboardingLink,
              emailError:
                emailError.message || "Onboarding email could not be sent",
            }
          : {},
      );
    }

    const responseData = {
      user: buildSafeStaffUser(existingUser),
      accessCodeExpiresAt,
    };

    if (process.env.NODE_ENV !== "production") {
      responseData.temporaryAccessCode = temporaryAccessCode;
      responseData.onboardingLink = onboardingLink;
    }

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Onboarding email resent successfully",
      responseData,
    );
  } catch (error) {
    console.error("RESEND ONBOARDING ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const getStaff = async (req, res) => {
  try {
    const staffUsers = await prisma.user.findMany({
      where: {
        role: {
          in: STAFF_ROLES,
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        departmentId: true,
        isActive: true,
        mustSetPassword: true,
        createdAt: true,
        department: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const staff = staffUsers.map((user) => ({
      id: user.id,
      fullName: user.name,
      email: user.email,
      role: user.role,
      departmentId: user.departmentId ?? null,
      departmentName: user.department?.name ?? null,
      isActive: user.isActive,
      mustSetPassword: user.mustSetPassword,
      createdAt: user.createdAt,
    }));

    return sendSuccess(res, StatusCodes.OK, "Staff fetched successfully", {
      staff,
    });
  } catch (error) {
    console.error("GET STAFF ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const updateStaff = async (req, res) => {
  try {
    const { id } = req.params;
    const roleRaw = req.body.role;
    const departmentId =
      req.body.departmentId === "" ? null : req.body.departmentId;
    const isActive = req.body.isActive;

    const existingUser = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        departmentId: true,
        isActive: true,
        mustSetPassword: true,
      },
    });

    if (!existingUser) {
      return sendError(res, StatusCodes.NOT_FOUND, "Staff user not found", {});
    }

    if (!STAFF_ROLES.includes(existingUser.role)) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "This user is not a staff account",
        {},
      );
    }

    const updateData = {};

    if (roleRaw !== undefined) {
      const role = String(roleRaw).trim().toUpperCase();

      if (!MANAGEABLE_UPDATE_ROLES.includes(role)) {
        return sendError(
          res,
          StatusCodes.BAD_REQUEST,
          "Role must be ADMIN, SUPERVISOR, or TECHNICIAN",
          {},
        );
      }

      if (
        req.user.id === existingUser.id &&
        existingUser.role === "ADMIN" &&
        role !== "ADMIN"
      ) {
        return sendError(
          res,
          StatusCodes.BAD_REQUEST,
          "You cannot remove your own admin role",
          {},
        );
      }

      updateData.role = role;

      if (role === "ADMIN") {
        updateData.departmentId = null;
      }
    }

    if (departmentId !== undefined) {
      const nextRole = updateData.role || existingUser.role;

      if (nextRole === "ADMIN") {
        updateData.departmentId = null;
      } else if (departmentId !== null) {
        const department = await prisma.department.findUnique({
          where: { id: departmentId },
          select: {
            id: true,
            name: true,
            isActive: true,
          },
        });

        if (!department) {
          return sendError(
            res,
            StatusCodes.NOT_FOUND,
            "Department not found",
            {},
          );
        }

        if (!department.isActive) {
          return sendError(
            res,
            StatusCodes.BAD_REQUEST,
            "Cannot assign staff to an inactive department",
            {},
          );
        }

        updateData.departmentId = departmentId;
      } else {
        updateData.departmentId = null;
      }
    }

    if (isActive !== undefined) {
      if (
        req.user.id === existingUser.id &&
        existingUser.role === "ADMIN" &&
        Boolean(isActive) === false
      ) {
        return sendError(
          res,
          StatusCodes.BAD_REQUEST,
          "You cannot deactivate your own admin account",
          {},
        );
      }

      updateData.isActive = Boolean(isActive);
    }

    const nextRole = updateData.role || existingUser.role;
    const nextDepartmentId =
      updateData.departmentId !== undefined
        ? updateData.departmentId
        : existingUser.departmentId;

    if (["SUPERVISOR", "TECHNICIAN"].includes(nextRole) && !nextDepartmentId) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Department is required for supervisors and technicians",
        {},
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        departmentId: true,
        isActive: true,
        mustSetPassword: true,
        createdAt: true,
        department: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return sendSuccess(res, StatusCodes.OK, "Staff updated successfully", {
      user: buildSafeStaffUser(updatedUser),
    });
  } catch (error) {
    console.error("UPDATE STAFF ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const toggleStaffActive = async (req, res) => {
  try {
    const { id } = req.params;

    const existingUser = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    if (!existingUser) {
      return sendError(res, StatusCodes.NOT_FOUND, "Staff user not found", {});
    }

    if (!STAFF_ROLES.includes(existingUser.role)) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "This user is not a staff account",
        {},
      );
    }

    if (
      req.user.id === existingUser.id &&
      existingUser.role === "ADMIN" &&
      existingUser.isActive
    ) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "You cannot deactivate your own admin account",
        {},
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        isActive: !existingUser.isActive,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        departmentId: true,
        isActive: true,
        mustSetPassword: true,
        createdAt: true,
        department: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return sendSuccess(
      res,
      StatusCodes.OK,
      `Staff account ${updatedUser.isActive ? "activated" : "deactivated"} successfully`,
      {
        user: buildSafeStaffUser(updatedUser),
      },
    );
  } catch (error) {
    console.error("TOGGLE STAFF ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const getTechnicians = async (req, res) => {
  try {
    const { departmentId } = req.query;

    const where = {
      role: "TECHNICIAN",
      isActive: true,
    };

    if (departmentId) {
      where.departmentId = departmentId;
    }

    const technicians = await prisma.user.findMany({
      where,
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        departmentId: true,
        department: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Technicians fetched successfully",
      {
        technicians: technicians.map((user) => ({
          id: user.id,
          fullName: user.name,
          email: user.email,
          role: user.role,
          departmentId: user.departmentId ?? null,
          departmentName: user.department?.name ?? null,
        })),
      },
    );
  } catch (error) {
    console.error("GET TECHNICIANS ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const getAdminDashboard = async (req, res) => {
  try {
    const now = new Date();

    const startOfWeek = new Date(now);
    const day = startOfWeek.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    startOfWeek.setDate(startOfWeek.getDate() + diffToMonday);
    startOfWeek.setHours(0, 0, 0, 0);

    const [
      openIncidents,
      resolvedThisWeek,
      recentReports,
      recentStatusHistory,
      recentCreatedIncidents,
      resolvedIncidentsWithHistory,
    ] = await Promise.all([
      prisma.incident.count({
        where: {
          status: {
            in: ["PENDING", "IN_PROGRESS"],
          },
        },
      }),

      prisma.incident.count({
        where: {
          status: "RESOLVED",
          updatedAt: {
            gte: startOfWeek,
          },
        },
      }),

      prisma.incident.findMany({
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

      prisma.incidentStatusHistory.findMany({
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
            },
          },
        },
      }),

      prisma.incident.findMany({
        where: {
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

    let totalResolutionHours = 0;
    let resolvedCountForAverage = 0;

    for (const incident of resolvedIncidentsWithHistory) {
      const firstResolvedHistory = incident.statusHistory[0];

      if (!firstResolvedHistory) continue;

      const diffMs =
        new Date(firstResolvedHistory.createdAt).getTime() -
        new Date(incident.createdAt).getTime();

      if (diffMs >= 0) {
        totalResolutionHours += diffMs / (1000 * 60 * 60);
        resolvedCountForAverage += 1;
      }
    }

    const avgResolutionTimeHours =
      resolvedCountForAverage > 0
        ? Math.round(totalResolutionHours / resolvedCountForAverage)
        : 0;

    const activityFromCreatedIncidents = recentCreatedIncidents.map(
      (incident) => ({
        type: "INCIDENT_CREATED",
        message: `New incident reported: ${incident.title}`,
        createdAt: incident.createdAt,
        actorName: incident.reportedBy?.name || "Unknown user",
        actorRole: "STUDENT",
        incidentId: incident.id,
      }),
    );

    const activityFromStatusHistory = recentStatusHistory.map((history) => {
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

    const recentActivity = [
      ...activityFromCreatedIncidents,
      ...activityFromStatusHistory,
    ]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 8);

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Admin dashboard fetched successfully",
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
    console.error("GET ADMIN DASHBOARD ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

module.exports = {
  createStaff,
  getStaff,
  updateStaff,
  toggleStaffActive,
  resendOnboarding,
  getTechnicians,
  getAdminDashboard,
};
