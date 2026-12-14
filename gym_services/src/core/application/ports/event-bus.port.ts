export const EVENT_BUS_PORT = Symbol('EVENT_BUS_PORT');

export interface DomainEvent<TPayload = unknown> {
  name: string;
  gymId?: string;
  occurredAt: Date;
  payload: TPayload;
}

export interface EventBusPort {
  publish<TPayload>(event: DomainEvent<TPayload>): Promise<void>;
}
