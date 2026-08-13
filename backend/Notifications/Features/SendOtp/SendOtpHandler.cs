using MediatR;
using Notifications.Domain;
using Shared.Domain.Enums;
using Shared.Contracts;

namespace Notifications.Features.SendOtp;
 


public class SendOtpHandler : IRequestHandler<SendOtpCommand>
{
    private readonly IEmailSender _emailSender;
    private readonly ITemplateRenderer _templateRenderer;

    public SendOtpHandler(IEmailSender emailSender, ITemplateRenderer templateRenderer)
    {
        _emailSender = emailSender;
        _templateRenderer = templateRenderer;
    }

    public async Task Handle(SendOtpCommand request, CancellationToken cancellationToken)
    {
        var subject = request.Purpose switch
        {
            OtpPurpose.EmailVerification => "Email Verification",
            OtpPurpose.TwoFactorAuth => "Your Login Code (2FA)",
            OtpPurpose.PasswordReset => "Password Reset Request",
            _ => "Your Verification Code"
        };

        var formattedExpiration = request.ExpiresAt.ToString("HH:mm");

        var model = new OtpEmailModel(
            UserName: request.Username,
            Code: request.Code,
            Purpose: request.Purpose.ToString(),
            ExpiresAt: formattedExpiration
        );

        var templatePath = "Features/SendOtp/OtpTemplate.html";
        var htmlBody = await _templateRenderer.RenderAsync(templatePath, model);

        var message = new EmailMessage(
            To: request.Email,
            Subject: subject,
            Body: htmlBody
        );

        await _emailSender.SendAsync(message, cancellationToken);
    }
}