using MediatR;
using Notifications.Domain;
using Notifications.Integration.EmailTemplates;
using Shared.Messaging.IntegrationEvents;

public class TwoFactorChallengeInitiatedIntegrationEventHandler
    : INotificationHandler<TwoFactorChallengeInitiatedIntegrationEvent>
{
    private readonly IEmailSender _emailSender;
    private readonly ITemplateRenderer _templateRenderer;

    public TwoFactorChallengeInitiatedIntegrationEventHandler(IEmailSender emailSender, ITemplateRenderer templateRenderer)
    {
        _emailSender = emailSender;
        _templateRenderer = templateRenderer;
    }

    public async Task Handle(TwoFactorChallengeInitiatedIntegrationEvent notification, CancellationToken cancellationToken)
    {
        var model = new EmailTemplateData(
            Username: notification.Username,
            Code: notification.Code,
            Purpose: "Two-Factor Authentication",
            ExpiresAt: notification.ExpiresAt.ToString("HH:mm")
        );

        var templatePath = "Integration/EmailTemplates/TFA_Template.html";
        var htmlBody = await _templateRenderer.RenderAsync(templatePath, model);

        var message = new EmailMessage(
            To: notification.Email,
            Subject: "Your Login Code (2FA)",
            Body: htmlBody
        );

        await _emailSender.SendAsync(message, cancellationToken);
    }
}