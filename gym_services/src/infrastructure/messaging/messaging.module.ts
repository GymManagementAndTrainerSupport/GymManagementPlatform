import { Global, Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { EVENT_BUS_PORT } from '@app/application';
import { EventEmitterBusAdapter } from './event-emitter-bus.adapter.js';

@Global()
@Module({
  imports: [EventEmitterModule.forRoot()],
  providers: [
    EventEmitterBusAdapter,
    {
      provide: EVENT_BUS_PORT,
      useExisting: EventEmitterBusAdapter,
    },
  ],
  exports: [EVENT_BUS_PORT],
})
export class MessagingModule {}
