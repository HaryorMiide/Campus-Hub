const { StatusCodes } = require("http-status-codes");
const prisma = require("../prisma");
const { sendSuccess, sendError } = require("../utils/response");

const formatNotification = (notification) => ({
  id: notification.id,
  title: notification.title,
  message: notification.message,
  type: notification.type,
  read: notification.read,
  link: notification.link,
  createdAt: notification.createdAt,
  updatedAt: notification.updatedAt,
});

const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = Number(req.query.limit) || 20;

    const notifications = await prisma.notification.findMany({
      where: {
        recipientId: userId,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: limit,
      select: {
        id: true,
        title: true,
        message: true,
        type: true,
        read: true,
        link: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Notifications fetched successfully",
      {
        notifications: notifications.map(formatNotification),
      },
    );
  } catch (error) {
    console.error("GET NOTIFICATIONS ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const getUnreadNotificationsCount = async (req, res) => {
  try {
    const userId = req.user.id;

    const unreadCount = await prisma.notification.count({
      where: {
        recipientId: userId,
        read: false,
      },
    });

    return sendSuccess(
      res,
      StatusCodes.OK,
      "Unread notifications count fetched successfully",
      {
        unreadCount,
      },
    );
  } catch (error) {
    console.error("GET UNREAD NOTIFICATIONS COUNT ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const markNotificationAsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const existingNotification = await prisma.notification.findFirst({
      where: {
        id,
        recipientId: userId,
      },
      select: {
        id: true,
      },
    });

    if (!existingNotification) {
      return sendError(
        res,
        StatusCodes.NOT_FOUND,
        "Notification not found",
        {},
      );
    }

    const notification = await prisma.notification.update({
      where: { id },
      data: {
        read: true,
      },
      select: {
        id: true,
        title: true,
        message: true,
        type: true,
        read: true,
        link: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return sendSuccess(res, StatusCodes.OK, "Notification marked as read", {
      notification: formatNotification(notification),
    });
  } catch (error) {
    console.error("MARK NOTIFICATION AS READ ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

const markAllNotificationsAsRead = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await prisma.notification.updateMany({
      where: {
        recipientId: userId,
        read: false,
      },
      data: {
        read: true,
      },
    });

    return sendSuccess(
      res,
      StatusCodes.OK,
      "All notifications marked as read",
      {
        updatedCount: result.count,
      },
    );
  } catch (error) {
    console.error("MARK ALL NOTIFICATIONS AS READ ERROR:", error);
    return sendError(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      {},
    );
  }
};

module.exports = {
  getNotifications,
  getUnreadNotificationsCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
};
