import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createObserveModule } from '@nestjs/observe';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { RolesModule } from './modules/roles/roles.module.js';
import { BranchesModule } from './modules/branches/branches.module.js';
import { CustomersModule } from './modules/customers/customers.module.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { InventoryModule } from './modules/inventory/inventory.module.js';
import { CartModule } from './modules/cart/cart.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { DeliveryModule } from './modules/delivery/delivery.module.js';
import { PromotionsModule } from './modules/promotions/promotions.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { AuditModule } from './modules/audit/audit.module.js';
import { SalesModule } from './modules/sales/sales.module.js';
import { PaymentsModule } from './modules/payments/payments.module.js';
import { ReceiptsModule } from './modules/receipts/receipts.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

function parseBool(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined || value === null || value === '') return defaultValue;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'si'].includes(normalized)) return true;
  if (['false', '0', 'no'].includes(normalized)) return false;
  return defaultValue;
}

@Module({
  controllers: [AppController],
  providers: [AppService],
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'farmacia-backend',
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const databaseUrl = configService.get<string>('DATABASE_URL');
        // Neon/hosted PG suele requerir SSL; local puede desactivarlo con DB_SSL=false.
        const sslEnabled = parseBool(configService.get<string>('DB_SSL'), Boolean(databaseUrl));
        const ssl = sslEnabled
          ? {
              rejectUnauthorized: parseBool(configService.get<string>('DB_SSL_REJECT_UNAUTHORIZED'), true),
            }
          : undefined;

        const common = {
          type: 'postgres' as const,
          autoLoadEntities: true,
          synchronize: false, // Nunca habilitar en produccion/migracion
          logging: false,
          // Pool conservador para PostgreSQL local/Neon (evita agotar conexiones).
          extra: {
            max: Number(configService.get<string>('DB_POOL_MAX', '10')),
            idleTimeoutMillis: Number(configService.get<string>('DB_POOL_IDLE_MS', '30000')),
            connectionTimeoutMillis: Number(configService.get<string>('DB_POOL_CONN_TIMEOUT_MS', '10000')),
          },
          ...(ssl ? { ssl } : {}),
        };

        if (databaseUrl) {
          return {
            ...common,
            url: databaseUrl,
          };
        }

        return {
          ...common,
          host: configService.get<string>('DB_HOST', 'localhost'),
          port: Number(configService.get<string>('DB_PORT', '5432')),
          username: configService.get<string>('DB_USERNAME', 'postgres'),
          password: configService.get<string>('DB_PASSWORD'),
          database: configService.get<string>('DB_DATABASE', 'postgres'),
        };
      },
    }),
    AuthModule,
    UsersModule,
    RolesModule,
    BranchesModule,
    CustomersModule,
    CatalogModule,
    InventoryModule,
    CartModule,
    OrdersModule,
    DeliveryModule,
    PromotionsModule,
    SalesModule,
    PaymentsModule,
    ReceiptsModule,
    ReportsModule,
    NotificationsModule,
    AuditModule,
  ],
})
export class AppModule {}
