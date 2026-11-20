const resend = require("../../config/resend");

async function confirmDeleteAccountMail({ email, confirmUrl }) {
  const { data, error } = await resend.emails.send({
    from: "Now Showing <no-reply@nowshowing.ng>",
    to: [email],
    subject: "Confirm your account deletion request",
    html: `
      <p>Hello,</p>
      <p>We received a request to delete your NowShowing account. If you made this request, click the link below to confirm:</p>
      <p><a href="${confirmUrl}">${confirmUrl}</a></p>
      <p>This link is valid for 30 minutes. If you did not request this, you can safely ignore this email — your account will not be affected.</p>
    `,
  });

  if (error) {
    console.error("Resend email error:", error);
  }

  return { data, error };
}

module.exports = confirmDeleteAccountMail;
