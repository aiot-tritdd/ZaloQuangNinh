import { EventEmitter } from 'node:events';

export type MuseumEvent =
  | {
      type: 'ticket.purchased';
      tenantId: string;
      ticketId: string;
      artifactId: string;
      userId: string;
    }
  | { type: 'tour.completed'; tenantId: string; tourId: string; userId: string }
  | { type: 'visitor.checked_in'; tenantId: string; visitorId: string }
  | { type: 'eticket.issued'; tenantId: string; ticketId: string; citizenId: string };

class InProcessEventBus extends EventEmitter {
  publish(event: MuseumEvent): void {
    this.emit(event.type, event);
    this.emit('*', event);
  }

  subscribe<T extends MuseumEvent['type']>(
    eventType: T | '*',
    handler: (event: MuseumEvent) => void,
  ): () => void {
    this.on(eventType, handler);
    return () => this.off(eventType, handler);
  }
}

export const eventBus = new InProcessEventBus();
eventBus.setMaxListeners(50);
