import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';


async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback');
  app.useBodyParser('json', { limit: '20kb' });
  // Vercel forwards /api/* with the prefix still on it (Nginx and Vite strip it themselves).
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.url = req.url.replace(/^\/api(?=\/|\?|$)/, '') || '/';
    next();
  });

  app.enableCors({
    origin: true,
    allowedHeaders: ['Content-Type', 'x-api-key', 'x-request-id'],
    exposedHeaders: [
      'X-Request-Id',
      'X-Response-Time',
      'X-RateLimit-Limit',
      'X-RateLimit-Remaining',
      'Retry-After',
    ],
  });


  app.enableShutdownHooks();
  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`🚀 Void Iz Vaccum API (Vv Cyber Store): http://localhost:${port}`);
}
bootstrap();
