using MediatR;
using Notifications.Domain;
using Shared.Messaging.IntegrationEvents;

public class UserEmailVerifiedIntegrationEventHandler : INotificationHandler<UserEmailVerifiedIntegrationEvent>
{
    private readonly IEmailSender _emailSender;
    private readonly ITemplateRenderer _templateRenderer;


    public UserEmailVerifiedIntegrationEventHandler(IEmailSender emailSender, ITemplateRenderer templateRenderer)
    {
        _emailSender = emailSender;
        _templateRenderer = templateRenderer;
    }

    public async Task Handle(UserEmailVerifiedIntegrationEvent request, CancellationToken cancellationToken)
    {

        var subject = "Welcome to Our Platform!";

        var model = new WelcomeEmailModel(
            UserName: request.Username
        );

        var templatePath = "Integration/EmailTemplates/WelcomeTemplate.html";
        var htmlBody = await _templateRenderer.RenderAsync(templatePath, model);

        var message = new EmailMessage(
            To: request.Email,
            Subject: subject,
            Body: htmlBody
        );

        await _emailSender.SendAsync(message, cancellationToken);
    }
}

public record WelcomeEmailModel(string UserName);