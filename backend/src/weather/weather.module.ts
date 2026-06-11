import { Module } from '@nestjs/common';
import { WeatherController } from './weather.controller';
import { WeatherService } from './weather.service';
import { MicroWeatherEngine } from './micro-weather.engine';

@Module({
  controllers: [WeatherController],
  providers: [WeatherService, MicroWeatherEngine],
  exports: [WeatherService, MicroWeatherEngine],
})
export class WeatherModule {}
