const { StatusCodes } = require("http-status-codes");
const prisma = require("../prisma");
const { sendSuccess, sendError } = require("../utils/response");

const getCategories = async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
        createdAt: true,
      },
    });

    return sendSuccess(res, StatusCodes.OK, "Categories fetched successfully", {
      categories,
    });
  } catch (error) {
    console.error("GET CATEGORIES ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const getCategoryRouting = async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: {
        name: "asc",
      },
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

    const departments = await prisma.department.findMany({
      where: {
        isActive: true,
      },
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
      },
    });

    const routing = categories.map((category) => ({
      categoryId: category.id,
      categoryName: category.name,
      mappedDepartmentId: category.mappedDepartmentId ?? null,
      mappedDepartmentName: category.mappedDepartment?.name ?? null,
    }));

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Category routing fetched successfully",
      {
        routing,
        departments,
      },
    );
  } catch (error) {
    console.error("GET CATEGORY ROUTING ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const updateCategoryRouting = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const mappedDepartmentId =
      req.body.mappedDepartmentId === "" ? null : req.body.mappedDepartmentId;

    const existingCategory = await prisma.category.findUnique({
      where: { id: categoryId },
      select: {
        id: true,
        name: true,
        mappedDepartmentId: true,
      },
    });

    if (!existingCategory) {
      return sendError(res, StatusCodes.NOT_FOUND, "Category not found", {});
    }

    let finalMappedDepartmentId = null;

    if (mappedDepartmentId !== null) {
      const department = await prisma.department.findUnique({
        where: { id: mappedDepartmentId },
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
          "Cannot route category to an inactive department",
          {},
        );
      }

      finalMappedDepartmentId = mappedDepartmentId;
    }

    const updatedCategory = await prisma.category.update({
      where: { id: categoryId },
      data: {
        mappedDepartmentId: finalMappedDepartmentId,
      },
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

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Category routing updated successfully",
      {
        category: {
          id: updatedCategory.id,
          name: updatedCategory.name,
          mappedDepartmentId: updatedCategory.mappedDepartmentId ?? null,
          mappedDepartmentName: updatedCategory.mappedDepartment?.name ?? null,
        },
      },
    );
  } catch (error) {
    console.error("UPDATE CATEGORY ROUTING ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

module.exports = {
  getCategories,
  getCategoryRouting,
  updateCategoryRouting,
};
