using Content.Persistence;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Shared.Domain;
using Shared.Infrastructure.Outbox;
using Shared.Messaging.IntegrationEvents;
using Shared.OperationResults;

namespace Content.Features.DeleteCard;

public sealed class DeleteCardCommandValidator : AbstractValidator<DeleteCardCommand>
{
    public DeleteCardCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
        RuleFor(x => x.DeckId).NotEmpty();
        RuleFor(x => x.CardId).NotEmpty();
    }
}

public sealed class DeleteCardHandler : IRequestHandler<DeleteCardCommand, Result>
{
    private readonly ContentDbContext _context;
    private readonly IPublisher _publisher;
    private readonly ILogger<DeleteCardHandler> _logger;

    public DeleteCardHandler(
        ContentDbContext context,
        IPublisher publisher,
        ILogger<DeleteCardHandler> logger)
    {
        _context = context;
        _publisher = publisher;
        _logger = logger;
    }

    public async Task<Result> Handle(DeleteCardCommand request, CancellationToken cancellationToken)
    {
        var cardInfo = await _context.Cards
            .AsNoTracking()
            .Where(c => c.Id == request.CardId && c.DeckId == request.DeckId)
            .Select(c => new { c.Id, c.Deck.UserId, c.Deck.IsMain })
            .FirstOrDefaultAsync(cancellationToken);

        if (cardInfo is null)
        {
            return Result.Failure(Error.NotFound("Card was not found."));
        }

        if (cardInfo.UserId != request.UserId)
        {
            return Result.Failure(Error.Forbidden("You do not have permission to delete this card."));
        }

        if (!cardInfo.IsMain)
        {
            var deleted = await _context.Cards
                .Where(c => c.Id == request.CardId && c.DeckId == request.DeckId && c.Deck.UserId == request.UserId)
                .ExecuteDeleteAsync(cancellationToken);

            return deleted == 0
                ? Result.Failure(Error.NotFound("Card was not found."))
                : Result.Success();
        }

        var integrationEvent = new CardsDeletedIntegrationEvent(request.UserId, [request.CardId]);
        var outboxMessage = OutboxMessage.Create(integrationEvent);

        await using var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);

        var deletedRows = await _context.Cards
            .Where(c => c.Id == request.CardId && c.DeckId == request.DeckId && c.Deck.UserId == request.UserId)
            .ExecuteDeleteAsync(cancellationToken);

        if (deletedRows == 0)
        {
            await transaction.RollbackAsync(cancellationToken);
            return Result.Failure(Error.NotFound("Card was not found."));
        }

        _context.OutboxMessages.Add(outboxMessage);
        await _context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        await _context.TryDispatchImmediatelyAsync(
            outboxMessage,
            integrationEvent,
            _publisher,
            _logger,
            cancellationToken);

        return Result.Success();
    }
}
