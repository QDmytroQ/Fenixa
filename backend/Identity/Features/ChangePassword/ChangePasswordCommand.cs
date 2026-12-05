using MediatR;
using Shared.OperationResults;

namespace Identity.Features.ChangePassword;

public sealed record ChangePasswordCommand(
    Guid UserId,
    string CurrentPassword,
    string NewPassword,
    string ConfirmNewPassword) : IRequest<Result<ChangePasswordAuthResult>>;

public sealed record ChangePasswordAuthResult(
    string AccessToken,
    DateTimeOffset AccessExpires,
    string RawRefreshToken,
    DateTimeOffset RefreshExpires);
