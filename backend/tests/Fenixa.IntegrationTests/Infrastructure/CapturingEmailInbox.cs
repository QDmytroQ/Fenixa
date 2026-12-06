using System.Collections.Concurrent;
using Notifications.Domain;
using Notifications.Integration.EmailTemplates;

namespace Fenixa.IntegrationTests.Infrastructure;

public sealed class CapturingEmailInbox : IEmailSender, ITemplateRenderer
{
    private readonly ConcurrentQueue<EmailMessage> _messages = new();

    public IReadOnlyCollection<EmailMessage> Messages => _messages.ToArray();

    public Task<string> RenderAsync<TModel>(string templatePath, TModel model)
    {
        if (model is EmailTemplateData otpModel)
        {
            return Task.FromResult(
                $"OTP:{otpModel.Code}|Purpose:{otpModel.Purpose}|User:{otpModel.Username}|Template:{templatePath}");
        }

        return Task.FromResult($"Rendered:{templatePath}:{model}");
    }

    public Task SendAsync(EmailMessage message, CancellationToken cancellationToken = default)
    {
        _messages.Enqueue(message);
        return Task.CompletedTask;
    }

    public string GetLatestOtpForEmail(string email)
    {
        var latest = _messages
            .LastOrDefault(m => string.Equals(m.To, email, StringComparison.OrdinalIgnoreCase)
                                && m.Body.StartsWith("OTP:", StringComparison.Ordinal))
            ?? throw new InvalidOperationException($"No OTP email was captured for '{email}'.");

        var firstSegment = latest.Body.Split('|')[0];
        return firstSegment["OTP:".Length..];
    }
}
