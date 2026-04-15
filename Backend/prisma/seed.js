const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();

async function main() {
  // 1) Departments
  const departments = [
    {
      name: "Facilities",
      notificationEmail: "facilities@usw.ac.uk",
      isActive: true,
    },
    {
      name: "Security",
      notificationEmail: "security@usw.ac.uk",
      isActive: true,
    },
    {
      name: "ICT",
      notificationEmail: "ict@usw.ac.uk",
      isActive: true,
    },
  ];

  for (const department of departments) {
    await prisma.department.upsert({
      where: { name: department.name },
      update: {
        notificationEmail: department.notificationEmail,
        isActive: department.isActive,
      },
      create: department,
    });
  }

  const facilities = await prisma.department.findUnique({
    where: { name: "Facilities" },
  });

  const security = await prisma.department.findUnique({
    where: { name: "Security" },
  });

  const ict = await prisma.department.findUnique({
    where: { name: "ICT" },
  });

  // 2) Categories with routing
  const categories = [
    { name: "Electrical", mappedDepartmentId: facilities.id },
    { name: "Plumbing", mappedDepartmentId: facilities.id },
    { name: "HVAC", mappedDepartmentId: facilities.id },
    { name: "Structural", mappedDepartmentId: facilities.id },
    { name: "Safety", mappedDepartmentId: security.id },
    { name: "Other", mappedDepartmentId: ict.id },
  ];

  for (const category of categories) {
    await prisma.category.upsert({
      where: { name: category.name },
      update: {
        mappedDepartmentId: category.mappedDepartmentId,
      },
      create: category,
    });
  }

  const electrical = await prisma.category.findUnique({
    where: { name: "Electrical" },
  });

  const plumbing = await prisma.category.findUnique({
    where: { name: "Plumbing" },
  });

  // 3) Buildings
  const buildings = [
    {
      name: "Hostel A",
      code: "HST-A",
      description: "Student accommodation block A",
    },
    {
      name: "Hostel B",
      code: "HST-B",
      description: "Student accommodation block B",
    },
    {
      name: "Library",
      code: "LIB",
      description: "Main campus library",
    },
    {
      name: "Admin Building",
      code: "ADM",
      description: "Administrative offices and reception",
    },
  ];

  for (const building of buildings) {
    await prisma.building.upsert({
      where: { name: building.name },
      update: {
        code: building.code,
        description: building.description,
      },
      create: building,
    });
  }

  const hostelA = await prisma.building.findUnique({
    where: { name: "Hostel A" },
  });

  const hostelB = await prisma.building.findUnique({
    where: { name: "Hostel B" },
  });

  // 4) Password hashes
  const adminPasswordHash = await bcrypt.hash("Admin123!", 10);
  const studentPasswordHash = await bcrypt.hash("Password123!", 10);
  const staffPasswordHash = await bcrypt.hash("Staff123!", 10);

  // 5) Bootstrap admin
  const admin = await prisma.user.upsert({
    where: { email: "admin@usw.ac.uk" },
    update: {
      name: "Admin User",
      role: "ADMIN",
      passwordHash: adminPasswordHash,
      isActive: true,
      mustSetPassword: false,
      departmentId: null,
      staffAccessCodeHash: null,
      accessCodeExpiresAt: null,
    },
    create: {
      name: "Admin User",
      email: "admin@usw.ac.uk",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
      isActive: true,
      mustSetPassword: false,
    },
  });

  // 6) Demo student
  const student = await prisma.user.upsert({
    where: { email: "123456@students.usw.ac.uk" },
    update: {
      name: "Demo Student",
      passwordHash: studentPasswordHash,
      role: "STUDENT",
      isActive: true,
      mustSetPassword: false,
      departmentId: null,
      staffAccessCodeHash: null,
      accessCodeExpiresAt: null,
    },
    create: {
      name: "Demo Student",
      email: "123456@students.usw.ac.uk",
      passwordHash: studentPasswordHash,
      role: "STUDENT",
      isActive: true,
      mustSetPassword: false,
    },
  });

  // 7) Sample supervisor
  const supervisor = await prisma.user.upsert({
    where: { email: "supervisor.facilities@usw.ac.uk" },
    update: {
      name: "Facilities Supervisor",
      passwordHash: staffPasswordHash,
      role: "SUPERVISOR",
      departmentId: facilities.id,
      isActive: true,
      mustSetPassword: false,
      staffAccessCodeHash: null,
      accessCodeExpiresAt: null,
    },
    create: {
      name: "Facilities Supervisor",
      email: "supervisor.facilities@usw.ac.uk",
      passwordHash: staffPasswordHash,
      role: "SUPERVISOR",
      departmentId: facilities.id,
      isActive: true,
      mustSetPassword: false,
    },
  });

  // 8) Sample technician
  const technician = await prisma.user.upsert({
    where: { email: "technician.facilities@usw.ac.uk" },
    update: {
      name: "Facilities Technician",
      passwordHash: staffPasswordHash,
      role: "TECHNICIAN",
      departmentId: facilities.id,
      isActive: true,
      mustSetPassword: false,
      staffAccessCodeHash: null,
      accessCodeExpiresAt: null,
    },
    create: {
      name: "Facilities Technician",
      email: "technician.facilities@usw.ac.uk",
      passwordHash: staffPasswordHash,
      role: "TECHNICIAN",
      departmentId: facilities.id,
      isActive: true,
      mustSetPassword: false,
    },
  });

  // 9) Demo incidents with routed department snapshot
  const incident1 = await prisma.incident.create({
    data: {
      title: "Broken light in hallway",
      description:
        "The light near the stairwell is flickering and sometimes goes off.",
      locationDetail: "2nd floor, near B-204 stairwell",
      buildingId: hostelB.id,
      categoryId: electrical.id,
      routedDepartmentId: facilities.id,
      reportedById: student.id,
      assignedToId: technician.id,
      status: "PENDING",
      statusHistory: {
        create: [
          {
            status: "PENDING",
            note: "Incident submitted",
            changedById: student.id,
          },
        ],
      },
    },
  });

  const incident2 = await prisma.incident.create({
    data: {
      title: "Water leakage under sink",
      description: "Water is leaking under the sink and the floor is wet.",
      locationDetail: "Room 12",
      buildingId: hostelA.id,
      categoryId: plumbing.id,
      routedDepartmentId: facilities.id,
      reportedById: student.id,
      assignedToId: technician.id,
      status: "IN_PROGRESS",
      statusHistory: {
        create: [
          {
            status: "PENDING",
            note: "Incident submitted",
            changedById: student.id,
          },
          {
            status: "IN_PROGRESS",
            note: "Marked in progress (demo)",
            changedById: supervisor.id,
          },
        ],
      },
    },
  });

  console.log("Seed complete:");
  console.log({
    admin: admin.email,
    student: student.email,
    supervisor: supervisor.email,
    technician: technician.email,
    departments: [facilities.name, security.name, ict.name],
    incident1: incident1.id,
    incident2: incident2.id,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
