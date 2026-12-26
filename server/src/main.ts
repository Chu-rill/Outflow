import 'reflect-metadata';
import { Module, ValidationPipe } from '@nestjs/common';
import { APP_GUARD, NestFactory } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { AuthController, AuthGuard } from './auth.js';
import { config } from './config.js';
import { PrismaService } from './prisma.service.js';
import { TransactionsController } from './transactions.controller.js';
import { TransactionsService } from './transactions.service.js';

@Module({
  imports: [JwtModule.register({ secret: config.sessionSecret, signOptions: { expiresIn: '30d' } })],
  controllers: [AuthController, TransactionsController],
  providers: [PrismaService, TransactionsService, { provide: APP_GUARD, useClass: AuthGuard }],
})
class AppModule {}

const app = await NestFactory.create<NestExpressApplication>(AppModule);
app.setGlobalPrefix('api');
app.use(cookieParser());
app.useBodyParser('json', { limit: '4mb' });
app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
app.enableShutdownHooks();
await app.listen(config.port);
