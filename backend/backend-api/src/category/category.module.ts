import { Module } from '@nestjs/common';
import { categoryService } from './category.service';
import { categoryController } from './category.controller';

@Module({
  controllers: [categoryController],
  providers: [categoryService],
})
export class categoryModule {}

