import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Queue } from 'bull';
import { PrismaService } from '../prisma/prisma.service';
import { MicroWeatherResult } from '../weather/micro-weather.engine';

export interface AlertResult {
  ruleName: string;
  severity: string;
  message: string;
  triggered: boolean;
}

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);

  constructor(
    private prisma: PrismaService,
    @InjectQueue('alerts') private alertsQueue: Queue,
  ) {}

  /**
   * Evaluate all farming rules against current weather data
   */
  evaluateRules(weather: MicroWeatherResult): AlertResult[] {
    const results: AlertResult[] = [];
    const c = weather.current;

    // ── Rule 1: Heavy Rain ────────────────────────────────────────────
    if (c.precipitation_probability > 80) {
      results.push({
        ruleName: 'heavy_rain',
        severity: 'HIGH',
        triggered: true,
        message: `Heavy rainfall alert! Rain probability is ${c.precipitation_probability}% at your farm. Protect crops and avoid field work.`,
      });
    }

    // ── Rule 2: Heat Stress ───────────────────────────────────────────
    if (c.temperature_2m > 35) {
      results.push({
        ruleName: 'heat_stress',
        severity: 'HIGH',
        triggered: true,
        message: `Heat stress alert! Temperature is ${c.temperature_2m}°C. Increase irrigation and provide shade for sensitive crops.`,
      });
    }

    // ── Rule 3: Fungus Risk ───────────────────────────────────────────
    if (c.relative_humidity_2m > 85 && c.precipitation_probability > 40) {
      results.push({
        ruleName: 'fungus_risk',
        severity: 'MEDIUM',
        triggered: true,
        message: `Fungal disease risk! Humidity is ${c.relative_humidity_2m}% with ${c.precipitation_probability}% rain probability. Apply preventive fungicide if needed.`,
      });
    }

    // ── Rule 4: Drought Warning ───────────────────────────────────────
    if (weather.droughtDays > 5) {
      results.push({
        ruleName: 'drought_warning',
        severity: 'CRITICAL',
        triggered: true,
        message: `Drought warning! No significant rainfall for ${weather.droughtDays} consecutive days. Begin drought management protocols and increase irrigation.`,
      });
    }

    // ── Rule 5: Crop Damage Wind ──────────────────────────────────────
    if (c.wind_speed_10m > 40) {
      results.push({
        ruleName: 'crop_damage_wind',
        severity: 'HIGH',
        triggered: true,
        message: `Strong wind alert! Wind speed is ${c.wind_speed_10m} km/h. Risk of physical crop damage — secure stakes and supports.`,
      });
    }

    // ── Rule 6: Frost Risk ────────────────────────────────────────────
    if (c.temperature_2m < 5) {
      results.push({
        ruleName: 'frost_risk',
        severity: 'CRITICAL',
        triggered: true,
        message: `Frost risk! Temperature dropped to ${c.temperature_2m}°C. Cover sensitive crops immediately to prevent frost damage.`,
      });
    }

    return results;
  }

  /**
   * Cron job: runs every 10 minutes to check all farms
   */
  @Cron('*/10 * * * *')
  async scheduleAlertChecks() {
    this.logger.log('⏰ Scheduling alert checks for all farms...');

    const farms = await this.prisma.farmLocation.findMany({
      include: { user: { select: { id: true, email: true } } },
    });

    for (const farm of farms) {
      await this.alertsQueue.add(
        'check-farm-alerts',
        { farmId: farm.id, userId: farm.userId, userEmail: farm.user.email },
        { removeOnComplete: true, removeOnFail: false, attempts: 3 },
      );
    }

    this.logger.log(`📬 Queued alert checks for ${farms.length} farms`);
  }

  async getAlerts(userId: string, limit = 50) {
    return this.prisma.alertLog.findMany({
      where: { userId },
      include: {
        farm: { select: { name: true, lat: true, lng: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async getAlertsByFarm(farmId: string, userId: string, limit = 20) {
    return this.prisma.alertLog.findMany({
      where: { farmId, userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async saveAlertLog(
    farmId: string,
    userId: string,
    alert: AlertResult,
    weatherSnapshot: any,
  ) {
    return this.prisma.alertLog.create({
      data: {
        farmId,
        userId,
        ruleName: alert.ruleName,
        severity: alert.severity,
        message: alert.message,
        weatherSnapshot,
        notified: false,
      },
    });
  }
}
