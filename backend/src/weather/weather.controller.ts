import { Controller, Get, Param, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { WeatherService } from './weather.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('weather')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('weather')
export class WeatherController {
  constructor(private weatherService: WeatherService) {}

  @Get(':farmId')
  @ApiOperation({ summary: 'Get micro-weather for a farm (IDW interpolated)' })
  getWeather(@Param('farmId') farmId: string, @Request() req) {
    return this.weatherService.getWeatherForFarm(farmId, req.user.userId);
  }
}
