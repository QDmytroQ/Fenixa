using MediatR;
using Shared.Domain.Enums;

namespace Shared.Contracts
{
    public record SendOtpCommand(
        string Email,
        string Username,
        string Code,
        OtpPurpose Purpose,
        DateTimeOffset ExpiresAt) : IRequest;
}
