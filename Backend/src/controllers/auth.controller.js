const { StatusCodes } = require("http-status-codes");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const prisma = require("../prisma");
const { sendSuccess, sendError } = require("../utils/response");
const { isValidSchoolEmail } = require("../utils/validators");

const signToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
};

const extractStudentIdFromEmail = (email) => {
  return String(email).trim().toLowerCase().split("@")[0];
};

const buildSafeUser = (user) => ({
  id: user.id,
  fullName: user.name,
  email: user.email,
  role: user.role,
  studentId: user.studentId ?? null,
  departmentId: user.role === "STUDENT" ? null : (user.departmentId ?? null),
  isActive: user.isActive,
  mustSetPassword: user.mustSetPassword,
  createdAt: user.createdAt,
});

const register = async (req, res) => {
  try {
    const fullName = req.body.fullName || req.body.name;
    const emailRaw = req.body.email;
    const password = req.body.password;

    if (!fullName || !emailRaw || !password) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "All fields are required",
        {},
      );
    }

    const email = String(emailRaw).trim().toLowerCase();

    if (!isValidSchoolEmail(email)) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Invalid school email format. Use: studentnumber@students.schoolname.ac.uk",
        {},
      );
    }

    const studentId = extractStudentIdFromEmail(email);

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { studentId }],
      },
      select: { id: true },
    });

    if (existing) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Student account already exists",
        {},
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name: fullName,
        email,
        passwordHash,
        role: "STUDENT",
        studentId,
        departmentId: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        studentId: true,
        departmentId: true,
        isActive: true,
        mustSetPassword: true,
        createdAt: true,
      },
    });

    const token = signToken({
      userId: user.id,
      role: user.role,
      departmentId: user.departmentId,
    });

    return sendSuccess(res, StatusCodes.CREATED, "Registration successful", {
      user: buildSafeUser(user),
      token,
    });
  } catch (error) {
    console.error("REGISTER ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const login = async (req, res) => {
  try {
    const emailRaw = req.body.email;
    const password = req.body.password;
    const portalRaw = req.body.portal;

    if (!emailRaw || !password || !portalRaw) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Email, password, and portal are required",
        {},
      );
    }

    const email = String(emailRaw).trim().toLowerCase();
    const portal = String(portalRaw).trim().toUpperCase();

    if (!["STUDENT", "STAFF"].includes(portal)) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Portal must be STUDENT or STAFF",
        {},
      );
    }

    if (portal === "STUDENT" && !isValidSchoolEmail(email)) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Invalid school email format. Use: studentnumber@students.schoolname.ac.uk",
        {},
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        studentId: true,
        departmentId: true,
        passwordHash: true,
        isActive: true,
        mustSetPassword: true,
        createdAt: true,
      },
    });

    if (!user) {
      return sendError(res, StatusCodes.NOT_FOUND, "User does not exist", {});
    }

    if (!user.isActive) {
      return sendError(res, StatusCodes.FORBIDDEN, "Account is inactive", {});
    }

    if (portal === "STUDENT" && user.role !== "STUDENT") {
      return sendError(
        res,
        StatusCodes.FORBIDDEN,
        "This account is not a student account",
        {},
      );
    }

    if (
      portal === "STAFF" &&
      !["ADMIN", "SUPERVISOR", "TECHNICIAN"].includes(user.role)
    ) {
      return sendError(
        res,
        StatusCodes.FORBIDDEN,
        "This account is not a staff account",
        {},
      );
    }

    if (user.mustSetPassword) {
      return sendError(
        res,
        StatusCodes.FORBIDDEN,
        "Please complete first-time staff setup before logging in",
        {},
      );
    }

    if (!user.passwordHash) {
      return sendError(
        res,
        StatusCodes.INTERNAL_SERVER_ERROR,
        "Account password not set. Contact support.",
        {},
      );
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);

    if (!isMatch) {
      return sendError(
        res,
        StatusCodes.UNAUTHORIZED,
        "Invalid login details",
        {},
      );
    }

    const token = signToken({
      userId: user.id,
      role: user.role,
      departmentId: user.departmentId,
    });

    return sendSuccess(res, StatusCodes.OK, "Login successful", {
      user: buildSafeUser(user),
      token,
    });
  } catch (error) {
    console.error("LOGIN ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const me = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        studentId: true,
        departmentId: true,
        isActive: true,
        mustSetPassword: true,
        createdAt: true,
      },
    });

    if (!user) {
      return sendError(res, StatusCodes.NOT_FOUND, "User not found", {});
    }

    return sendSuccess(res, StatusCodes.OK, "User profile", {
      user: buildSafeUser(user),
    });
  } catch (error) {
    console.error("ME ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

module.exports = { register, login, me };
