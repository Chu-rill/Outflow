import { Module } from '@nestjs/common';
import { AuthModule } from '@thallesp/nestjs-better-auth';
import { auth } from './auth/auth.js';
import { SignUpHook } from './auth/sign-up.hook.js';
import { AdviceController } from './controllers/advice.controller.js';
import { CardsController } from './controllers/cards.controller.js';
import { CategoriesController } from './controllers/categories.controller.js';
import { ImportsController } from './controllers/imports.controller.js';
import { IngestController } from './controllers/ingest.controller.js';
import { NoticesController } from './controllers/notices.controller.js';
import { PhonesController } from './controllers/phones.controller.js';
import { SettingsController } from './controllers/settings.controller.js';
import { TransactionsController } from './controllers/transactions.controller.js';
import { prisma, PrismaService } from './database/prisma.service.js';
import { AdviceRepository } from './repositories/advice.repository.js';
import { CardsRepository } from './repositories/cards.repository.js';
import { MerchantCategoriesRepository } from './repositories/merchant-categories.repository.js';
import { NoticesRepository } from './repositories/notices.repository.js';
import { PhonesRepository } from './repositories/phones.repository.js';
import { TransactionsRepository } from './repositories/transactions.repository.js';
import { UsersRepository } from './repositories/users.repository.js';
import { CardsService } from './services/cards.service.js';
import { CategoriesService } from './services/categories.service.js';
import { ImportsService } from './services/imports.service.js';
import { IngestService } from './services/ingest.service.js';
import { NoticesService } from './services/notices.service.js';
import { PhonesService } from './services/phones.service.js';
import { TransactionsService } from './services/transactions.service.js';

const controllers = [
  AdviceController, CardsController, CategoriesController, ImportsController, IngestController, NoticesController, PhonesController,
  SettingsController, TransactionsController,
];
const services = [
  CardsService, CategoriesService, ImportsService, IngestService, NoticesService, PhonesService, TransactionsService,
];
const repositories = [
  AdviceRepository, CardsRepository, MerchantCategoriesRepository, NoticesRepository, PhonesRepository, TransactionsRepository,
  UsersRepository,
];

@Module({
  // Adds /api/auth/* and a guard on every other route. A route is only public if it is marked @AllowAnonymous().
  imports: [AuthModule.forRoot({ auth, bodyParser: { json: { limit: '4mb' }, urlencoded: { enabled: false } } })],
  controllers,
  providers: [{ provide: PrismaService, useValue: prisma }, SignUpHook, ...services, ...repositories],
})
export class AppModule {}
