using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Profile.Domain.Constants;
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

        When(x => x.AppLanguage is not null, () =>
        {
            RuleFor(x => x.AppLanguage!)
                .NotEmpty()
                .MaximumLength(16)
                .Must(SupportedLanguages.IsSupported)
                .WithMessage("Interface language must be one of: 'en', 'fr', 'uk'.");
        });

        When(x => x.ActiveLanguagePair is not null, () =>
        {
            RuleFor(x => x.ActiveLanguagePair!)
                .NotEmpty()
                .MaximumLength(LanguagePairConstants.MaxLength)
                .Matches(LanguagePairConstants.FormatPattern)
                .WithMessage("Active language pair must be in the format 'uk_en'.")
                .Must(HaveDistinctLanguages)
                .WithMessage("Learning and translation languages must be different.")
                .Must(HaveSupportedLanguages)
                .WithMessage("Supported languages are 'en', 'fr', and 'uk'.");
        });

        When(
            x => x.AppLanguage is not null
                && x.ActiveLanguagePair is not null
                && SupportedLanguages.IsSupported(x.AppLanguage)
                && SupportedLanguages.TryParseSupportedPair(x.ActiveLanguagePair, out _, out _),
            () =>
            {
                RuleFor(x => x)
                    .Must(x => SupportedLanguages.BelongsToPair(x.AppLanguage!, x.ActiveLanguagePair!))
                    .OverridePropertyName(nameof(UpdateSettingsCommand.AppLanguage))
                    .WithMessage("Interface language must belong to the active language pair.");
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

    private static bool HaveSupportedLanguages(string? pair)
    {
        if (string.IsNullOrWhiteSpace(pair))
        {
            return true;
        }

        var parts = pair.Split('_');
        return parts.Length != 2
            || (SupportedLanguages.IsSupported(parts[0]) && SupportedLanguages.IsSupported(parts[1]));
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

        if (request.ActiveLanguagePair is not null)
        {
            if (!SupportedLanguages.TryParseSupportedPair(request.ActiveLanguagePair, out var learning, out var translation))
            {
                return Result.Failure(Error.Validation("Supported languages are 'en', 'fr', and 'uk'."));
            }

            var languagePairExists = await _dbContext.LanguagePairs.AnyAsync(pair =>
                pair.UserId == request.UserId
                && pair.LearningLanguage == learning
                && pair.TranslationLanguage == translation,
                cancellationToken);

            if (!languagePairExists)
            {
                return Result.Failure(Error.Validation("Active language pair must exist for the user."));
            }

            if (request.AppLanguage is null)
            {
                settings.ApplyActiveLanguagePair(learning, translation);
            }
            else
            {
                if (!SupportedLanguages.BelongsToPair(request.AppLanguage, request.ActiveLanguagePair))
                {
                    return Result.Failure(Error.Validation("Interface language must belong to the active language pair."));
                }

                settings.ActiveLanguagePair = request.ActiveLanguagePair;
                settings.AppLanguage = request.AppLanguage;
            }
        }
        else if (request.AppLanguage is not null)
        {
            if (string.IsNullOrWhiteSpace(settings.ActiveLanguagePair)
                || !SupportedLanguages.BelongsToPair(request.AppLanguage, settings.ActiveLanguagePair))
            {
                return Result.Failure(Error.Validation("Interface language must belong to the active language pair."));
            }

            settings.AppLanguage = request.AppLanguage;
        }

        if (request.Timezone is not null)
        {
            settings.Timezone = request.Timezone;
        }

        if (request.Theme is not null)
        {
            settings.Theme = request.Theme;
        }

        if (request.DailyReminderTime is not null)
        {
            settings.DailyReminderTime = request.DailyReminderTime;
        }

        await _dbContext.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }
}
