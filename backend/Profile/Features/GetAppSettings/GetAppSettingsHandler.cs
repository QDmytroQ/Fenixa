using MediatR;
using Microsoft.EntityFrameworkCore;
using Profile.Domain.Entities;
using Profile.Persistence;
using Shared.OperationResults;

namespace Profile.Features.GetAppSettings;

public sealed class GetAppSettingsHandler : IRequestHandler<GetAppSettingsQuery, Result<AppSettings>>
{
    private readonly ProfileDbContext _dbContext;

    public GetAppSettingsHandler(ProfileDbContext profileDbContext)
    {
        _dbContext = profileDbContext;
    }

    public async Task<Result<AppSettings>> Handle(GetAppSettingsQuery request, CancellationToken cancellationToken)
    {
        var appSettings = await _dbContext.AppSettings
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.UserId == request.UserId, cancellationToken);

        if (appSettings is null)
        {
            appSettings = new AppSettings
            {
                UserId = request.UserId,
                Timezone = "UTC",
                Theme = "system",
                AppLanguage = string.Empty,
                ActiveLanguagePair = string.Empty,
                DailyReminderTime = "09:00",
                IsOnboardingCompleted = false
            };
            return Result.Success(appSettings);
        }

        if (appSettings.IsOnboardingCompleted)
        {
            appSettings.AppLanguage = appSettings.GetEffectiveAppLanguage();
        }

        return Result.Success(appSettings);
    }
}
