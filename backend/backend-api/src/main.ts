import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule, ObserveInstrument } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { EnvironmentVariables, isObserveEnabled } from './config/env.validation';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: isObserveEnabled() ? ObserveInstrument : undefined,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('MarketLink API')
    .setDescription('MarketLink REST API documentation')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('api', app, document);

  const configService = app.get<ConfigService<EnvironmentVariables, true>>(ConfigService);
  await app.listen(configService.get('PORT', { infer: true }));
}

bootstrap();
