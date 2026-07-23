using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Content.Persistence;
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

    public DeleteCardHandler(ContentDbContext context)
    {
        _context = context;
    }

    public async Task<Result> Handle(DeleteCardCommand request, CancellationToken cancellationToken)
    {
        var deletedRows = await _context.Cards
                .Where(c => c.Id == request.CardId && c.DeckId == request.DeckId && c.Deck.UserId == request.UserId)
                .ExecuteDeleteAsync(cancellationToken);

        if (deletedRows > 0)
        {
            return Result.Success();
        }

        var cardExists = await _context.Cards
            .AnyAsync(c => c.Id == request.CardId && c.DeckId == request.DeckId, cancellationToken);

        if (cardExists)
        {
            return Result.Failure(Error.Forbidden("You do not have permission to delete this card."));
        }

        return Result.Success();
    }
}
