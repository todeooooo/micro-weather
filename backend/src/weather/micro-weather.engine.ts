import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';

export interface GridPoint {
  lat: number;
  lng: number;
  distance: number; // km from farm center
}

export interface OpenMeteoResponse {
  latitude: number;
  longitude: number;
  elevation: number;
  current: {
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    precipitation: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    weather_code: number;
    cloud_cover: number;
    surface_pressure: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    relative_humidity_2m: number[];
    precipitation_probability: number[];
    precipitation: number[];
    wind_speed_10m: number[];
    wind_direction_10m: number[];
    cloud_cover: number[];
    weather_code: number[];
    uv_index: number[];
    visibility: number[];
    surface_pressure: number[];
  };
  daily: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    wind_speed_10m_max: number[];
    weather_code: number[];
    sunrise: string[];
    sunset: string[];
    uv_index_max: number[];
  };
}

export interface MicroWeatherResult {
  farmId: string;
  lat: number;
  lng: number;
  elevation: number | null;
  interpolated: boolean;
  current: {
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    precipitation: number;
    precipitation_probability: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    weather_code: number;
    cloud_cover: number;
    surface_pressure: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    relative_humidity_2m: number[];
    precipitation_probability: number[];
    precipitation: number[];
    wind_speed_10m: number[];
    weather_code: number[];
    uv_index: number[];
    visibility: number[];
  };
  daily: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    wind_speed_10m_max: number[];
    weather_code: number[];
    sunrise: string[];
    sunset: string[];
    uv_index_max: number[];
  };
  droughtDays: number;
  fetchedAt: string;
  gridPointsUsed: number;
}

@Injectable()
export class MicroWeatherEngine {
  private readonly logger = new Logger(MicroWeatherEngine.name);
  private readonly OPEN_METEO_URL =
    process.env.OPEN_METEO_URL || 'https://api.open-meteo.com/v1';

  /**
   * Generate a grid of points around a farm location (5km radius)
   * Returns 9 points: center + 8 surrounding points
   */
  generateGridPoints(lat: number, lng: number, radiusKm = 5): GridPoint[] {
    const points: GridPoint[] = [
      { lat, lng, distance: 0 }, // Center (farm itself)
    ];

    // 8 surrounding points at 5km radius (N, NE, E, SE, S, SW, W, NW)
    const angles = [0, 45, 90, 135, 180, 225, 270, 315];
    const R = 6371; // Earth radius in km

    for (const angle of angles) {
      const angleRad = (angle * Math.PI) / 180;
      const latRad = (lat * Math.PI) / 180;

      const newLat =
        Math.asin(
          Math.sin(latRad) * Math.cos(radiusKm / R) +
            Math.cos(latRad) * Math.sin(radiusKm / R) * Math.cos(angleRad),
        ) *
        (180 / Math.PI);

      const newLng =
        lng +
        (Math.atan2(
          Math.sin(angleRad) * Math.sin(radiusKm / R) * Math.cos(latRad),
          Math.cos(radiusKm / R) - Math.sin(latRad) * Math.sin((newLat * Math.PI) / 180),
        ) *
          180) /
          Math.PI;

      points.push({ lat: newLat, lng: newLng, distance: radiusKm });
    }

    return points;
  }

  /**
   * Haversine distance between two coordinates in km
   */
  haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  /**
   * Inverse Distance Weighting (IDW) interpolation
   * W = 1 / distance^2
   * Value = sum(Wi * Xi) / sum(Wi)
   */
  idwInterpolate(values: number[], distances: number[]): number {
    if (values.length === 0) return 0;
    if (values.length === 1) return values[0];

    let weightedSum = 0;
    let totalWeight = 0;

    for (let i = 0; i < values.length; i++) {
      const dist = Math.max(distances[i], 0.001); // avoid division by zero
      const weight = 1 / (dist * dist);
      weightedSum += weight * values[i];
      totalWeight += weight;
    }

    return weightedSum / totalWeight;
  }

  /**
   * Apply elevation lapse rate correction to temperature
   * Standard atmospheric lapse rate: -0.65°C per 100m
   */
  applyElevationCorrection(
    temperature: number,
    farmElevation: number,
    apiElevation: number,
  ): number {
    const elevationDiff = farmElevation - apiElevation; // positive = farm is higher
    const correction = (elevationDiff / 100) * -0.65;
    return temperature + correction;
  }

