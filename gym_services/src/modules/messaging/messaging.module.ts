import { Global, Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { EVENT_BUS_PORT } from './application/event-bus.port.js';
import { EventEmitterBusAdapter } from './infrastructure/event-emitter-bus.adapter.js';
import { MessagingService } from './messaging.service.js';

@Global()
@Module({
  imports: [EventEmitterModule.forRoot()],
  providers: [
    MessagingService,
    EventEmitterBusAdapter,
    {
      provide: EVENT_BUS_PORT,
      useExisting: EventEmitterBusAdapter,
    },
  ],
  exports: [MessagingService, EVENT_BUS_PORT],
})
export class MessagingModule {}
