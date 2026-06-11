#!/bin/sh
set -e

echo "🔄 Running Prisma migrations..."
node node_modules/prisma/build/index.js migrate deploy

echo "🌱 Running database seed..."
node -e "
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  const rules = [
    { name: 'heavy_rain', description: 'Heavy rainfall risk', condition: {field:'precipitation_probability',operator:'gt',value:80}, severity: 'HIGH' },
    { name: 'heat_stress', description: 'Heat stress risk', condition: {field:'temperature_2m',operator:'gt',value:35}, severity: 'HIGH' },
    { name: 'fungus_risk', description: 'Fungal disease risk', condition: {field:'relative_humidity_2m',operator:'gt',value:85}, severity: 'MEDIUM' },
    { name: 'drought_warning', description: 'Drought warning', condition: {field:'drought_days',operator:'gt',value:5}, severity: 'CRITICAL' },
    { name: 'crop_damage_wind', description: 'Wind crop damage', condition: {field:'windspeed_10m',operator:'gt',value:40}, severity: 'HIGH' },
    { name: 'frost_risk', description: 'Frost risk', condition: {field:'temperature_2m',operator:'lt',value:5}, severity: 'CRITICAL' },
  ];
  for (const r of rules) {
    await prisma.alertRule.upsert({ where:{name:r.name}, update:{}, create:r });
  }

  const hashedPassword = await bcrypt.hash('farmer123', 10);
  const user = await prisma.user.upsert({
    where: { email: 'farmer@microweather.local' },
    update: {},
    create: { email: 'farmer@microweather.local', password: hashedPassword, name: 'Demo Farmer' }
  });

  await prisma.farmLocation.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      userId: user.id,
      name: 'Chiang Mai Rice Farm',
      lat: 18.7883,
      lng: 98.9853,
      elevation: 316,
      description: 'Demo farm in Chiang Mai, Thailand'
    }
  });

  console.log('✅ Seed complete! Email: farmer@microweather.local | Password: farmer123');
}

main().catch(e => console.warn('Seed skipped:', e.message)).finally(() => prisma.\$disconnect());
"

echo "🚀 Starting NestJS backend..."
exec node dist/src/main.js
