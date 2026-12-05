using MediatR;
using Notifications.Domain;
using Notifications.Integration.EmailTemplates;
using Shared.Messaging.IntegrationEvents;

public class PasswordResetInitiatedIntegrationEventHandler
    : INotificationHandler<PasswordResetInitiatedIntegrationEvent>
{
    private readonly IEmailSender _emailSender;
    private readonly ITemplateRenderer _templateRenderer;

    public PasswordResetInitiatedIntegrationEventHandler(IEmailSender emailSender, ITemplateRenderer templateRenderer)
    {
        _emailSender = emailSender;
        _templateRenderer = templateRenderer;
    }

    public async Task Handle(PasswordResetInitiatedIntegrationEvent notification, CancellationToken cancellationToken)
    {
        var model = new EmailTemplateData(
            Username: notification.Username,
            Code: notification.Code,
            Purpose: "Password Reset",
            ExpiresAt: notification.ExpiresAt.ToString("HH:mm")
        );

        var templatePath = "Integration/EmailTemplates/PasswordResetTemplate.html";
        var htmlBody = await _templateRenderer.RenderAsync(templatePath, model);

        var message = new EmailMessage(
            To: notification.Email,
            Subject: "Password Reset Request",
            Body: htmlBody
        );

        await _emailSender.SendAsync(message, cancellationToken);
    }
}