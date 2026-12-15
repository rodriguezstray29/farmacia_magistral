import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  // CORS configurable por entorno. Por defecto mantiene comportamiento actual (permite cualquier origen).
  const corsOriginEnv = process.env.CORS_ORIGIN?.trim();
  const corsOrigin = corsOriginEnv
    ? corsOriginEnv.split(',').map((o) => o.trim()).filter(Boolean)
    : true;
  app.enableCors({ origin: corsOrigin, credentials: true });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
    }),
  );

  // Swagger habilitado por defecto (comportamiento actual). Se puede desactivar con SWAGGER_ENABLED=false.
  const swaggerEnabled = (process.env.SWAGGER_ENABLED ?? 'true').toLowerCase() !== 'false';
  if (swaggerEnabled) {
    const config = new DocumentBuilder()
      .setTitle('Farmacia Magistral API')
      .setDescription('Backend NestJS')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document);
  }

  const port = process.env.PORT ?? 3000;

  await app.listen(port);

  console.log('');
  console.log('====================================');
  console.log('     FARMACIA MAGISTRAL - BACKEND');
  console.log('====================================');
  console.log(` Servidor: http://localhost:${port}`);
  if (swaggerEnabled) {
    console.log(` Docs: http://localhost:${port}/docs`);
  }
  console.log('====================================');
}

await bootstrap();