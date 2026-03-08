import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });

  // Global prefix
  app.setGlobalPrefix('api/v1');

  // CORS
  app.enableCors({
    origin: process.env.FRONTEND_URL || '*',
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Swagger API docs
  const config = new DocumentBuilder()
    .setTitle('URBANCUT API')
    .setDescription(
      'URBANCUT - Modern Barber Booking Platform API. Marketplace connecting customers with barbershops.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('Auth', 'Authentication & authorization')
    .addTag('Users', 'User management')
    .addTag('Barbershops', 'Barbershop listings & management')
    .addTag('Services', 'Barbershop services')
    .addTag('Barbers', 'Barber profiles')
    .addTag('Appointments', 'Booking system')
    .addTag('Payments', 'Stripe & MercadoPago payments')
    .addTag('Uploads', 'AWS S3 file uploads')
    .addTag('Reviews', 'Customer reviews & ratings')
    .addTag('Promotions', 'Barbershop promotions')
    .addTag('Memberships', 'Subscription plans')
    .addTag('Favorites', 'Favorite barbershops')
    .addTag('Notifications', 'Push notifications')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  const port = process.env.PORT || 3000;
  await app.listen(port);
}
bootstrap();
