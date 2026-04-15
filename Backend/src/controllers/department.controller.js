const { StatusCodes } = require("http-status-codes");
const prisma = require("../prisma");
const { sendSuccess, sendError } = require("../utils/response");

const buildSafeDepartment = (department) => ({
  id: department.id,
  name: department.name,
  notificationEmail: department.notificationEmail,
  isActive: department.isActive,
  createdAt: department.createdAt,
  updatedAt: department.updatedAt,
});

const getDepartments = async (req, res) => {
  try {
    console.log("GET DEPARTMENTS HIT");
    console.log("GET DEPARTMENTS USER:", req.user);
    console.log("GET DEPARTMENTS DB URL:", process.env.DATABASE_URL);

    const departments = await prisma.department.findMany({
      select: {
        id: true,
        name: true,
        notificationEmail: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    console.log(
      "GET DEPARTMENTS RESULT:",
      departments.map((d) => ({
        id: d.id,
        name: d.name,
        notificationEmail: d.notificationEmail,
        isActive: d.isActive,
      })),
    );

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Departments fetched successfully",
      {
        departments: departments.map(buildSafeDepartment),
      },
    );
  } catch (error) {
    console.error("GET DEPARTMENTS ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const createDepartment = async (req, res) => {
  try {
    console.log("CREATE DEPARTMENT HIT");
    console.log("CREATE DEPARTMENT USER:", req.user);
    console.log("CREATE DEPARTMENT BODY:", req.body);
    console.log("CREATE DEPARTMENT DB URL:", process.env.DATABASE_URL);

    const nameRaw = req.body.name;
    const notificationEmailRaw = req.body.notificationEmail;

    if (!nameRaw) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Department name is required",
        {},
      );
    }

    const name = String(nameRaw).trim();
    const notificationEmail = notificationEmailRaw
      ? String(notificationEmailRaw).trim().toLowerCase()
      : null;

    console.log("CREATE DEPARTMENT NORMALIZED:", {
      name,
      notificationEmail,
    });

    const existingDepartment = await prisma.department.findUnique({
      where: { name },
      select: { id: true },
    });

    console.log("CREATE DEPARTMENT EXISTING CHECK:", existingDepartment);

    if (existingDepartment) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "A department with this name already exists",
        {},
      );
    }

    const department = await prisma.department.create({
      data: {
        name,
        notificationEmail,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        notificationEmail: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    console.log("CREATE DEPARTMENT CREATED:", department);

    const allDepartmentsAfterCreate = await prisma.department.findMany({
      select: {
        id: true,
        name: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    console.log("DEPARTMENTS AFTER CREATE:", allDepartmentsAfterCreate);

    return sendSuccess(
      res,
      StatusCodes.CREATED,
      "Department created successfully FROM REAL BACKEND",
      {
        department: buildSafeDepartment(department),
      },
    );
  } catch (error) {
    console.error("CREATE DEPARTMENT ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const updateDepartment = async (req, res) => {
  try {
    console.log("UPDATE DEPARTMENT HIT");
    console.log("UPDATE DEPARTMENT USER:", req.user);
    console.log("UPDATE DEPARTMENT PARAMS:", req.params);
    console.log("UPDATE DEPARTMENT BODY:", req.body);
    console.log("UPDATE DEPARTMENT DB URL:", process.env.DATABASE_URL);

    const { id } = req.params;
    const nameRaw = req.body.name;
    const notificationEmailRaw = req.body.notificationEmail;

    if (!nameRaw && notificationEmailRaw === undefined) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "At least one field must be provided for update",
        {},
      );
    }

    const existingDepartment = await prisma.department.findUnique({
      where: { id },
      select: { id: true, name: true },
    });

    console.log("UPDATE DEPARTMENT EXISTING:", existingDepartment);

    if (!existingDepartment) {
      return sendError(res, StatusCodes.NOT_FOUND, "Department not found", {});
    }

    const updateData = {};

    if (nameRaw) {
      const name = String(nameRaw).trim();

      const duplicateDepartment = await prisma.department.findFirst({
        where: {
          name,
          NOT: { id },
        },
        select: { id: true },
      });

      console.log("UPDATE DEPARTMENT DUPLICATE CHECK:", duplicateDepartment);

      if (duplicateDepartment) {
        return sendError(
          res,
          StatusCodes.BAD_REQUEST,
          "Another department with this name already exists",
          {},
        );
      }

      updateData.name = name;
    }

    if (notificationEmailRaw !== undefined) {
      updateData.notificationEmail = notificationEmailRaw
        ? String(notificationEmailRaw).trim().toLowerCase()
        : null;
    }

    console.log("UPDATE DEPARTMENT FINAL UPDATE DATA:", updateData);

    const updatedDepartment = await prisma.department.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        notificationEmail: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    console.log("UPDATE DEPARTMENT UPDATED:", updatedDepartment);

    return sendSuccess(res, StatusCodes.OK, "Department updated successfully", {
      department: buildSafeDepartment(updatedDepartment),
    });
  } catch (error) {
    console.error("UPDATE DEPARTMENT ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const toggleDepartmentActive = async (req, res) => {
  try {
    console.log("TOGGLE DEPARTMENT HIT");
    console.log("TOGGLE DEPARTMENT USER:", req.user);
    console.log("TOGGLE DEPARTMENT PARAMS:", req.params);
    console.log("TOGGLE DEPARTMENT DB URL:", process.env.DATABASE_URL);

    const { id } = req.params;

    const existingDepartment = await prisma.department.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        isActive: true,
        notificationEmail: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    console.log("TOGGLE DEPARTMENT EXISTING:", existingDepartment);

    if (!existingDepartment) {
      return sendError(res, StatusCodes.NOT_FOUND, "Department not found", {});
    }

    const updatedDepartment = await prisma.department.update({
      where: { id },
      data: {
        isActive: !existingDepartment.isActive,
      },
      select: {
        id: true,
        name: true,
        notificationEmail: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    console.log("TOGGLE DEPARTMENT UPDATED:", updatedDepartment);

    return sendSuccess(
      res,
      StatusCodes.OK,
      `Department ${updatedDepartment.isActive ? "activated" : "deactivated"} successfully`,
      {
        department: buildSafeDepartment(updatedDepartment),
      },
    );
  } catch (error) {
    console.error("TOGGLE DEPARTMENT ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

module.exports = {
  getDepartments,
  createDepartment,
  updateDepartment,
  toggleDepartmentActive,
};
