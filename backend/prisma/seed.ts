import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // ── Seed Alert Rules ──────────────────────────────────────────────
  const alertRules = [
    {
      name: 'heavy_rain',
      description: 'Heavy rainfall risk for crops',
      condition: { field: 'precipitation_probability', operator: 'gt', value: 80 },
      severity: 'HIGH',
    },
    {
      name: 'heat_stress',
      description: 'High temperature causing heat stress to crops',
      condition: { field: 'temperature_2m', operator: 'gt', value: 35 },
      severity: 'HIGH',
    },
    {
      name: 'fungus_risk',
      description: 'High humidity + rain creates fungal disease risk',
      condition: { field: 'relative_humidity_2m', operator: 'gt', value: 85, also: { field: 'precipitation_probability', operator: 'gt', value: 40 } },
      severity: 'MEDIUM',
    },
    {
      name: 'drought_warning',
      description: 'Extended dry period causing drought stress',
      condition: { field: 'drought_days', operator: 'gt', value: 5 },
      severity: 'CRITICAL',
    },
    {
      name: 'crop_damage_wind',
      description: 'Strong winds that can damage crops physically',
      condition: { field: 'windspeed_10m', operator: 'gt', value: 40 },
      severity: 'HIGH',
    },
    {
      name: 'frost_risk',
      description: 'Near-freezing temperatures that can damage crops',
      condition: { field: 'temperature_2m', operator: 'lt', value: 5 },
      severity: 'CRITICAL',
    },
  ];

  for (const rule of alertRules) {
    await prisma.alertRule.upsert({
      where: { name: rule.name },
      update: {},
      create: rule,
    });
  }
  console.log(`✅ Seeded ${alertRules.length} alert rules`);

  // ── Seed Demo User ────────────────────────────────────────────────
  const hashedPassword = await bcrypt.hash('farmer123', 10);

  const user = await prisma.user.upsert({
    where: { email: 'farmer@microweather.local' },
    update: {},
    create: {
      email: 'farmer@microweather.local',
      password: hashedPassword,
      name: 'Demo Farmer',
    },
  });
  console.log(`✅ Seeded user: ${user.email}`);

  // ── Seed Demo Farm (Chiang Mai, Thailand) ──────────────────────────
  const farm = await prisma.farmLocation.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      userId: user.id,
      name: 'Chiang Mai Rice Farm',
      lat: 18.7883,
      lng: 98.9853,
      elevation: 316,
      description: 'Main rice paddy farm in Chiang Mai valley',
    },
  });
  console.log(`✅ Seeded farm: ${farm.name} (${farm.lat}, ${farm.lng})`);

  console.log('🎉 Seed complete!');
  console.log('');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  Demo Login Credentials:');
  console.log('  Email:    farmer@microweather.local');
  console.log('  Password: farmer123');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
