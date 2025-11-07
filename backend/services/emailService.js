const sgMail = require('@sendgrid/mail');

// Configurar SendGrid
const sendGridApiKey = process.env.SENDGRID_API_KEY;

if (!sendGridApiKey) {
  console.warn('[EmailService] SENDGRID_API_KEY no está configurado. El envío de correos se omitirá.');
} else {
  sgMail.setApiKey(sendGridApiKey);
}

const fromEmail = process.env.SENDGRID_FROM_EMAIL || 'mcerezopr@gmail.com';
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

/**
 * Envía un email de recuperación de contraseña
 * @param {string} to - Email del destinatario
 * @param {string} token - Token de recuperación
 * @param {string} name - Nombre del usuario
 */
const sendPasswordResetEmail = async (to, token, name) => {
  if (!sendGridApiKey) {
    console.warn('[EmailService] sendPasswordResetEmail omitido: falta SENDGRID_API_KEY');
    return { success: false, error: 'Servicio de email no configurado' };
  }

  const resetUrl = `${frontendUrl}/reset-password?token=${token}`;

  const msg = {
    to,
    from: fromEmail,
    subject: 'Recuperación de Contraseña - Ventilación Mecánica',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Recuperación de Contraseña</h2>
        <p>Hola ${name},</p>
        <p>Has solicitado restablecer tu contraseña. Haz clic en el siguiente enlace para continuar:</p>
        <p style="margin: 30px 0;">
          <a href="${resetUrl}" 
             style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            Restablecer Contraseña
          </a>
        </p>
        <p>O copia y pega este enlace en tu navegador:</p>
        <p style="color: #666; word-break: break-all;">${resetUrl}</p>
        <p style="color: #999; font-size: 12px; margin-top: 30px;">
          Este enlace expirará en 1 hora. Si no solicitaste este cambio, ignora este email.
        </p>
      </div>
    `,
    text: `
      Recuperación de Contraseña
      
      Hola ${name},
      
      Has solicitado restablecer tu contraseña. Visita el siguiente enlace para continuar:
      
      ${resetUrl}
      
      Este enlace expirará en 1 hora. Si no solicitaste este cambio, ignora este email.
    `
  };

  try {
    await sgMail.send(msg);
    return { success: true };
  } catch (error) {
    console.error('Error enviando email:', error);
    if (error.response) {
      console.error('Error response body:', error.response.body);
    }
    return { success: false, error: error.message };
  }
};

/**
 * Envía un email de bienvenida/verificación al crear cuenta
 * @param {string} to - Email del destinatario
 * @param {string} idUsuario - ID de usuario
 * @param {string} name - Nombre del usuario
 */
const sendWelcomeEmail = async (to, idUsuario, name) => {
  if (!sendGridApiKey) {
    console.warn('[EmailService] sendWelcomeEmail omitido: falta SENDGRID_API_KEY');
    return { success: false, error: 'Servicio de email no configurado' };
  }

  const msg = {
    to,
    from: fromEmail,
    subject: 'Bienvenido a Ventilación Mecánica',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">¡Bienvenido a Ventilación Mecánica!</h2>
        <p>Hola ${name},</p>
        <p>Tu cuenta ha sido creada exitosamente.</p>
        <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 0;"><strong>Tu ID de Usuario es:</strong></p>
          <p style="font-size: 24px; font-weight: bold; color: #2563eb; margin: 10px 0 0 0;">${idUsuario}</p>
        </div>
        <p>Utiliza este ID de Usuario junto con tu contraseña para iniciar sesión en el sistema.</p>
        <p style="color: #999; font-size: 12px; margin-top: 30px;">
          Si no creaste esta cuenta, por favor ignora este email.
        </p>
      </div>
    `,
    text: `
      ¡Bienvenido a Ventilación Mecánica!
      
      Hola ${name},
      
      Tu cuenta ha sido creada exitosamente.
      
      Tu ID de Usuario es: ${idUsuario}
      
      Utiliza este ID de Usuario junto con tu contraseña para iniciar sesión en el sistema.
      
      Si no creaste esta cuenta, por favor ignora este email.
    `
  };

  try {
    await sgMail.send(msg);
    return { success: true };
  } catch (error) {
    console.error('Error enviando email de bienvenida:', error);
    if (error.response) {
      console.error('Error response body:', error.response.body);
    }
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendPasswordResetEmail,
  sendWelcomeEmail
};

