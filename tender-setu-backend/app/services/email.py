import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger(__name__)


def send_password_reset_email(recipient: str, token: str) -> bool:
    if not settings.smtp_host:
        return False
    message = EmailMessage()
    message["Subject"] = "Reset your TenderSetu password"
    message["From"] = settings.smtp_from_email
    message["To"] = recipient
    message.set_content(
        "Use this link to reset your TenderSetu password:\n"
        f"{settings.frontend_url.rstrip('/')}/reset-password?token={token}\n\n"
        "If you did not request this, you can ignore this message."
    )
    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as smtp:
            smtp.starttls()
            if settings.smtp_username:
                smtp.login(settings.smtp_username, settings.smtp_password or "")
            smtp.send_message(message)
        return True
    except (OSError, smtplib.SMTPException):
        logger.exception("Could not deliver password reset email")
        return False
