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
        var deletedRows = await _context.Decks
               .Where(d => d.Id == request.DeckId && d.UserId == request.UserId)
               .ExecuteDeleteAsync(cancellationToken);

        if (deletedRows == 0)
        {
            return Result.Failure(Error.NotFound("Deck not found."));
        }

        return Result.Success();
    }
}
