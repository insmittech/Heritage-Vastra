import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

let cachedTransporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    return null;
  }
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT ?? 587,
      secure: (env.SMTP_PORT ?? 587) === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }
  return cachedTransporter;
}

export async function sendTransactionalEmail(message: EmailMessage): Promise<{
  delivered: boolean;
  mode: 'smtp' | 'dev_log';
}> {
  const transporter = getTransporter();
  if (!transporter) {
    if (env.NODE_ENV !== 'test') {
      console.info(`[Email Dev Log] To: ${message.to} | Subject: ${message.subject}`);
    }
    return { delivered: true, mode: 'dev_log' };
  }

  await transporter.sendMail({
    from: env.SMTP_FROM,
    to: message.to,
    subject: message.subject,
    text: message.text,
    html: message.html,
  });
  return { delivered: true, mode: 'smtp' };
}
