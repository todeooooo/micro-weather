import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { AlertsService } from './alerts.service';
import { WeatherService } from '../weather/weather.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

interface AlertJobData {
  farmId: string;
  userId: string;
  userEmail: string;
}

@Processor('alerts')
export class AlertsProcessor {
  private readonly logger = new Logger(AlertsProcessor.name);

  constructor(
    private alertsService: AlertsService,
    private weatherService: WeatherService,
    private notificationsService: NotificationsService,
    private prisma: PrismaService,
  ) {}

  @Process('check-farm-alerts')
  async handleAlertCheck(job: Job<AlertJobData>) {
    const { farmId, userId, userEmail } = job.data;
    this.logger.log(`🔍 Checking alerts for farm ${farmId}`);

    try {
      // Get current weather
      const weather = await this.weatherService.getWeatherForFarmInternal(farmId);
      if (!weather) {
        this.logger.warn(`No weather data for farm ${farmId}`);
        return;
      }

      // Evaluate rules
      const triggered = this.alertsService.evaluateRules(weather);

      if (triggered.length === 0) {
        this.logger.log(`✅ Farm ${farmId}: No alerts triggered`);
        return;
      }

      this.logger.log(
        `⚠️  Farm ${farmId}: ${triggered.length} alert(s) triggered: ${triggered.map((a) => a.ruleName).join(', ')}`,
      );

      // Get farm name for notifications
      const farm = await this.prisma.farmLocation.findUnique({
        where: { id: farmId },
        select: { name: true },
      });

      // Save alert logs + send notifications
      for (const alert of triggered) {
        await this.alertsService.saveAlertLog(farmId, userId, alert, weather.current);

        // Send email notification
        try {
          await this.notificationsService.sendEmailAlert(userEmail, {
            farmName: farm?.name || 'Your Farm',
            alertMessage: alert.message,
            severity: alert.severity,
            ruleName: alert.ruleName,
          });
        } catch (err) {
          this.logger.error(`Email notification failed: ${err.message}`);
        }

        // Send web push notification
        try {
          const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { pushSubscription: true },
          });

          if (user?.pushSubscription) {
            await this.notificationsService.sendPushAlert(
              user.pushSubscription as any,
              {
                title: `🚨 Farm Alert: ${alert.ruleName.replace('_', ' ').toUpperCase()}`,
                body: alert.message,
                severity: alert.severity,
              },
            );
          }
        } catch (err) {
          this.logger.error(`Push notification failed: ${err.message}`);
        }
      }

      // Mark as notified
      await this.prisma.alertLog.updateMany({
        where: { farmId, userId, notified: false },
        data: { notified: true },
      });
    } catch (err) {
      this.logger.error(`Alert check failed for farm ${farmId}: ${err.message}`);
      throw err;
    }
  }
}
