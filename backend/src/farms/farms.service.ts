import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFarmDto } from './dto/farm.dto';
import axios from 'axios';

@Injectable()
export class FarmsService {
  constructor(private prisma: PrismaService) {}

  async findAll(userId: string) {
    return this.prisma.farmLocation.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, userId: string) {
    const farm = await this.prisma.farmLocation.findFirst({
      where: { id, userId },
    });

    if (!farm) {
      throw new NotFoundException('Farm not found');
    }

    return farm;
  }

  async create(userId: string, dto: CreateFarmDto) {
    // Fetch elevation from Open-Elevation
    let elevation: number | null = null;
    try {
      const elevRes = await axios.get(
        `${process.env.OPEN_ELEVATION_URL || 'https://api.open-elevation.com/api/v1'}/lookup`,
        {
          params: {
            locations: `${dto.lat},${dto.lng}`,
          },
          timeout: 5000,
        },
      );
      elevation = elevRes.data?.results?.[0]?.elevation ?? null;
    } catch (err) {
      console.warn('Could not fetch elevation for farm:', err.message);
    }

    return this.prisma.farmLocation.create({
      data: {
        userId,
        name: dto.name,
        lat: dto.lat,
        lng: dto.lng,
        elevation,
        description: dto.description,
      },
    });
  }

  async remove(id: string, userId: string) {
    const farm = await this.findOne(id, userId);

    await this.prisma.farmLocation.delete({
      where: { id: farm.id },
    });

    return { message: 'Farm deleted successfully' };
  }
}