  /**
   * Fetch weather from Open-Meteo for a single coordinate
   */
  async fetchOpenMeteo(lat: number, lng: number): Promise<OpenMeteoResponse | null> {
    try {
      const response = await axios.get(`${this.OPEN_METEO_URL}/forecast`, {
        params: {
          latitude: lat.toFixed(4),
          longitude: lng.toFixed(4),
          current:
            'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,wind_speed_10m,wind_direction_10m,weather_code,cloud_cover,surface_pressure',
          hourly:
            'temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,wind_speed_10m,wind_direction_10m,cloud_cover,weather_code,uv_index,visibility,surface_pressure',
          daily:
            'temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,weather_code,sunrise,sunset,uv_index_max',
          timezone: 'auto',
          forecast_days: 7,
          wind_speed_unit: 'kmh',
          temperature_unit: 'celsius',
          precipitation_unit: 'mm',
        },
        timeout: 10000,
      });
      return response.data;
    } catch (err) {
      this.logger.warn(`Open-Meteo fetch failed for (${lat}, ${lng}): ${err.message}`);
      return null;
    }
  }

  /**
   * Compute drought days — count consecutive days with < 1mm rain from daily data
   */
  computeDroughtDays(dailyPrecip: number[]): number {
    let consecutiveDryDays = 0;
    // Walk backwards from today
    for (let i = dailyPrecip.length - 1; i >= 0; i--) {
      if (dailyPrecip[i] < 1) {
        consecutiveDryDays++;
      } else {
        break;
      }
    }
    return consecutiveDryDays;
  }

