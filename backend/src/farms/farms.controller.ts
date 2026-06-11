import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FarmsService } from './farms.service';
import { CreateFarmDto } from './dto/farm.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('farms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('farms')
export class FarmsController {
  constructor(private farmsService: FarmsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all farms for the current user' })
  findAll(@Request() req) {
    return this.farmsService.findAll(req.user.userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific farm' })
  findOne(@Param('id') id: string, @Request() req) {
    return this.farmsService.findOne(id, req.user.userId);
  }

  @Post()
  @ApiOperation({ summary: 'Add a new farm location' })
  create(@Request() req, @Body() dto: CreateFarmDto) {
    return this.farmsService.create(req.user.userId, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a farm location' })
  remove(@Param('id') id: string, @Request() req) {
    return this.farmsService.remove(id, req.user.userId);
  }
}
