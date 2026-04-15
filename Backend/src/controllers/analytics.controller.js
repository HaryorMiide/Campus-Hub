const { StatusCodes } = require("http-status-codes");
const prisma = require("../prisma");
const { sendSuccess, sendError } = require("../utils/response");

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const getStartOfMonth = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
};

const getLastSixMonths = () => {
  const now = new Date();
  const months = [];

  for (let i = 5; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      year: date.getFullYear(),
      month: date.getMonth(),
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: `${MONTH_LABELS[date.getMonth()]} ${String(date.getFullYear()).slice(-2)}`,
    });
  }

  return months;
};

const buildAverageResolutionTimeHours = (incidents) => {
  let totalResolutionHours = 0;
  let resolvedCount = 0;

  for (const incident of incidents) {
    const firstResolvedHistory = incident.statusHistory[0];
    if (!firstResolvedHistory) continue;

    const diffMs =
      new Date(firstResolvedHistory.createdAt).getTime() -
      new Date(incident.createdAt).getTime();

    if (diffMs >= 0) {
      totalResolutionHours += diffMs / (1000 * 60 * 60);
      resolvedCount += 1;
    }
  }

  if (resolvedCount === 0) return 0;
  return Math.round(totalResolutionHours / resolvedCount);
};

const getAdminAnalytics = async (req, res) => {
  try {
    const startOfMonth = getStartOfMonth();
    const lastSixMonths = getLastSixMonths();
    const sixMonthsStart = new Date(
      lastSixMonths[0].year,
      lastSixMonths[0].month,
      1,
      0,
      0,
      0,
      0,
    );

    const [
      totalIncidents,
      resolvedThisMonth,
      resolvedIncidentsWithHistory,
      recentSixMonthsIncidents,
      incidentsByCategoryRaw,
      incidentsByBuildingRaw,
      statusDistributionRaw,
      resolvedForTrend,
    ] = await Promise.all([
      prisma.incident.count(),

      prisma.incident.count({
        where: {
          status: "RESOLVED",
          statusHistory: {
            some: {
              status: "RESOLVED",
              createdAt: {
                gte: startOfMonth,
              },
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

      prisma.incident.findMany({
        where: {
          createdAt: {
            gte: sixMonthsStart,
          },
        },
        select: {
          id: true,
          createdAt: true,
        },
      }),

      prisma.incident.groupBy({
        by: ["categoryId"],
        _count: {
          _all: true,
        },
      }),

      prisma.incident.groupBy({
        by: ["buildingId"],
        _count: {
          _all: true,
        },
      }),

      prisma.incident.groupBy({
        by: ["status"],
        _count: {
          _all: true,
        },
      }),

      prisma.incident.findMany({
        where: {
          createdAt: {
            gte: sixMonthsStart,
          },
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

    const categoryIds = incidentsByCategoryRaw.map((item) => item.categoryId);
    const buildingIds = incidentsByBuildingRaw.map((item) => item.buildingId);

    const [categories, buildings] = await Promise.all([
      prisma.category.findMany({
        where: {
          id: {
            in: categoryIds.length ? categoryIds : ["__none__"],
          },
        },
        select: {
          id: true,
          name: true,
        },
      }),

      prisma.building.findMany({
        where: {
          id: {
            in: buildingIds.length ? buildingIds : ["__none__"],
          },
        },
        select: {
          id: true,
          name: true,
        },
      }),
    ]);

    const categoryMap = new Map(categories.map((item) => [item.id, item.name]));
    const buildingMap = new Map(buildings.map((item) => [item.id, item.name]));

    const avgResolutionTimeHours = buildAverageResolutionTimeHours(
      resolvedIncidentsWithHistory,
    );

    const monthlyTrendsMap = new Map(
      lastSixMonths.map((item) => [item.key, { month: item.label, count: 0 }]),
    );

    for (const incident of recentSixMonthsIncidents) {
      const createdAt = new Date(incident.createdAt);
      const key = `${createdAt.getFullYear()}-${createdAt.getMonth()}`;

      if (monthlyTrendsMap.has(key)) {
        monthlyTrendsMap.get(key).count += 1;
      }
    }

    const resolutionTrendMap = new Map(
      lastSixMonths.map((item) => [
        item.key,
        { month: item.label, totalHours: 0, resolvedCount: 0 },
      ]),
    );

    for (const incident of resolvedForTrend) {
      const firstResolvedHistory = incident.statusHistory[0];
      if (!firstResolvedHistory) continue;

      const createdAt = new Date(incident.createdAt);
      const key = `${createdAt.getFullYear()}-${createdAt.getMonth()}`;

      if (!resolutionTrendMap.has(key)) continue;

      const diffMs =
        new Date(firstResolvedHistory.createdAt).getTime() -
        createdAt.getTime();

      if (diffMs < 0) continue;

      const bucket = resolutionTrendMap.get(key);
      bucket.totalHours += diffMs / (1000 * 60 * 60);
      bucket.resolvedCount += 1;
    }

    const monthlyTrends = Array.from(monthlyTrendsMap.values());

    const resolutionTimeTrend = Array.from(resolutionTrendMap.values()).map(
      (item) => ({
        month: item.month,
        avgHours:
          item.resolvedCount > 0
            ? Math.round(item.totalHours / item.resolvedCount)
            : 0,
      }),
    );

    const incidentsByCategory = incidentsByCategoryRaw
      .map((item) => ({
        name: categoryMap.get(item.categoryId) || "Unknown",
        count: item._count._all,
      }))
      .sort((a, b) => b.count - a.count);

    const incidentsByLocation = incidentsByBuildingRaw
      .map((item) => ({
        name: buildingMap.get(item.buildingId) || "Unknown",
        count: item._count._all,
      }))
      .sort((a, b) => b.count - a.count);

    const statusDistribution = statusDistributionRaw.map((item) => ({
      status: item.status,
      count: item._count._all,
    }));

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Admin analytics fetched successfully",
      {
        summary: {
          totalIncidents,
          resolvedThisMonth,
          avgResolutionTimeHours,
        },
        monthlyTrends,
        incidentsByCategory,
        resolutionTimeTrend,
        incidentsByLocation,
        statusDistribution,
      },
    );
  } catch (error) {
    console.error("GET ADMIN ANALYTICS ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

module.exports = {
  getAdminAnalytics,
};
