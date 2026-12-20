
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendPasswordResetEmail(
  email: string,
  resetUrl: string
) {
  await transporter.sendMail({
    from: `"Clinic Portal" <${process.env.SMTP_USER}>`,
    to: email,
    subject: "Reset Your Clinic Portal Password",
    text: `You requested a password reset. Open this link to reset your password: ${resetUrl}. This link expires in 30 minutes.`,
    html: `
      <h2>Password Reset Request</h2>
      <p>We received a request to reset your Clinic Portal password.</p>
      <p>
        <a href="${resetUrl}">Reset Password</a>
      </p>
      <p>This link expires in 30 minutes.</p>
      <p>If you did not request this, please ignore this email.</p>
    `,
  });
}
