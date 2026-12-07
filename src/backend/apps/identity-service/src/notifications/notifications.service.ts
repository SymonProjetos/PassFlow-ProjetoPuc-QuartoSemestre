import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  async sendPushNotification(pushToken: string, title: string, body: string, data = {}) {
    if (!pushToken) return;

    try {
      await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: pushToken,
          sound: 'default',
          title: title,
          body: body,
          data: data,
        }),
      });
      this.logger.log(`[Push] Notificação enviada para o token: ${pushToken}`);
    } catch (error) {
      this.logger.error('[PushError] Falha ao enviar notificação:', error);
    }
  }

  async sendEmailNotification(to_email: string, subject: string, message: string) {
    if (!to_email) return;

    const serviceId = process.env.EMAILJS_SERVICE_ID;
    const templateId = process.env.EMAILJS_TEMPLATE_ID;
    const publicKey = process.env.EMAILJS_PUBLIC_KEY;
    const privateKey = process.env.EMAILJS_PRIVATE_KEY; // Access Token
    if (!serviceId || !templateId || !publicKey) {
      this.logger.warn('[Email] Credenciais do EmailJS não configuradas no .env. Ignorando envio.');
      return;
    }
    try {
      const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: serviceId,
          template_id: templateId,
          user_id: publicKey,
          accessToken: privateKey,
          template_params: {
            to_email: to_email,
            subject: subject,
            message: message,
          },
        }),
      });
      if (response.ok) {
        this.logger.log(`[Email] Enviado com sucesso via EmailJS para ${to_email}`);
      } else {
        const errorText = await response.text();
        this.logger.error(`[EmailError] Erro da API do EmailJS: ${errorText}`);
      }
    } catch (error) {
      this.logger.error('[EmailError] Falha de rede ao chamar EmailJS:', error);
    }
  }
}
