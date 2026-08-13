using System;
using System.Collections.Generic;
using System.Text;

namespace Notifications.Infrastructure
{
    using MailKit.Net.Smtp;
    using Microsoft.AspNetCore.Builder.Extensions;
    using Microsoft.Extensions.Options;
    using MimeKit;
    using Notifications.Domain;

    public class MailKitEmailSender : IEmailSender
    {
        private readonly SmtpOptions _smtpOptions;

        public MailKitEmailSender(IOptions<SmtpOptions> options)
        {
            _smtpOptions = options.Value;
        }

        public async Task SendAsync(EmailMessage message, CancellationToken cancellationToken = default)
        {
            var mimeMessage = new MimeMessage();
            mimeMessage.To.Add(MailboxAddress.Parse(message.To));

            mimeMessage.From.Add(new MailboxAddress("No Reply", _smtpOptions.Username));
            mimeMessage.Subject = message.Subject;

            var bodyBuilder = new BodyBuilder { HtmlBody = message.Body };
            mimeMessage.Body = bodyBuilder.ToMessageBody();

            using var client = new SmtpClient();

            await client.ConnectAsync(_smtpOptions.Host, _smtpOptions.Port,
                MailKit.Security.SecureSocketOptions.StartTls, cancellationToken);

            await client.AuthenticateAsync(_smtpOptions.Username, _smtpOptions.Password, cancellationToken);

            await client.SendAsync(mimeMessage, cancellationToken);
            await client.DisconnectAsync(true, cancellationToken);
        }
    }
}
