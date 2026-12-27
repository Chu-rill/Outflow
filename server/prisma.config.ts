/// <reference types="node" />
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // A blank URL is fine for `prisma generate`; migrations need the real one.
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
