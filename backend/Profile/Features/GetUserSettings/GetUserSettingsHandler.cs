using MediatR;
using Microsoft.EntityFrameworkCore;
using Profile.Persistence;
using Shared.Abstractions;
using Shared.OperationResults;

namespace Profile.Features.GetUserSettings;

public sealed class GetUserSettingsHandler : IRequestHandler<GetUserSettingsQuery, Result<GetUserSettingsResponse>>
{
    private readonly ProfileDbContext _dbContext;
    private readonly IUserInfoReader _userInfoReader;

    public GetUserSettingsHandler(ProfileDbContext dbContext, IUserInfoReader userInfoReader)
    {
        _dbContext = dbContext;
        _userInfoReader = userInfoReader;
    }

    public async Task<Result<GetUserSettingsResponse>> Handle(GetUserSettingsQuery request, CancellationToken cancellationToken)
    {
        var userInfoTask = _userInfoReader.GetByIdAsync(request.UserId, cancellationToken);
        var appSettingsTask = _dbContext.AppSettings
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.UserId == request.UserId, cancellationToken);

        await Task.WhenAll(userInfoTask, appSettingsTask);

        var userInfo = await userInfoTask;


        if (userInfo is null)
        {
            return Result<GetUserSettingsResponse>.Failure(Error.NotFound("User not found."));
        }

        var appSettings = await appSettingsTask;

        var effectiveAppLanguage = appSettings is null
            ? string.Empty
            : appSettings.IsOnboardingCompleted
                ? appSettings.GetEffectiveAppLanguage()
                : appSettings.AppLanguage;

        var response = new GetUserSettingsResponse(
            request.UserId,
            userInfo.Username,
            userInfo.Email,
            appSettings?.Timezone ?? "UTC",
            appSettings?.Theme ?? "system",
            effectiveAppLanguage,
            appSettings?.ActiveLanguagePair ?? string.Empty,
            appSettings?.DailyReminderTime ?? "09:00",
            appSettings?.IsOnboardingCompleted ?? false
        );

        return Result.Success(response);
    }
}
