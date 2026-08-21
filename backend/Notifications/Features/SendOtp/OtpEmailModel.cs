using System;
using System.Collections.Generic;
using System.Text;

namespace Notifications.Features.SendOtp
{
    public record OtpEmailModel(string Username, string Code, string Purpose, string ExpiresAt);
}
