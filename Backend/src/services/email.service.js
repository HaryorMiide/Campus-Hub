const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

const sendStaffOnboardingEmail = async ({
  to,
  fullName,
  accessCode,
  expiresAt,
  onboardingLink,
}) => {
  const formattedExpiry = new Date(expiresAt).toLocaleString();

  const subject = "Set up your Campus Hub staff account";

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111827;">
      <h2 style="margin-bottom: 12px;">Welcome to Campus Hub</h2>
      <p>Hello ${fullName},</p>
      <p>Your staff account has been created.</p>
      <p>Click the button below to set up your password:</p>

      <p style="margin: 24px 0;">
        <a
          href="${onboardingLink}"
          style="
            display: inline-block;
            padding: 12px 20px;
            background: #b91c1c;
            color: #ffffff;
            text-decoration: none;
            border-radius: 8px;
            font-weight: 600;
          "
        >
          Set Up Your Password
        </a>
      </p>

      <p>If the button does not work, you can use this access code manually:</p>
      <p><strong>${accessCode}</strong></p>

      <p>This setup link and code expire on: <strong>${formattedExpiry}</strong></p>

      <p style="margin-top: 20px;">
        If you were not expecting this email, please contact the administrator.
      </p>
    </div>
  `;

  const text = `
Welcome to Campus Hub

Hello ${fullName},

Your staff account has been created.

Set up your password here:
${onboardingLink}

If the link does not work, use this access code manually:
${accessCode}

This setup link and code expire on: ${formattedExpiry}

If you were not expecting this email, please contact the administrator.
  `;

  const { data, error } = await resend.emails.send({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    html,
    text,
  });

  if (error) {
    throw new Error(error.message || "Failed to send onboarding email");
  }

  return data;
};

const sendIncidentCreatedNotificationEmail = async ({
  to,
  incidentTitle,
  incidentDescription,
  categoryName,
  buildingName,
  buildingCode,
  locationDetail,
  reportedByName,
  routedDepartmentName,
  createdAt,
}) => {
  const subject = `New Campus Hub incident: ${incidentTitle}`;

  const formattedDate = new Date(createdAt).toLocaleString("en-GB", {
    timeZone: "Europe/London",
  });

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111827;">
      <h2 style="margin-bottom: 12px;">New Incident Reported</h2>
      <p>A new incident has been reported in Campus Hub.</p>

      <p><strong>Title:</strong> ${incidentTitle}</p>
      <p><strong>Description:</strong> ${incidentDescription}</p>
      <p><strong>Category:</strong> ${categoryName}</p>
      <p><strong>Building:</strong> ${buildingName}${buildingCode ? ` (${buildingCode})` : ""}</p>
      <p><strong>Location detail:</strong> ${locationDetail}</p>
      <p><strong>Reported by:</strong> ${reportedByName}</p>
      <p><strong>Routed department:</strong> ${routedDepartmentName || "Not assigned"}</p>
      <p><strong>Created at:</strong> ${formattedDate}</p>

      <p style="margin-top: 20px;">
        Please log in to Campus Hub to review and take action.
      </p>
    </div>
  `;

  const text = `
New Incident Reported

A new incident has been reported in Campus Hub.

Title: ${incidentTitle}
Description: ${incidentDescription}
Category: ${categoryName}
Building: ${buildingName}${buildingCode ? ` (${buildingCode})` : ""}
Location detail: ${locationDetail}
Reported by: ${reportedByName}
Routed department: ${routedDepartmentName || "Not assigned"}
Created at: ${formattedDate}

Please log in to Campus Hub to review and take action.
  `;

  const { data, error } = await resend.emails.send({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    html,
    text,
  });

  if (error) {
    throw new Error(
      error.message || "Failed to send incident notification email",
    );
  }

  return data;
};

const sendIncidentResolvedEmail = async ({
  to,
  studentName,
  incidentTitle,
  buildingName,
  buildingCode,
  locationDetail,
  resolvedAt,
  note,
}) => {
  const subject = `Your Campus Hub incident has been resolved`;

  const formattedDate = new Date(resolvedAt).toLocaleString("en-GB", {
    timeZone: "Europe/London",
  });

  const optionalNoteHtml = note
    ? `<p><strong>Update note:</strong> ${note}</p>`
    : "";

  const optionalNoteText = note ? `Update note: ${note}` : "";

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111827;">
      <h2 style="margin-bottom: 12px;">Incident Resolved</h2>
      <p>Hello ${studentName || "Student"},</p>
      <p>Your reported incident has been marked as <strong>RESOLVED</strong>.</p>

      <p><strong>Title:</strong> ${incidentTitle}</p>
      <p><strong>Building:</strong> ${buildingName}${buildingCode ? ` (${buildingCode})` : ""}</p>
      <p><strong>Location detail:</strong> ${locationDetail}</p>
      <p><strong>Resolved at:</strong> ${formattedDate}</p>
      ${optionalNoteHtml}

      <p style="margin-top: 20px;">
        Please log in to Campus Hub to review the latest update.
      </p>
    </div>
  `;

  const text = `
Incident Resolved

Hello ${studentName || "Student"},

Your reported incident has been marked as RESOLVED.

Title: ${incidentTitle}
Building: ${buildingName}${buildingCode ? ` (${buildingCode})` : ""}
Location detail: ${locationDetail}
Resolved at: ${formattedDate}
${optionalNoteText}

Please log in to Campus Hub to review the latest update.
  `;

  const { data, error } = await resend.emails.send({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    html,
    text,
  });

  if (error) {
    throw new Error(error.message || "Failed to send incident resolved email");
  }

  return data;
};

module.exports = {
  sendStaffOnboardingEmail,
  sendIncidentCreatedNotificationEmail,
  sendIncidentResolvedEmail,
};
