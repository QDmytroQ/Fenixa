using Content.Domain.Entities;
using Content.Features.Shared;
using Content.Infrastructure;
using Content.Persistence;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Shared.Domain;
using Shared.Extensions;
using Shared.Infrastructure.Outbox;
using Shared.Messaging.IntegrationEvents;
using Shared.OperationResults;

namespace Content.Features.UpdateCard;

public sealed class UpdateCardCommandValidator : BaseCardCommandValidator<UpdateCardCommand>
{
    public UpdateCardCommandValidator()
    {
        RuleFor(x => x.CardId).NotEmpty();
        RuleFor(x => x.DeckId).NotEmpty();

        RuleFor(x => x.FrontText)
            .NotEmpty()
            .MaximumLength(FrontTextMaxLength)
            .When(x => x.FrontText is not null);

        RuleFor(x => x.BackText)
            .NotEmpty()
            .MaximumLength(BackTextMaxLength)
            .When(x => x.BackText is not null);
    }
}

public sealed class UpdateCardHandler : IRequestHandler<UpdateCardCommand, Result>
{
    private readonly ContentDbContext _context;
    private readonly ITagService _tagService;
    private readonly IPublisher _publisher;
    private readonly ILogger<UpdateCardHandler> _logger;

    public UpdateCardHandler(
        ContentDbContext context,
        ITagService tagService,
        IPublisher publisher,
        ILogger<UpdateCardHandler> logger)
    {
        _context = context;
        _tagService = tagService;
        _publisher = publisher;
        _logger = logger;
    }

    public async Task<Result> Handle(UpdateCardCommand request, CancellationToken cancellationToken)
    {
        var card = await _context.Cards
            .Include(c => c.Deck)
            .Include(c => c.CardTags)
            .FirstOrDefaultAsync(
                c => c.Id == request.CardId && c.DeckId == request.DeckId && c.Deck.UserId == request.UserId,
                cancellationToken);

        if (card is null)
        {
            return Result.Failure(Error.NotFound("Card was not found"));
        }

        if (request.FrontText is not null)
        {
            var normalizedFrontText = request.FrontText.CleanSpaces();

            if (!string.Equals(card.FrontText, normalizedFrontText, StringComparison.OrdinalIgnoreCase))
            {
                var isNameTaken = await _context.Cards
                    .AnyAsync(c => c.FrontText == normalizedFrontText && c.DeckId == request.DeckId, cancellationToken);

                if (isNameTaken)
                {
                    return Result.Failure(Error.Conflict($"Card with Front Text: '{normalizedFrontText}' already exists in the deck."));
                }
            }
        }

        var updateResult = card.UpdateDetails(
            request.FrontText,
            request.BackText,
            request.ContextExample,
            request.AudioUrl,
            request.ImageUrl);

        var tagsChanged = false;
        if (request.TagNames is not null)
        {
            var tagsResult = await _tagService.PrepareTagsAsync(request.TagNames, cancellationToken);
            if (tagsResult.IsFailure)
            {
                return Result.Failure(tagsResult.Error);
            }

            tagsChanged = card.SyncTags(tagsResult.Value);
        }

        var shouldResetProgress = request.ResetProgress && card.Deck.IsMain;

        if (!updateResult.HasChanges && !tagsChanged && !shouldResetProgress)
        {
            return Result.Success();
        }

        OutboxMessage? outboxMessage = null;
        CardChangedLearningData? learningChangedEvent = null;

        if (shouldResetProgress)
        {
            learningChangedEvent = new CardChangedLearningData(card.Id);
            outboxMessage = OutboxMessage.Create(learningChangedEvent);
            _context.OutboxMessages.Add(outboxMessage);
        }

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (DbUpdateExceptionExtensions.IsUniqueConstraintViolation(ex))
        {
            return Result.Failure(Error.Conflict("Failed to save changes due to a conflict. A card with this text might have just been created."));
        }

        if (outboxMessage is not null && learningChangedEvent is not null)
        {
            await _context.TryDispatchImmediatelyAsync(
                outboxMessage,
                learningChangedEvent,
                _publisher,
                _logger,
                cancellationToken);
        }

        return Result.Success();
    }
}
