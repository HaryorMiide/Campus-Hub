const { StatusCodes } = require("http-status-codes");
const prisma = require("../prisma");
const { sendSuccess, sendError } = require("../utils/response");

const normalizeOptionalText = (value) => {
  if (value === undefined || value === null) return null;
  const clean = String(value).trim();
  return clean ? clean : null;
};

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

const createBuilding = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const code = normalizeOptionalText(req.body.code)?.toUpperCase() ?? null;
    const description = normalizeOptionalText(req.body.description);

    if (!name) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Building name is required",
        {},
      );
    }

    if (!code) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Building code is required",
        {},
      );
    }

    const existingByName = await prisma.building.findUnique({
      where: { name },
      select: { id: true },
    });

    if (existingByName) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "A building with this name already exists",
        {},
      );
    }

    const existingByCode = await prisma.building.findUnique({
      where: { code },
      select: { id: true },
    });

    if (existingByCode) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "A building with this code already exists",
        {},
      );
    }

    const building = await prisma.building.create({
      data: {
        name,
        code,
        description,
        isActive: true,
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
            incidents: true,
            maintenances: true,
          },
        },
      },
    });

    return sendSuccess(
      res,
      StatusCodes.CREATED,
      "Building created successfully",
      {
        building: formatBuilding(building),
      },
    );
  } catch (error) {
    console.error("CREATE BUILDING ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const getBuildings = async (req, res) => {
  try {
    const includeInactive =
      String(req.query.includeInactive || "").toLowerCase() === "true";

    const buildings = await prisma.building.findMany({
      where: includeInactive ? {} : { isActive: true },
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
            incidents: true,
            maintenances: true,
          },
        },
      },
    });

    return sendSuccess(res, StatusCodes.OK, "Buildings fetched successfully", {
      buildings: buildings.map(formatBuilding),
    });
  } catch (error) {
    console.error("GET BUILDINGS ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const getBuildingById = async (req, res) => {
  try {
    const { id } = req.params;

    const building = await prisma.building.findUnique({
      where: { id },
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
            incidents: true,
            maintenances: true,
          },
        },
      },
    });

    if (!building) {
      return sendError(res, StatusCodes.NOT_FOUND, "Building not found", {});
    }

    return sendSuccess(res, StatusCodes.OK, "Building fetched successfully", {
      building: formatBuilding(building),
    });
  } catch (error) {
    console.error("GET BUILDING BY ID ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const updateBuilding = async (req, res) => {
  try {
    const { id } = req.params;

    const existingBuilding = await prisma.building.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        code: true,
        description: true,
      },
    });

    if (!existingBuilding) {
      return sendError(res, StatusCodes.NOT_FOUND, "Building not found", {});
    }

    const name =
      req.body.name !== undefined
        ? String(req.body.name).trim()
        : existingBuilding.name;

    const code =
      req.body.code !== undefined
        ? (normalizeOptionalText(req.body.code)?.toUpperCase() ?? null)
        : existingBuilding.code;

    const description =
      req.body.description !== undefined
        ? normalizeOptionalText(req.body.description)
        : existingBuilding.description;

    if (!name) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Building name is required",
        {},
      );
    }

    if (!code) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Building code is required",
        {},
      );
    }

    const duplicateName = await prisma.building.findFirst({
      where: {
        name,
        NOT: { id },
      },
      select: { id: true },
    });

    if (duplicateName) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Another building with this name already exists",
        {},
      );
    }

    const duplicateCode = await prisma.building.findFirst({
      where: {
        code,
        NOT: { id },
      },
      select: { id: true },
    });

    if (duplicateCode) {
      return sendError(
        res,
        StatusCodes.BAD_REQUEST,
        "Another building with this code already exists",
        {},
      );
    }

    const building = await prisma.building.update({
      where: { id },
      data: {
        name,
        code,
        description,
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
            incidents: true,
            maintenances: true,
          },
        },
      },
    });

    return sendSuccess(res, StatusCodes.OK, "Building updated successfully", {
      building: formatBuilding(building),
    });
  } catch (error) {
    console.error("UPDATE BUILDING ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const toggleBuildingActive = async (req, res) => {
  try {
    const { id } = req.params;

    const existingBuilding = await prisma.building.findUnique({
      where: { id },
      select: {
        id: true,
        isActive: true,
      },
    });

    if (!existingBuilding) {
      return sendError(res, StatusCodes.NOT_FOUND, "Building not found", {});
    }

    const building = await prisma.building.update({
      where: { id },
      data: {
        isActive: !existingBuilding.isActive,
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
            incidents: true,
            maintenances: true,
          },
        },
      },
    });

    return sendSuccess(
      res,
      StatusCodes.OK,
      `Building ${building.isActive ? "activated" : "deactivated"} successfully`,
      {
        building: formatBuilding(building),
      },
    );
  } catch (error) {
    console.error("TOGGLE BUILDING ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

module.exports = {
  createBuilding,
  getBuildings,
  getBuildingById,
  updateBuilding,
  toggleBuildingActive,
};
