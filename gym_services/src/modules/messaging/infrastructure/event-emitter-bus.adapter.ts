import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { DomainEvent, EventBusPort } from '../application/event-bus.port.js';

@Injectable()
export class EventEmitterBusAdapter implements EventBusPort {
  constructor(private readonly emitter: EventEmitter2) {}

  async publish<TPayload>(event: DomainEvent<TPayload>): Promise<void> {
    await this.emitter.emitAsync(event.name, event);
  }
}
