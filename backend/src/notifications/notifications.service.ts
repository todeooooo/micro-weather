import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import * as webpush from 'web-push';

export interface EmailAlertPayload {
  farmName: string;
  alertMessage: string;
  severity: string;
  ruleName: string;
}

export interface PushAlertPayload {
  title: string;
  body: string;
  severity: string;
}

@Injectable()
export class NotificationsService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsService.name);
  private transporter: nodemailer.Transporter;

  async onModuleInit() {
    // Setup Nodemailer with MailHog
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'mailhog',
      port: parseInt(process.env.SMTP_PORT || '1025'),
      secure: false,
      ignoreTLS: true,
    });

    // Setup Web Push VAPID keys
    let vapidPublic = process.env.VAPID_PUBLIC_KEY;
    let vapidPrivate = process.env.VAPID_PRIVATE_KEY;

    if (!vapidPublic || !vapidPrivate) {
      // Auto-generate VAPID keys if not provided
      const keys = webpush.generateVAPIDKeys();
      vapidPublic = keys.publicKey;
      vapidPrivate = keys.privateKey;
      this.logger.warn('⚠️  VAPID keys not set — auto-generated:');
      this.logger.warn(`   VAPID_PUBLIC_KEY=${vapidPublic}`);
      this.logger.warn(`   VAPID_PRIVATE_KEY=${vapidPrivate}`);
      this.logger.warn('   Add these to your .env file for persistent push subscriptions!');
    }

    webpush.setVapidDetails(
      process.env.VAPID_EMAIL || 'mailto:admin@microweather.local',
      vapidPublic,
      vapidPrivate,
    );

    this.logger.log('✉️  Notifications service initialized (SMTP + Web Push)');
  }

  getVapidPublicKey(): string {
    return process.env.VAPID_PUBLIC_KEY || '';
  }

  async sendEmailAlert(to: string, payload: EmailAlertPayload) {
    const severityColor: Record<string, string> = {
      LOW: '#10b981',
      MEDIUM: '#f59e0b',
      HIGH: '#ef4444',
      CRITICAL: '#dc2626',
    };

    const color = severityColor[payload.severity] || '#6b7280';

    const html = `
      <!DOCTYPE html>
      <html>
      <body style="font-family: Arial, sans-serif; background: #0f172a; color: #e2e8f0; padding: 20px;">
        <div style="max-width: 600px; margin: 0 auto; background: #1e293b; border-radius: 12px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #0ea5e9, #6366f1); padding: 24px; text-align: center;">
            <h1 style="margin: 0; color: white; font-size: 24px;">🌤️ Micro Weather Alert</h1>
            <p style="margin: 8px 0 0; color: rgba(255,255,255,0.8);">Farm Alert System</p>
          </div>
          <div style="padding: 24px;">
            <div style="background: ${color}22; border-left: 4px solid ${color}; border-radius: 4px; padding: 16px; margin-bottom: 20px;">
              <span style="background: ${color}; color: white; padding: 2px 10px; border-radius: 20px; font-size: 12px; font-weight: bold;">
                ${payload.severity}
              </span>
              <h2 style="color: ${color}; margin: 8px 0 4px;">${payload.ruleName.replace(/_/g, ' ').toUpperCase()}</h2>
            </div>
            <p style="font-size: 16px; line-height: 1.6; color: #cbd5e1;">
              <strong style="color: #38bdf8;">📍 Farm:</strong> ${payload.farmName}
            </p>
            <p style="font-size: 15px; line-height: 1.6; color: #94a3b8;">
              ${payload.alertMessage}
            </p>
            <hr style="border: none; border-top: 1px solid #334155; margin: 20px 0;" />
            <p style="font-size: 12px; color: #64748b; text-align: center;">
              Micro Weather Alert System · Powered by Open-Meteo
            </p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.transporter.sendMail({
      from: process.env.SMTP_FROM || 'alerts@microweather.local',
      to,
      subject: `🚨 [${payload.severity}] Farm Alert: ${payload.ruleName.replace(/_/g, ' ')} — ${payload.farmName}`,
      html,
    });

    this.logger.log(`Email alert sent to ${to}: ${payload.ruleName}`);
  }

  async sendPushAlert(
    subscription: webpush.PushSubscription,
    payload: PushAlertPayload,
  ) {
    await webpush.sendNotification(
      subscription,
      JSON.stringify({
        title: payload.title,
        body: payload.body,
        icon: '/icon-192.png',
        badge: '/badge-72.png',
        data: { severity: payload.severity, url: '/dashboard' },
      }),
    );

    this.logger.log(`Push notification sent: ${payload.title}`);
  }

  async savePushSubscription(userId: string, subscription: any, prisma: any) {
    await prisma.user.update({
      where: { id: userId },
      data: { pushSubscription: subscription },
    });
  }
}
