using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Profile.Domain.Entities;
using Profile.Persistence;
using Shared.Domain;
using Shared.Infrastructure.Outbox;
using Shared.Messaging.IntegrationEvents;
using Shared.OperationResults;

namespace Profile.Features.LanguagePairs;

public sealed class CreateLanguagePairCommandValidator : AbstractValidator<CreateLanguagePairCommand>
{
    public CreateLanguagePairCommandValidator()
    {
        RuleFor(command => command.UserId).NotEmpty();
        RuleFor(command => command.LearningLanguage).Matches("^[a-z]{2}$");
        RuleFor(command => command.TranslationLanguage).Matches("^[a-z]{2}$");
        RuleFor(command => command)
            .Must(command => command.LearningLanguage != command.TranslationLanguage)
            .WithMessage("Learning and translation languages must be different.");
    }
}

public sealed class SetCurrentLanguagePairCommandValidator : AbstractValidator<SetCurrentLanguagePairCommand>
{
    public SetCurrentLanguagePairCommandValidator()
    {
        RuleFor(command => command.UserId).NotEmpty();
        RuleFor(command => command.LanguagePairId).NotEmpty();
    }
}

public sealed class GetLanguagePairsHandler : IRequestHandler<GetLanguagePairsQuery, Result<LanguagePairsResponse>>
{
    private readonly ProfileDbContext _dbContext;

    public GetLanguagePairsHandler(ProfileDbContext dbContext) => _dbContext = dbContext;

    public async Task<Result<LanguagePairsResponse>> Handle(GetLanguagePairsQuery request, CancellationToken cancellationToken)
    {
        var settings = await _dbContext.AppSettings
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.UserId == request.UserId, cancellationToken);

        if (settings is null)
        {
            return Result.Failure<LanguagePairsResponse>(Error.NotFound("User settings not found."));
        }

        return Result.Success(new LanguagePairsResponse(
            settings.ActiveLanguagePair,
            await GetItems(request.UserId, cancellationToken)));
    }

    private Task<List<LanguagePairResponse>> GetItems(Guid userId, CancellationToken cancellationToken) =>
        _dbContext.LanguagePairs
            .AsNoTracking()
            .Where(item => item.UserId == userId)
            .OrderBy(item => item.CreatedAt)
            .Select(item => new LanguagePairResponse(item.Id, item.LearningLanguage, item.TranslationLanguage))
            .ToListAsync(cancellationToken);
}

public sealed class CreateLanguagePairHandler : IRequestHandler<CreateLanguagePairCommand, Result<LanguagePairsResponse>>
{
    private readonly ProfileDbContext _dbContext;
    private readonly IPublisher _publisher;
    private readonly ILogger<CreateLanguagePairHandler> _logger;

    public CreateLanguagePairHandler(
        ProfileDbContext dbContext,
        IPublisher publisher,
        ILogger<CreateLanguagePairHandler> logger)
    {
        _dbContext = dbContext;
        _publisher = publisher;
        _logger = logger;
    }

    public async Task<Result<LanguagePairsResponse>> Handle(CreateLanguagePairCommand request, CancellationToken cancellationToken)
    {
        var settings = await _dbContext.AppSettings
            .FirstOrDefaultAsync(item => item.UserId == request.UserId, cancellationToken);

        if (settings is null)
        {
            return Result.Failure<LanguagePairsResponse>(Error.NotFound("User settings not found."));
        }

        var learningLanguage = request.LearningLanguage.ToLowerInvariant();
        var translationLanguage = request.TranslationLanguage.ToLowerInvariant();
        var pair = await _dbContext.LanguagePairs.FirstOrDefaultAsync(item =>
            item.UserId == request.UserId
            && item.LearningLanguage == learningLanguage
            && item.TranslationLanguage == translationLanguage,
            cancellationToken);

        var isNewPair = pair is null;
        if (pair is null)
        {
            pair = new LanguagePair
            {
                Id = Guid.NewGuid(),
                UserId = request.UserId,
                LearningLanguage = learningLanguage,
                TranslationLanguage = translationLanguage,
                CreatedAt = DateTimeOffset.UtcNow
            };
            _dbContext.LanguagePairs.Add(pair);
        }

        settings.ActiveLanguagePair = $"{learningLanguage}_{translationLanguage}";

        OutboxMessage? outboxMessage = null;
        LanguagePairCreatedIntegrationEvent? integrationEvent = null;

        if (isNewPair)
        {
            integrationEvent = new LanguagePairCreatedIntegrationEvent(request.UserId, settings.ActiveLanguagePair);
            outboxMessage = OutboxMessage.Create(integrationEvent);
            _dbContext.OutboxMessages.Add(outboxMessage);
        }

        await _dbContext.SaveChangesAsync(cancellationToken);

        if (outboxMessage is not null && integrationEvent is not null)
        {
            await _dbContext.TryDispatchImmediatelyAsync(
                outboxMessage,
                integrationEvent,
                _publisher,
                _logger,
                cancellationToken);
        }

        return Result.Success(new LanguagePairsResponse(
            settings.ActiveLanguagePair,
            await GetItems(request.UserId, cancellationToken)));
    }

    private Task<List<LanguagePairResponse>> GetItems(Guid userId, CancellationToken cancellationToken) =>
        _dbContext.LanguagePairs
            .AsNoTracking()
            .Where(item => item.UserId == userId)
            .OrderBy(item => item.CreatedAt)
            .Select(item => new LanguagePairResponse(item.Id, item.LearningLanguage, item.TranslationLanguage))
            .ToListAsync(cancellationToken);
}

public sealed class SetCurrentLanguagePairHandler : IRequestHandler<SetCurrentLanguagePairCommand, Result<LanguagePairsResponse>>
{
    private readonly ProfileDbContext _dbContext;

    public SetCurrentLanguagePairHandler(ProfileDbContext dbContext) => _dbContext = dbContext;

    public async Task<Result<LanguagePairsResponse>> Handle(SetCurrentLanguagePairCommand request, CancellationToken cancellationToken)
    {
        var settings = await _dbContext.AppSettings
            .FirstOrDefaultAsync(item => item.UserId == request.UserId, cancellationToken);
        var pair = await _dbContext.LanguagePairs
            .FirstOrDefaultAsync(item => item.Id == request.LanguagePairId && item.UserId == request.UserId, cancellationToken);

        if (settings is null || pair is null)
        {
            return Result.Failure<LanguagePairsResponse>(Error.NotFound("Language pair not found."));
        }

        settings.ActiveLanguagePair = $"{pair.LearningLanguage}_{pair.TranslationLanguage}";
        await _dbContext.SaveChangesAsync(cancellationToken);

        var items = await _dbContext.LanguagePairs
            .AsNoTracking()
            .Where(item => item.UserId == request.UserId)
            .OrderBy(item => item.CreatedAt)
            .Select(item => new LanguagePairResponse(item.Id, item.LearningLanguage, item.TranslationLanguage))
            .ToListAsync(cancellationToken);

        return Result.Success(new LanguagePairsResponse(settings.ActiveLanguagePair, items));
    }
}
