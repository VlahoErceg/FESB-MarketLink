import 'dotenv/config';

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createDatabaseOptions } from './database.config';

const databaseImports =
  process.env.NODE_ENV === 'test'
    ? []
    : [TypeOrmModule.forRoot(createDatabaseOptions())];

@Module({
  imports: databaseImports,
})
export class DatabaseModule {}
