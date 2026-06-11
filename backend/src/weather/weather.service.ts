import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MicroWeatherEngine } from './micro-weather.engine';
import Redis from 'ioredis';

let redisClient: Redis | null = null;

function getRedis(): Redis {
  if (!redisClient) {
    redisClient = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      lazyConnect: true,
      maxRetriesPerRequest: 3,
    });
    redisClient.on('error', (err) => console.error('Redis error:', err.message));
  }
  return redisClient;
}

const CACHE_TTL_SECONDS = 15 * 60; // 15 minutes

@Injectable()
export class WeatherService {
  private readonly logger = new Logger(WeatherService.name);

  constructor(
    private prisma: PrismaService,
    private microWeatherEngine: MicroWeatherEngine,
  ) {}

  async getWeatherForFarm(farmId: string, userId: string) {
    // Verify farm ownership
    const farm = await this.prisma.farmLocation.findFirst({
      where: { id: farmId, userId },
    });

    if (!farm) {
      throw new NotFoundException('Farm not found');
    }

    const cacheKey = `weather:${farmId}`;

    // ── Try Redis cache first ─────────────────────────────────────────
    try {
      const redis = getRedis();
      const cached = await redis.get(cacheKey);
      if (cached) {
        this.logger.log(`Cache HIT for farm ${farmId}`);
        return JSON.parse(cached);
      }
    } catch (err: any) {
      this.logger.warn('Redis cache read failed, fetching fresh data:', err.message);
    }

    // ── Fetch fresh micro-weather ─────────────────────────────────────
    this.logger.log(`Cache MISS for farm ${farmId}, fetching from Open-Meteo...`);
    const weather = await this.microWeatherEngine.computeMicroWeather(
      farmId,
      farm.lat,
      farm.lng,
      farm.elevation,
    );

    // ── Store in Redis ────────────────────────────────────────────────
    try {
      const redis = getRedis();
      await redis.setex(cacheKey, CACHE_TTL_SECONDS, JSON.stringify(weather));
    } catch (err: any) {
      this.logger.warn('Redis cache write failed:', err.message);
    }

    // ── Store in DB cache table ───────────────────────────────────────
    try {
      const expiresAt = new Date(Date.now() + CACHE_TTL_SECONDS * 1000);
      await this.prisma.weatherCache.create({
        data: {
          farmId,
          data: weather as any,
          expiresAt,
        },
      });
    } catch (err: any) {
      this.logger.warn('DB weather cache write failed:', err.message);
    }

    return weather;
  }

  /**
   * Get weather for a farm without user auth check (used by alert worker)
   */
  async getWeatherForFarmInternal(farmId: string) {
    const farm = await this.prisma.farmLocation.findUnique({
      where: { id: farmId },
    });

    if (!farm) return null;

    const cacheKey = `weather:${farmId}`;

    try {
      const redis = getRedis();
      const cached = await redis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (err: any) {
      // ignore cache errors
    }

    return this.microWeatherEngine.computeMicroWeather(
      farmId,
      farm.lat,
      farm.lng,
      farm.elevation,
    );
  }
}
