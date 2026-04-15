const { StatusCodes } = require("http-status-codes");
const bcrypt = require("bcrypt");
const prisma = require("../prisma");
const { sendSuccess, sendError } = require("../utils/response");

const buildProfileResponse = (user) => ({
  id: user.id,
  fullName: user.name,
  email: user.email,
  role: user.role,
  department: user.department
    ? {
        id: user.department.id,
        name: user.department.name,
      }
    : null,
  isActive: user.isActive,
  createdAt: user.createdAt,
});

const getCurrentUserProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        department: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!user) {
      return sendError(res, StatusCodes.NOT_FOUND, "User not found", {});
    }

    return sendSuccess(res, StatusCodes.OK, "Profile fetched successfully", {
      user: buildProfileResponse(user),
    });
  } catch (error) {
    console.error("GET CURRENT USER PROFILE ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const updateCurrentUserProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const fullName = String(req.body.fullName || "").trim();

    if (!fullName) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Full name is required",
        {},
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        name: fullName,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        department: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return sendSuccess(res, StatusCodes.OK, "Profile updated successfully", {
      user: buildProfileResponse(updatedUser),
    });
  } catch (error) {
    console.error("UPDATE CURRENT USER PROFILE ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const changeCurrentUserPassword = async (req, res) => {
  try {
    const userId = req.user.id;
    const currentPassword = String(req.body.currentPassword || "");
    const newPassword = String(req.body.newPassword || "");

    if (!currentPassword || !newPassword) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Current password and new password are required",
        {},
      );
    }

    if (newPassword.length < 6) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "New password must be at least 6 characters long",
        {},
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        passwordHash: true,
        mustSetPassword: true,
      },
    });

    if (!user) {
      return sendError(res, StatusCodes.NOT_FOUND, "User not found", {});
    }

    if (!user.passwordHash) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Password is not set for this account",
        {},
      );
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);

    if (!isMatch) {
      return sendError(
        res,
        StatusCodes.UNAUTHORIZED,
        "Current password is incorrect",
        {},
      );
    }

    const sameAsOld = await bcrypt.compare(newPassword, user.passwordHash);

    if (sameAsOld) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "New password must be different from current password",
        {},
      );
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: newPasswordHash,
        mustSetPassword: false,
      },
    });

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Password changed successfully",
      {},
    );
  } catch (error) {
    console.error("CHANGE CURRENT USER PASSWORD ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

module.exports = {
  getCurrentUserProfile,
  updateCurrentUserProfile,
  changeCurrentUserPassword,
};
