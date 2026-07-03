import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST,
  port:   parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_PORT === '465',
  auth:   { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  tls:    { rejectUnauthorized: process.env.NODE_ENV === 'production' },
});

const FROM = process.env.EMAIL_FROM || '"Hill Gate Adventure" <noreply@hillgateadventure.co.za>';

function base(title: string, body: string): string {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8">
<style>
  body{font-family:Inter,sans-serif;background:#F5F0E8;margin:0;padding:20px}
  .card{background:#fff;max-width:560px;margin:0 auto;border-radius:12px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,.1)}
  .hdr{background:#0F1A14;padding:24px 30px}
  .hdr-title{font-size:22px;color:#C8842A;margin:0;letter-spacing:2px;font-family:Georgia,serif}
  .hdr-sub{color:rgba(245,240,232,.4);font-size:10px;margin:4px 0 0;letter-spacing:2px;text-transform:uppercase}
  .body{padding:26px 30px}
  .body h2{color:#0F1A14;font-size:17px;margin:0 0 12px}
  .body p{color:#5A5A5A;font-size:13px;line-height:1.65;margin:0 0 10px}
  .ref{background:#F5F0E8;border:1.5px dashed #C8842A;border-radius:6px;padding:12px 20px;text-align:center;margin:16px 0}
  .ref strong{font-family:monospace;font-size:20px;color:#0F1A14;letter-spacing:3px}
  .row{display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #EEEEE8;font-size:12px}
  .row span:first-child{color:#8A8070}
  .row span:last-child{font-weight:600;color:#0F1A14}
  .btn{display:block;background:#C8842A;color:#fff;text-decoration:none;padding:12px 24px;border-radius:6px;text-align:center;font-weight:600;margin:16px 0;font-size:13px}
  .ftr{background:#0F1A14;padding:16px 30px;text-align:center}
  .ftr p{color:rgba(245,240,232,.3);font-size:10px;margin:0}
</style></head><body>
<div class="card">
  <div class="hdr">
    <p class="hdr-title">HILL GATE ADVENTURE</p>
    <p class="hdr-sub">Adventure Energy + Memories</p>
  </div>
  <div class="body"><h2>${title}</h2>${body}</div>
  <div class="ftr"><p>Hill Gate Adventure (Pty) Ltd · R103 Midlands Road, KZN 3200 · info@hillgateadventure.co.za</p></div>
</div></body></html>`;
}

export const emailService = {
  async sendVerificationEmail(email: string, firstName: string, token: string) {
    const url = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;
    await transporter.sendMail({
      from: FROM, to: email,
      subject: 'Verify your Hill Gate Adventure account',
      html: base('Verify Your Email', `
        <p>Hi ${firstName},</p>
        <p>Thanks for signing up! Click below to verify your email address and activate your account.</p>
        <a href="${url}" class="btn">Verify Email Address</a>
        <p style="font-size:11px;color:#8A8070">This link expires in 24 hours. If you didn't create an account, ignore this email.</p>
      `),
    });
  },

  async sendPasswordResetEmail(email: string, firstName: string, token: string) {
    const url = `${process.env.FRONTEND_URL}/auth/reset-password?token=${token}`;
    await transporter.sendMail({
      from: FROM, to: email,
      subject: 'Reset your Hill Gate Adventure password',
      html: base('Password Reset Request', `
        <p>Hi ${firstName},</p>
        <p>We received a request to reset your password. Click below — this link expires in 1 hour.</p>
        <a href="${url}" class="btn">Reset Password</a>
        <p style="font-size:11px;color:#8A8070">If you didn't request this, you can safely ignore this email. Your password won't change.</p>
      `),
    });
  },

  async sendBookingConfirmation(email: string, data: {
    ref: string; guestName: string; activity: string;
    date: string; startTime: string; guests: number; total: number;
  }) {
    await transporter.sendMail({
      from: FROM, to: email,
      subject: `Booking Confirmed — ${data.ref}`,
      html: base('Your Booking is Confirmed! 🎉', `
        <p>Hi ${data.guestName},</p>
        <p>Your adventure is booked and ready. Here are your details:</p>
        <div class="ref"><strong>${data.ref}</strong></div>
        <div class="row"><span>Activity</span><span>${data.activity}</span></div>
        <div class="row"><span>Date</span><span>${new Date(data.date).toDateString()}</span></div>
        <div class="row"><span>Time</span><span>${data.startTime}</span></div>
        <div class="row"><span>Guests</span><span>${data.guests}</span></div>
        <div class="row"><span>Total Paid</span><span>R ${data.total.toFixed(2)}</span></div>
        <p style="margin-top:16px;font-size:12px;color:#8A8070">Please arrive 15 minutes early and present your booking reference at the gate. All safety equipment is provided.</p>
      `),
    });
  },

  async sendPaymentConfirmation(email: string, data: { ref: string; amount: number; guestName: string }) {
    await transporter.sendMail({
      from: FROM, to: email,
      subject: `Payment Received — R${data.amount.toFixed(2)}`,
      html: base('Payment Confirmed', `
        <p>Hi ${data.guestName},</p>
        <p>We've received your payment of <strong>R ${data.amount.toFixed(2)}</strong> for booking <strong>${data.ref}</strong>.</p>
        <p>Your booking is now fully confirmed. We look forward to seeing you!</p>
      `),
    });
  },

  async sendCancellationEmail(email: string, data: { ref: string; guestName: string; fullRefund: boolean }) {
    await transporter.sendMail({
      from: FROM, to: email,
      subject: `Booking Cancelled — ${data.ref}`,
      html: base('Booking Cancelled', `
        <p>Hi ${data.guestName},</p>
        <p>Your booking <strong>${data.ref}</strong> has been successfully cancelled.</p>
        <p>${data.fullRefund
          ? 'A <strong>full refund</strong> will be processed to your original payment method within 3–5 business days.'
          : 'As this cancellation is within 48 hours of your session, a <strong>50% refund</strong> will be processed within 3–5 business days.'
        }</p>
        <p>We hope to welcome you back at Hill Gate Adventure soon.</p>
      `),
    });
  },
};
