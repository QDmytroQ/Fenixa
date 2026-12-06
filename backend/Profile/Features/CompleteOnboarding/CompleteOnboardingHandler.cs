using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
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
        RuleFor(x => x.AppLanguage).NotEmpty().MaximumLength(16);
        RuleFor(x => x.ActiveLanguagePair)
            .NotEmpty()
            .MaximumLength(LanguagePairConstants.MaxLength)
            .Matches(LanguagePairConstants.FormatPattern)
            .WithMessage("Active language pair must be in the format 'uk_en'.")
            .Must(HaveDistinctLanguages)
            .WithMessage("Learning and translation languages must be different.");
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
        var settings = await _dbContext.AppSettings
            .FirstOrDefaultAsync(s => s.UserId == request.UserId, cancellationToken);

        if (settings is not null && settings.IsOnboardingCompleted)
        {
            return Result.Failure(Error.Conflict("Onboarding has already been completed."));
        }

        var languageCodes = request.ActiveLanguagePair.Split('_');
        var languagePairExists = await _dbContext.LanguagePairs.AnyAsync(
            pair => pair.UserId == request.UserId
                && pair.LearningLanguage == languageCodes[0]
                && pair.TranslationLanguage == languageCodes[1],
            cancellationToken);

        if (!languagePairExists)
        {
            _dbContext.LanguagePairs.Add(new LanguagePair
            {
                Id = Guid.NewGuid(),
                UserId = request.UserId,
                LearningLanguage = languageCodes[0],
                TranslationLanguage = languageCodes[1],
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