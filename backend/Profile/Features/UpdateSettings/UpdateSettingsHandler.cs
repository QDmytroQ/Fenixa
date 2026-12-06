using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Profile.Persistence;
using Shared.Domain.Constants;
using Shared.OperationResults;

namespace Profile.Features.UpdateSettings;

public sealed class UpdateSettingsCommandValidator : AbstractValidator<UpdateSettingsCommand>
{
    public UpdateSettingsCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();

        When(x => x.Theme is not null, () =>
        {
            RuleFor(x => x.Theme!)
                .Must(t => t is "system" or "light" or "dark")
                .WithMessage("Theme must be 'system', 'light', or 'dark'.");
        });

        When(x => x.ActiveLanguagePair is not null, () =>
        {
            RuleFor(x => x.ActiveLanguagePair!)
                .NotEmpty()
                .MaximumLength(LanguagePairConstants.MaxLength)
                .Matches(LanguagePairConstants.FormatPattern)
                .WithMessage("Active language pair must be in the format 'uk_en'.")
                .Must(HaveDistinctLanguages)
                .WithMessage("Learning and translation languages must be different.");
        });
    }

    private static bool HaveDistinctLanguages(string? pair)
    {
        if (string.IsNullOrWhiteSpace(pair))
        {
            return true;
        }

        var parts = pair.Split('_');
        return parts.Length != 2 || !string.Equals(parts[0], parts[1], StringComparison.OrdinalIgnoreCase);
    }
}

public sealed class UpdateSettingsHandler : IRequestHandler<UpdateSettingsCommand, Result>
{
    private readonly ProfileDbContext _dbContext;

    public UpdateSettingsHandler(ProfileDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<Result> Handle(UpdateSettingsCommand request, CancellationToken cancellationToken)
    {
        var settings = await _dbContext.AppSettings
            .FirstOrDefaultAsync(s => s.UserId == request.UserId, cancellationToken);

        if (settings is null)
        {
            return Result.Failure(Error.NotFound("User settings not found."));
        }

        if (request.Timezone is not null)
        {
            settings.Timezone = request.Timezone;
        }

        if (request.Theme is not null)
        {
            settings.Theme = request.Theme;
        }

        if (request.AppLanguage is not null)
        {
            settings.AppLanguage = request.AppLanguage;
        }

        if (request.ActiveLanguagePair is not null)
        {
            var languageCodes = request.ActiveLanguagePair.Split('_');
            var languagePairExists = await _dbContext.LanguagePairs.AnyAsync(pair =>
                pair.UserId == request.UserId
                && pair.LearningLanguage == languageCodes[0]
                && pair.TranslationLanguage == languageCodes[1],
                cancellationToken);

            if (!languagePairExists)
            {
                return Result.Failure(Error.Validation("Active language pair must exist for the user."));
            }

            settings.ActiveLanguagePair = request.ActiveLanguagePair;
        }

        if (request.DailyReminderTime is not null)
        {
            settings.DailyReminderTime = request.DailyReminderTime;
        }

        await _dbContext.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }
}
