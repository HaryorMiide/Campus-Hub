const { StatusCodes } = require("http-status-codes");
const prisma = require("../prisma");
const { sendSuccess, sendError } = require("../utils/response");

// Get all students (Admin view)
const getStudents = async (req, res) => {
  try {
    const students = await prisma.user.findMany({
      where: {
        role: "STUDENT",
        studentId: {
          not: null,
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        name: true,
        email: true,
        studentId: true,
        createdAt: true,
        _count: {
          select: {
            incidentsReported: true,
          },
        },
      },
    });

    const formatted = students.map((student) => ({
      id: student.id,
      fullName: student.name,
      email: student.email,
      studentId: student.studentId,
      reportsCount: student._count.incidentsReported,
      joinedAt: student.createdAt,
    }));

    return res.status(StatusCodes.OK).json(formatted);
  } catch (error) {
    console.error("GET STUDENTS ERROR:", error);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      message: "Something went wrong",
    });
  }
};

// Get single student details
const getStudentById = async (req, res) => {
  try {
    const { id } = req.params;

    const student = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        studentId: true,
        createdAt: true,
        incidentsReported: {
          orderBy: {
            createdAt: "desc",
          },
          select: {
            id: true,
            title: true,
            status: true,
            createdAt: true,
          },
        },
      },
    });

    if (!student || !student.studentId) {
      return sendError(res, StatusCodes.NOT_FOUND, "Student not found", {});
    }

    return sendSuccess(res, StatusCodes.OK, "Student fetched successfully", {
      student: {
        id: student.id,
        fullName: student.name,
        email: student.email,
        studentId: student.studentId,
        joinedAt: student.createdAt,
        incidents: student.incidentsReported,
      },
    });
  } catch (error) {
    console.error("GET STUDENT BY ID ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

module.exports = {
  getStudents,
  getStudentById,
};
