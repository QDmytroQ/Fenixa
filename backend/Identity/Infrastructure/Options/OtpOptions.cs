using Shared.Domain.Enums;

namespace Identity.Infrastructure.Options
{
    public class OtpOptions
    {
        public Dictionary<OtpPurpose, TimeSpan> Lifetimes { get; set; } = new();

        public TimeSpan DefaultLifetime { get; set; } = TimeSpan.FromMinutes(5);
    }
}
