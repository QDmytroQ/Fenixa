using MediatR;
using Notifications.Domain;
using Notifications.Integration.EmailTemplates;
using Shared.Messaging.IntegrationEvents;

namespace Notifications.Integration;

public class UserRegisteredIntegrationEventHandler
    : INotificationHandler<UserRegisteredIntegrationEvent>
{
    private readonly IEmailSender _emailSender;
    private readonly ITemplateRenderer _templateRenderer;

    public UserRegisteredIntegrationEventHandler(IEmailSender emailSender, ITemplateRenderer templateRenderer)
    {
        _emailSender = emailSender;
        _templateRenderer = templateRenderer;
    }

    public async Task Handle(UserRegisteredIntegrationEvent notification, CancellationToken cancellationToken)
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