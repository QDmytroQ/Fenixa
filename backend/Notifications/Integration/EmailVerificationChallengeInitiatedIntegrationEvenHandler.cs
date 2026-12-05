using MediatR;
using Notifications.Domain;
using Notifications.Integration.EmailTemplates;
using Shared.Messaging.IntegrationEvents;

namespace Notifications.Integration;

public class EmailVerificationChallengeInitiatedIntegrationEvenHandler
    : INotificationHandler<EmailVerificationChallengeInitiatedIntegrationEvent>
{
    private readonly IEmailSender _emailSender;
    private readonly ITemplateRenderer _templateRenderer;
    public EmailVerificationChallengeInitiatedIntegrationEvenHandler(IEmailSender emailSender, ITemplateRenderer templateRenderer)
    {
        _emailSender = emailSender;
        _templateRenderer = templateRenderer;
    }
    public async Task Handle(EmailVerificationChallengeInitiatedIntegrationEvent notification, CancellationToken cancellationToken)
    {
        var model = new EmailTemplateData(
            Username: notification.Username,
            Code: notification.Code,
            Purpose: "Email Verification",
            ExpiresAt: notification.ExpiresAt.ToString("HH:mm")
        );
        var templatePath = "Integration/EmailTemplates/EmailVerificationTemplate.html";
        var htmlBody = await _templateRenderer.RenderAsync(templatePath, model);
        var message = new EmailMessage(
            To: notification.Email,
            Subject: "Email Verification",
            Body: htmlBody
        );
        await _emailSender.SendAsync(message, cancellationToken);
    }
}