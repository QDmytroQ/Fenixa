using System;
using System.Collections.Generic;
using System.Text;

namespace Notifications.Features.SendOtp
{
    public record OtpEmailModel(string UserName, string Code, string Purpose, string ExpiresAt);
}