  /**
   * Main method: compute micro-weather for a farm using IDW interpolation
   */
  async computeMicroWeather(
    farmId: string,
    farmLat: number,
    farmLng: number,
    farmElevation: number | null,
  ): Promise<MicroWeatherResult> {
    const gridPoints = this.generateGridPoints(farmLat, farmLng, 5);

    this.logger.log(
      `Computing micro-weather for farm ${farmId} using ${gridPoints.length} grid points`,
    );

    // Fetch weather from all grid points in parallel
    const weatherResults = await Promise.all(
      gridPoints.map((pt) => this.fetchOpenMeteo(pt.lat, pt.lng)),
    );

    // Filter out failed fetches
    const validResults: { data: OpenMeteoResponse; point: GridPoint }[] = [];
    for (let i = 0; i < weatherResults.length; i++) {
      if (weatherResults[i]) {
        validResults.push({ data: weatherResults[i]!, point: gridPoints[i] });
      }
    }

    if (validResults.length === 0) {
      throw new Error('All weather API calls failed');
    }

    this.logger.log(`Got ${validResults.length}/${gridPoints.length} successful weather fetches`);

    // Compute actual distances from farm center
    const distances = validResults.map((r) =>
      Math.max(
        this.haversineDistance(farmLat, farmLng, r.point.lat, r.point.lng),
        0.001,
      ),
    );

    // ── Interpolate current weather fields ───────────────────────────
    const interp = (field: keyof OpenMeteoResponse['current']) => {
      const values = validResults.map((r) => r.data.current[field] as number);
      return this.idwInterpolate(values, distances);
    };

    let currentTemp = interp('temperature_2m');
    const currentHumidity = interp('relative_humidity_2m');
    const currentWind = interp('wind_speed_10m');
    const currentWindDir = interp('wind_direction_10m');
    const currentPrecip = interp('precipitation');
    const currentCloud = interp('cloud_cover');
    const currentPressure = interp('surface_pressure');
    const currentApparent = interp('apparent_temperature');
    const currentCode = Math.round(interp('weather_code'));

    // Apply elevation correction if we have farm elevation data
    const apiElevation = validResults[0].data.elevation || 0;
    if (farmElevation !== null && farmElevation !== undefined) {
      currentTemp = this.applyElevationCorrection(currentTemp, farmElevation, apiElevation);
    }

    // ── Interpolate hourly data ──────────────────────────────────────
    // Use center point (index 0) hourly structure as base, then IDW each hour slot
    const baseHourly = validResults[0].data.hourly;
    const hourCount = Math.min(48, baseHourly.time.length);

    const interpHourly = (field: keyof OpenMeteoResponse['hourly'], idx: number): number => {
      const vals = validResults.map((r) => {
        const arr = r.data.hourly[field] as number[];
        return arr[idx] ?? 0;
      });
      return this.idwInterpolate(vals, distances);
    };

    const hourlyTime = baseHourly.time.slice(0, hourCount);
    const hourlyTemp = Array.from({ length: hourCount }, (_, i) =>
      interpHourly('temperature_2m', i),
    );
    const hourlyHumidity = Array.from({ length: hourCount }, (_, i) =>
      interpHourly('relative_humidity_2m', i),
    );
    const hourlyPrecipProb = Array.from({ length: hourCount }, (_, i) =>
      interpHourly('precipitation_probability', i),
    );
    const hourlyPrecip = Array.from({ length: hourCount }, (_, i) =>
      interpHourly('precipitation', i),
    );
    const hourlyWind = Array.from({ length: hourCount }, (_, i) =>
      interpHourly('wind_speed_10m', i),
    );
    const hourlyCode = Array.from({ length: hourCount }, (_, i) =>
      Math.round(interpHourly('weather_code', i)),
    );
    const hourlyUV = Array.from({ length: hourCount }, (_, i) => interpHourly('uv_index', i));
    const hourlyVis = Array.from({ length: hourCount }, (_, i) => interpHourly('visibility', i));

    // ── Interpolate daily data ───────────────────────────────────────
    const baseDaily = validResults[0].data.daily;
    const dayCount = baseDaily.time.length;

    const interpDaily = (field: keyof OpenMeteoResponse['daily'], idx: number): number => {
      const vals = validResults.map((r) => {
        const arr = r.data.daily[field] as number[];
        return arr[idx] ?? 0;
      });
      return this.idwInterpolate(vals, distances);
    };

    const dailyTime = baseDaily.time;
    const dailyTempMax = Array.from({ length: dayCount }, (_, i) =>
      interpDaily('temperature_2m_max', i),
    );
    const dailyTempMin = Array.from({ length: dayCount }, (_, i) =>
      interpDaily('temperature_2m_min', i),
    );
    const dailyPrecipSum = Array.from({ length: dayCount }, (_, i) =>
      interpDaily('precipitation_sum', i),
    );
    const dailyPrecipProb = Array.from({ length: dayCount }, (_, i) =>
      interpDaily('precipitation_probability_max', i),
    );
    const dailyWind = Array.from({ length: dayCount }, (_, i) =>
      interpDaily('wind_speed_10m_max', i),
    );
    const dailyCode = Array.from({ length: dayCount }, (_, i) =>
      Math.round(interpDaily('weather_code', i)),
    );
    const dailyUV = Array.from({ length: dayCount }, (_, i) => interpDaily('uv_index_max', i));

    // Use center point for sunrise/sunset (not interpolatable)
    const dailySunrise = baseDaily.sunrise;
    const dailySunset = baseDaily.sunset;

    // ── Compute drought days ─────────────────────────────────────────
    const droughtDays = this.computeDroughtDays(dailyPrecipSum);

    // Compute precipitation probability for current hour
    const currentHour = new Date().getHours();
    const currentPrecipProb = hourlyPrecipProb[currentHour] || 0;

    return {
      farmId,
      lat: farmLat,
      lng: farmLng,
      elevation: farmElevation,
      interpolated: validResults.length > 1,
      current: {
        temperature_2m: Math.round(currentTemp * 10) / 10,
        relative_humidity_2m: Math.round(currentHumidity),
        apparent_temperature: Math.round(currentApparent * 10) / 10,
        precipitation: Math.round(currentPrecip * 100) / 100,
        precipitation_probability: Math.round(currentPrecipProb),
        wind_speed_10m: Math.round(currentWind * 10) / 10,
        wind_direction_10m: Math.round(currentWindDir),
        weather_code: currentCode,
        cloud_cover: Math.round(currentCloud),
        surface_pressure: Math.round(currentPressure * 10) / 10,
      },
      hourly: {
        time: hourlyTime,
        temperature_2m: hourlyTemp.map((v) => Math.round(v * 10) / 10),
        relative_humidity_2m: hourlyHumidity.map((v) => Math.round(v)),
        precipitation_probability: hourlyPrecipProb.map((v) => Math.round(v)),
        precipitation: hourlyPrecip.map((v) => Math.round(v * 100) / 100),
        wind_speed_10m: hourlyWind.map((v) => Math.round(v * 10) / 10),
        weather_code: hourlyCode,
        uv_index: hourlyUV.map((v) => Math.round(v * 10) / 10),
        visibility: hourlyVis.map((v) => Math.round(v)),
      },
      daily: {
        time: dailyTime,
        temperature_2m_max: dailyTempMax.map((v) => Math.round(v * 10) / 10),
        temperature_2m_min: dailyTempMin.map((v) => Math.round(v * 10) / 10),
        precipitation_sum: dailyPrecipSum.map((v) => Math.round(v * 100) / 100),
        precipitation_probability_max: dailyPrecipProb.map((v) => Math.round(v)),
        wind_speed_10m_max: dailyWind.map((v) => Math.round(v * 10) / 10),
        weather_code: dailyCode,
        sunrise: dailySunrise,
        sunset: dailySunset,
        uv_index_max: dailyUV.map((v) => Math.round(v * 10) / 10),
      },
      droughtDays,
      fetchedAt: new Date().toISOString(),
      gridPointsUsed: validResults.length,
    };
  }
}
