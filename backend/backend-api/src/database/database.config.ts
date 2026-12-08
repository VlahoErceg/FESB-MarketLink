import type { TypeOrmModuleOptions } from '@nestjs/typeorm';

function requiredEnvironmentVariable(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required database environment variable: ${name}`);
  }

  return value;
}

function databasePort(): number {
  const value = Number(requiredEnvironmentVariable('DB_PORT'));

  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    throw new Error('DB_PORT must be an integer between 1 and 65535');
  }

  return value;
}

export function createDatabaseOptions(): TypeOrmModuleOptions {
  return {
    type: 'postgres',
    host: requiredEnvironmentVariable('DB_HOST'),
    port: databasePort(),
    username: requiredEnvironmentVariable('DB_USERNAME'),
    password: requiredEnvironmentVariable('DB_PASSWORD'),
    database: requiredEnvironmentVariable('DB_DATABASE'),
    autoLoadEntities: true,
    synchronize: false,
  };
}
