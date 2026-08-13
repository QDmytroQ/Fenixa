using MediatR;
using Notifications.Domain;
using Shared.Contracts;

public class SendWelcomeHandler : IRequestHandler<SendWelcomeCommand>
{
    private readonly IEmailSender _emailSender;
    private readonly ITemplateRenderer _templateRenderer;

    public SendWelcomeHandler(IEmailSender emailSender, ITemplateRenderer templateRenderer)
    {
        _emailSender = emailSender;
        _templateRenderer = templateRenderer;
    }

    public async Task Handle(SendWelcomeCommand request, CancellationToken cancellationToken)
    {

        var subject = "Welcome to Our Platform!";

        var model = new WelcomeEmailModel(
            UserName: request.Username
        );

        var templatePath = "Features/SendWelcome/WelcomeTemplate.html";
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