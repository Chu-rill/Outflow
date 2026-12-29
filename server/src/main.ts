import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { clientOrigins, env } from './config/env.js';

// Better Auth has to read its own request bodies. AuthModule turns JSON parsing back on for every other route.
const app = await NestFactory.create(AppModule, { bodyParser: false });
app.setGlobalPrefix('api');
// Only the client sites in CLIENT_ORIGINS may call the API from a browser, with their sign-in cookies.
app.enableCors({ origin: clientOrigins, credentials: true });
app.enableShutdownHooks();
await app.listen(env.PORT);
