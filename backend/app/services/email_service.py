from dataclasses import dataclass
from email.message import EmailMessage
import smtplib

from app.config import get_settings
from app.models.lead import Lead


@dataclass
class EmailDispatchResult:
    status: str  # "Success" | "Failed" | "Skipped"
    details: str
    error_details: str | None = None


def send_admin_lead_notification(lead: Lead, business_name: str = "BizAssist AI") -> EmailDispatchResult:
    """Attempt to send an SMTP email notification to the configured administrator.

    Only reports Success if the SMTP server accepts the message cleanly.
    Never throws an uncaught exception that would jeopardize the stored lead.
    """
    settings = get_settings()
    recipient = (settings.ADMIN_NOTIFICATION_EMAIL or "").strip()
    smtp_host = (settings.SMTP_HOST or "").strip()
    from_email = (settings.SMTP_FROM_EMAIL or settings.SMTP_USERNAME or "").strip()

    if not smtp_host or not recipient or not from_email:
        return EmailDispatchResult(
            status="Skipped",
            details="SMTP email notification skipped because SMTP_HOST, SMTP_FROM_EMAIL, or ADMIN_NOTIFICATION_EMAIL is not configured.",
            error_details=None,
        )

    msg = EmailMessage()
    msg["Subject"] = f"[{business_name}] New Lead Captured: {lead.lead_reference} ({lead.interested_service})"
    msg["From"] = from_email
    msg["To"] = recipient
    msg.set_content(
        f"A new lead has been captured and stored.\n\n"
        f"Reference: {lead.lead_reference}\n"
        f"Name: {lead.full_name}\n"
        f"Email: {lead.email}\n"
        f"Mobile: {lead.mobile}\n"
        f"Interested Service/Course: {lead.interested_service}\n"
        f"Source: {lead.source}\n"
        f"Status: {lead.status}\n"
        f"Consent Given: {'Yes' if lead.consent_given else 'No'} at {lead.consent_timestamp.isoformat()}\n"
        f"Message: {lead.message or '(None)'}\n"
    )

    try:
        with smtplib.SMTP(smtp_host, settings.SMTP_PORT, timeout=10) as server:
            server.ehlo()
            if settings.SMTP_PORT in (587, 25):
                try:
                    server.starttls()
                    server.ehlo()
                except smtplib.SMTPNotSupportedError:
                    pass
            if settings.SMTP_USERNAME and settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            refused = server.send_message(msg)
            if refused:
                return EmailDispatchResult(
                    status="Failed",
                    details="SMTP server refused one or more recipients.",
                    error_details=str(refused),
                )
        return EmailDispatchResult(
            status="Success",
            details=f"Notification email accepted by SMTP server for {recipient}.",
            error_details=None,
        )
    except Exception as exc:
        return EmailDispatchResult(
            status="Failed",
            details="SMTP delivery attempt failed.",
            error_details=str(exc),
        )
