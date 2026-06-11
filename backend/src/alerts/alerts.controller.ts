import { Controller, Get, Param, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AlertsService } from './alerts.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('alerts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('alerts')
export class AlertsController {
  constructor(private alertsService: AlertsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all alert logs for the current user' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getAlerts(@Request() req, @Query('limit') limit?: string) {
    return this.alertsService.getAlerts(req.user.userId, limit ? parseInt(limit) : 50);
  }

  @Get('farm/:farmId')
  @ApiOperation({ summary: 'Get alert logs for a specific farm' })
  getAlertsByFarm(@Param('farmId') farmId: string, @Request() req) {
    return this.alertsService.getAlertsByFarm(farmId, req.user.userId);
  }
}
