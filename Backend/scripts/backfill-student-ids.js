const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const isValidStudentEmail = (email) => {
  return /^[^@]+@students\..+\.ac\.uk$/i.test(String(email).trim());
};

const extractStudentIdFromEmail = (email) => {
  return String(email).trim().toLowerCase().split("@")[0];
};

async function main() {
  const students = await prisma.user.findMany({
    where: {
      role: "STUDENT",
      studentId: null,
    },
    select: {
      id: true,
      email: true,
      name: true,
    },
  });

  console.log(`Found ${students.length} student record(s) with null studentId`);

  for (const student of students) {
    if (!isValidStudentEmail(student.email)) {
      console.log(
        `Skipping invalid student email: ${student.email} (${student.name})`,
      );
      continue;
    }

    const studentId = extractStudentIdFromEmail(student.email);

    await prisma.user.update({
      where: { id: student.id },
      data: { studentId },
    });

    console.log(`Updated ${student.email} -> ${studentId}`);
  }

  console.log("Backfill complete");
}

main()
  .catch((error) => {
    console.error("BACKFILL ERROR:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
