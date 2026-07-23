using Content.Domain.Constants;
using Content.Domain.Entities;
using Content.Features.CreateDeck;
using Content.Persistence;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Shared.Extensions;
using Shared.OperationResults;
using System.Text.RegularExpressions;

namespace Content.Features.UpdateDeck;

public sealed class UpdateDeckCommandValidator : AbstractValidator<UpdateDeckCommand>
{
    public UpdateDeckCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
        RuleFor(x => x.DeckId).NotEmpty();
        RuleFor(x => x.Name).NotEmpty().MaximumLength(DeckConstants.DeckNameMaxLength).When(x =>x.Name is not null);

    }
}

public sealed class UpdateDeckHandler : IRequestHandler<UpdateDeckCommand, Result>
{
    private readonly ContentDbContext _context;

    public UpdateDeckHandler(ContentDbContext context)
    {
        _context = context;
    }

    public async Task<Result> Handle(UpdateDeckCommand request, CancellationToken cancellationToken)
    {
        var normalizedName = request.Name.CleanSpaces();

        var deck = await _context.Decks.FirstOrDefaultAsync(d => d.Id == request.DeckId && d.UserId == request.UserId, cancellationToken);

        if (deck == null)
        {
            return Result.Failure(Error.NotFound("A deck was not found."));
        }

        if (!string.Equals(deck.Name, normalizedName, StringComparison.OrdinalIgnoreCase))
        {
            var isNameTaken = await _context.Decks.AsNoTracking()
                .AnyAsync(d => d.Name == normalizedName && d.UserId == request.UserId, cancellationToken);

            if (isNameTaken)
            {
                return Result.Failure(Error.Conflict("A deck with that name already exists."));
            }

            deck.Name = normalizedName;
        }

        if (request.IsPublic.HasValue)
        {
            deck.IsPublic = request.IsPublic.Value;
        }

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (DbUpdateExceptionExtensions.IsUniqueConstraintViolation(ex))
        {
            var deckId = await _context.Decks.FirstOrDefaultAsync(d => d.Name == request.Name && d.UserId == request.UserId, cancellationToken);
            if (deckId != null && deckId.Id != Guid.Empty)
            {
                return Result.Success(new CreateDeckResponse(deckId.Id));
            }
            return Result.Failure(Error.Conflict("Failed to create a deck"));
        }

        return Result.Success();
    }
}
