const prisma = require("../prisma");

const createNotification = async ({
  recipientId,
  title,
  message,
  type = "INFO",
  link = null,
}) => {
  if (!recipientId || !title || !message) return null;

  return prisma.notification.create({
    data: {
      recipientId,
      title,
      message,
      type,
      link,
    },
  });
};

const createNotificationsForUsers = async ({
  recipientIds,
  title,
  message,
  type = "INFO",
  link = null,
}) => {
  const uniqueRecipientIds = [...new Set((recipientIds || []).filter(Boolean))];

  if (!uniqueRecipientIds.length || !title || !message) return [];

  await prisma.notification.createMany({
    data: uniqueRecipientIds.map((recipientId) => ({
      recipientId,
      title,
      message,
      type,
      link,
    })),
  });

  return true;
};

module.exports = {
  createNotification,
  createNotificationsForUsers,
};
