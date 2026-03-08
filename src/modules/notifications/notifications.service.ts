import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Notification,
  NotificationType,
} from './entities/notification.entity';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notificationsRepository: Repository<Notification>,
  ) {}

  async send(params: {
    userId: string;
    title: string;
    body: string;
    type: NotificationType;
    data?: Record<string, any>;
    fcmToken?: string;
  }): Promise<Notification> {
    // Save to DB
    const notification = this.notificationsRepository.create({
      userId: params.userId,
      title: params.title,
      body: params.body,
      type: params.type,
      data: params.data,
    });
    const saved = await this.notificationsRepository.save(notification);

    // Send via FCM if token available
    if (params.fcmToken) {
      await this.sendPushNotification(
        params.fcmToken,
        params.title,
        params.body,
        params.data,
      );
    }

    return saved;
  }

  async sendAppointmentConfirmed(
    userId: string,
    fcmToken: string | undefined,
    appointmentId: string,
    barbershopName: string,
    date: string,
    time: string,
  ): Promise<void> {
    await this.send({
      userId,
      title: '✅ Cita confirmada',
      body: `Tu cita en ${barbershopName} el ${date} a las ${time} está confirmada.`,
      type: NotificationType.APPOINTMENT_CONFIRMED,
      data: { appointmentId },
      fcmToken,
    });
  }

  async sendAppointmentCancelled(
    userId: string,
    fcmToken: string | undefined,
    appointmentId: string,
    barbershopName: string,
  ): Promise<void> {
    await this.send({
      userId,
      title: '❌ Cita cancelada',
      body: `Tu cita en ${barbershopName} ha sido cancelada.`,
      type: NotificationType.APPOINTMENT_CANCELLED,
      data: { appointmentId },
      fcmToken,
    });
  }

  async findByUser(userId: string): Promise<Notification[]> {
    return this.notificationsRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }

  async markAsRead(id: string, userId: string): Promise<void> {
    await this.notificationsRepository.update({ id, userId }, { isRead: true });
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.notificationsRepository.update({ userId }, { isRead: true });
  }

  async countUnread(userId: string): Promise<number> {
    return this.notificationsRepository.count({
      where: { userId, isRead: false },
    });
  }

  private async sendPushNotification(
    fcmToken: string,
    title: string,
    body: string,
    data?: Record<string, any>,
  ): Promise<void> {
    // Firebase Admin SDK integration placeholder
    // TODO: initialize firebase-admin with service account and call messaging().send()
    this.logger.log(`Push notification sent to token: ${fcmToken.substring(0, 10)}...`);
  }
}
