using Content.Persistence;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Shared.OperationResults;

namespace Content.Features.DeleteDeck;

public sealed class DeleteDeckCommandValidator : AbstractValidator<DeleteDeckCommand>
{
    public DeleteDeckCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
        RuleFor(x => x.DeckId).NotEmpty();
    }
}

public sealed class DeleteDeckHandler : IRequestHandler<DeleteDeckCommand, Result>
{
    private readonly ContentDbContext _context;

    public DeleteDeckHandler(ContentDbContext context)
    {
        _context = context;
    }
    public async Task<Result> Handle(DeleteDeckCommand request, CancellationToken cancellationToken)
    {
        var deck = await _context.Decks
            .AsNoTracking()
            .Where(d => d.Id == request.DeckId && d.UserId == request.UserId)
            .Select(d => new { d.Id, d.IsMain })
            .FirstOrDefaultAsync(cancellationToken);

        if (deck is null)
        {
            return Result.Failure(Error.NotFound("Deck not found."));
        }

        if (deck.IsMain)
        {
            return Result.Failure(Error.Forbidden("Main deck cannot be deleted."));
        }

        await _context.Decks
            .Where(d => d.Id == request.DeckId && d.UserId == request.UserId && !d.IsMain)
            .ExecuteDeleteAsync(cancellationToken);

        return Result.Success();
    }
}
