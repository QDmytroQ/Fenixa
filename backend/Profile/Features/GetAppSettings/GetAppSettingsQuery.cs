using Shared.OperationResults;
using MediatR;

namespace Profile.Features.GetAppSettings
{
public sealed record GetAppSettingsQuery(Guid UserId) : IRequest<Result<Profile.Domain.Entities.AppSettings>>;
}
