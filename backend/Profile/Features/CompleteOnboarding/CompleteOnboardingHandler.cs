using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Profile.Domain.Constants;
using Profile.Domain.Entities;
using Profile.Persistence;
using Shared.Domain.Constants;
using Shared.Infrastructure.Outbox;
using Shared.Messaging.IntegrationEvents;
using Shared.Domain;
using Shared.OperationResults;

namespace Profile.Features.CompleteOnboarding;

public sealed class CompleteOnboardingCommandValidator : AbstractValidator<CompleteOnboardingCommand>
{
    public CompleteOnboardingCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
        RuleFor(x => x.Timezone).NotEmpty().MaximumLength(64);
        RuleFor(x => x.Theme)
            .NotEmpty()
            .MaximumLength(32)
            .Must(t => t is "system" or "light" or "dark")
            .WithMessage("Theme must be 'system', 'light', or 'dark'.");
        RuleFor(x => x.AppLanguage)
            .NotEmpty()
            .MaximumLength(16)
            .Must(SupportedLanguages.IsSupported)
            .WithMessage("Interface language must be one of: 'en', 'fr', 'uk'.");
        RuleFor(x => x.ActiveLanguagePair)
            .NotEmpty()
            .MaximumLength(LanguagePairConstants.MaxLength)
            .Matches(LanguagePairConstants.FormatPattern)
            .WithMessage("Active language pair must be in the format 'uk_en'.")
            .Must(HaveDistinctLanguages)
            .WithMessage("Learning and translation languages must be different.")
            .Must(HaveSupportedLanguages)
            .WithMessage("Supported languages are 'en', 'fr', and 'uk'.");

        When(
            cmd => SupportedLanguages.IsSupported(cmd.AppLanguage)
                && SupportedLanguages.TryParseSupportedPair(cmd.ActiveLanguagePair, out _, out _),
            () =>
            {
                RuleFor(cmd => cmd)
                    .Must(cmd => SupportedLanguages.BelongsToPair(cmd.AppLanguage, cmd.ActiveLanguagePair))
                    .OverridePropertyName(nameof(CompleteOnboardingCommand.AppLanguage))
                    .WithMessage("Interface language must belong to the active language pair.");
            });

        RuleFor(x => x.DailyReminderTime).NotEmpty().MaximumLength(8);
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

public sealed class CompleteOnboardingHandler : IRequestHandler<CompleteOnboardingCommand, Result>
{
    private readonly ProfileDbContext _dbContext;
    private readonly IPublisher _publisher;
    private readonly ILogger<CompleteOnboardingHandler> _logger;

    public CompleteOnboardingHandler(
        ProfileDbContext dbContext,
        IPublisher publisher,
        ILogger<CompleteOnboardingHandler> logger)
    {
        _dbContext = dbContext;
        _publisher = publisher;
        _logger = logger;
    }

    public async Task<Result> Handle(CompleteOnboardingCommand request, CancellationToken cancellationToken)
    {
        if (!SupportedLanguages.TryParseSupportedPair(request.ActiveLanguagePair, out var learningLanguage, out var translationLanguage))
        {
            return Result.Failure(Error.Validation("Supported languages are 'en', 'fr', and 'uk'."));
        }

        if (!SupportedLanguages.BelongsToPair(request.AppLanguage, request.ActiveLanguagePair))
        {
            return Result.Failure(Error.Validation("Interface language must belong to the active language pair."));
        }

        var settings = await _dbContext.AppSettings
            .FirstOrDefaultAsync(s => s.UserId == request.UserId, cancellationToken);

        if (settings is not null && settings.IsOnboardingCompleted)
        {
            return Result.Failure(Error.Conflict("Onboarding has already been completed."));
        }

        var languagePairExists = await _dbContext.LanguagePairs.AnyAsync(
            pair => pair.UserId == request.UserId
                && pair.LearningLanguage == learningLanguage
                && pair.TranslationLanguage == translationLanguage,
            cancellationToken);

        if (!languagePairExists)
        {
            _dbContext.LanguagePairs.Add(new LanguagePair
            {
                Id = Guid.NewGuid(),
                UserId = request.UserId,
                LearningLanguage = learningLanguage,
                TranslationLanguage = translationLanguage,
                CreatedAt = DateTimeOffset.UtcNow
            });
        }

        settings ??= new AppSettings
        {
            UserId = request.UserId
        };

        settings.Timezone = request.Timezone;
        settings.Theme = request.Theme;
        settings.AppLanguage = request.AppLanguage;
        settings.ActiveLanguagePair = request.ActiveLanguagePair;
        settings.DailyReminderTime = request.DailyReminderTime;
        settings.IsOnboardingCompleted = true;

        if (_dbContext.Entry(settings).State == EntityState.Detached)
        {
            _dbContext.AppSettings.Add(settings);
        }

        var onboardingCompletedEvent = new OnboardingCompletedIntegrationEvent(request.UserId, request.ActiveLanguagePair);

        var outboxMessage = OutboxMessage.Create(onboardingCompletedEvent);
        _dbContext.OutboxMessages.Add(outboxMessage);
        await _dbContext.SaveChangesAsync(cancellationToken);

        await _dbContext.TryDispatchImmediatelyAsync(
            outboxMessage,
            onboardingCompletedEvent,
            _publisher,
            _logger,
            cancellationToken);

        return Result.Success();
    }
}