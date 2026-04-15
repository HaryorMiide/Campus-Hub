const { StatusCodes } = require("http-status-codes");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const prisma = require("../prisma");
const { sendSuccess, sendError } = require("../utils/response");

const STAFF_ROLES = ["ADMIN", "SUPERVISOR", "TECHNICIAN"];

const signOnboardingToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: "15m",
  });
};

const signLoginToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

const buildSafeUser = (user) => ({
  id: user.id,
  fullName: user.name,
  email: user.email,
  role: user.role,
  departmentId: user.departmentId ?? null,
  isActive: user.isActive,
  mustSetPassword: user.mustSetPassword,
  createdAt: user.createdAt,
});

const verifyAccessCode = async (req, res) => {
  try {
    const tokenRaw = req.body.token;
    const emailRaw = req.body.email;
    const accessCodeRaw = req.body.accessCode;

    // EMAIL LINK FLOW
    if (tokenRaw) {
      let payload;

      try {
        payload = jwt.verify(String(tokenRaw).trim(), process.env.JWT_SECRET);
      } catch (error) {
        return sendError(
          res,
          StatusCodes.UNAUTHORIZED,
          "Invalid or expired setup link",
          {},
        );
      }

      if (payload.purpose !== "staff_email_onboarding") {
        return sendError(
          res,
          StatusCodes.UNAUTHORIZED,
          "Invalid setup link purpose",
          {},
        );
      }

      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          departmentId: true,
          isActive: true,
          mustSetPassword: true,
          staffAccessCodeHash: true,
          accessCodeExpiresAt: true,
          createdAt: true,
        },
      });

      if (!user) {
        return sendError(res, StatusCodes.NOT_FOUND, "User not found", {});
      }

      if (!STAFF_ROLES.includes(user.role)) {
        return sendError(
          res,
          StatusCodes.FORBIDDEN,
          "This account is not a staff account",
          {},
        );
      }

      if (!user.isActive) {
        return sendError(res, StatusCodes.FORBIDDEN, "Account is inactive", {});
      }

      if (!user.mustSetPassword) {
        return sendError(
          res,
          StatusCodes.BAD_REQUEST,
          "This account has already completed first-time setup",
          {},
        );
      }

      if (!user.accessCodeExpiresAt || user.accessCodeExpiresAt < new Date()) {
        return sendError(
          res,
          StatusCodes.BAD_REQUEST,
          "This setup link has expired",
          {},
        );
      }

      const onboardingToken = signOnboardingToken({
        userId: user.id,
        purpose: "staff_onboarding",
      });

      return sendSuccess(
        res,
        StatusCodes.OK,
        "Setup link verified successfully",
        {
          onboardingToken,
          user: buildSafeUser(user),
        },
      );
    }

    // MANUAL ACCESS CODE FLOW
    if (!emailRaw || !accessCodeRaw) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Token or email and access code are required",
        {},
      );
    }

    const email = String(emailRaw).trim().toLowerCase();
    const accessCode = String(accessCodeRaw).trim();

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        departmentId: true,
        isActive: true,
        mustSetPassword: true,
        staffAccessCodeHash: true,
        accessCodeExpiresAt: true,
        createdAt: true,
      },
    });

    if (!user) {
      return sendError(res, StatusCodes.NOT_FOUND, "User does not exist", {});
    }

    if (!STAFF_ROLES.includes(user.role)) {
      return sendError(
        res,
        StatusCodes.FORBIDDEN,
        "This account is not a staff account",
        {},
      );
    }

    if (!user.isActive) {
      return sendError(res, StatusCodes.FORBIDDEN, "Account is inactive", {});
    }

    if (!user.mustSetPassword) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "This account has already completed first-time setup",
        {},
      );
    }

    if (!user.staffAccessCodeHash || !user.accessCodeExpiresAt) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "No active onboarding access code found for this account",
        {},
      );
    }

    if (user.accessCodeExpiresAt < new Date()) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Access code has expired",
        {},
      );
    }

    const isMatch = await bcrypt.compare(accessCode, user.staffAccessCodeHash);

    if (!isMatch) {
      return sendError(
        res,
        StatusCodes.UNAUTHORIZED,
        "Invalid access code",
        {},
      );
    }

    const onboardingToken = signOnboardingToken({
      userId: user.id,
      purpose: "staff_onboarding",
    });

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Access code verified successfully",
      {
        onboardingToken,
        user: buildSafeUser(user),
      },
    );
  } catch (error) {
    console.error("VERIFY ACCESS CODE ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const setPassword = async (req, res) => {
  try {
    const onboardingToken = req.body.onboardingToken;
    const password = req.body.password;

    if (!onboardingToken || !password) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Onboarding token and password are required",
        {},
      );
    }

    if (String(password).length < 8) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Password must be at least 8 characters long",
        {},
      );
    }

    let payload;

    try {
      payload = jwt.verify(onboardingToken, process.env.JWT_SECRET);
    } catch (error) {
      return sendError(
        res,
        StatusCodes.UNAUTHORIZED,
        "Invalid or expired onboarding token",
        {},
      );
    }

    if (payload.purpose !== "staff_onboarding") {
      return sendError(
        res,
        StatusCodes.UNAUTHORIZED,
        "Invalid onboarding token purpose",
        {},
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        departmentId: true,
        isActive: true,
        mustSetPassword: true,
        createdAt: true,
      },
    });

    if (!user) {
      return sendError(res, StatusCodes.NOT_FOUND, "User not found", {});
    }

    if (!STAFF_ROLES.includes(user.role)) {
      return sendError(
        res,
        StatusCodes.FORBIDDEN,
        "This account is not a staff account",
        {},
      );
    }

    if (!user.isActive) {
      return sendError(res, StatusCodes.FORBIDDEN, "Account is inactive", {});
    }

    if (!user.mustSetPassword) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "First-time setup has already been completed",
        {},
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        mustSetPassword: false,
        staffAccessCodeHash: null,
        accessCodeExpiresAt: null,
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
      },
    });

    const token = signLoginToken({
      userId: updatedUser.id,
      role: updatedUser.role,
      departmentId: updatedUser.departmentId,
    });

    return sendSuccess(res, StatusCodes.OK, "Password set successfully", {
      user: buildSafeUser(updatedUser),
      token,
    });
  } catch (error) {
    console.error("SET PASSWORD ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

module.exports = {
  verifyAccessCode,
  setPassword,
};
