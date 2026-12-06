using Content.Domain.Constants;
using Content.Persistence;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Shared.Extensions;
using Shared.OperationResults;

namespace Content.Features.UpdateDeck;

public sealed class UpdateDeckCommandValidator : AbstractValidator<UpdateDeckCommand>
{
    public UpdateDeckCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
        RuleFor(x => x.DeckId).NotEmpty();

        When(x => x.Name is not null, () =>
        {
            RuleFor(x => x.Name!)
                .NotEmpty()
                .MaximumLength(DeckConstants.DeckNameMaxLength)
                .Matches(DeckConstants.DeckNamePattern)
                .WithMessage("Deck name contains invalid characters.");
        });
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
        var deck = await _context.Decks.FirstOrDefaultAsync(
            d => d.Id == request.DeckId && d.UserId == request.UserId,
            cancellationToken);

        if (deck == null)
        {
            return Result.Failure(Error.NotFound("A deck was not found."));
        }

        if (deck.IsMain)
        {
            return Result.Failure(Error.Forbidden("Main deck cannot be modified."));
        }

        if (request.Name is not null)
        {
            var normalizedName = request.Name.CleanSpaces();

            if (string.Equals(normalizedName, DeckConstants.MainDeckName, StringComparison.OrdinalIgnoreCase))
            {
                return Result.Failure(Error.Validation($"Deck name '{DeckConstants.MainDeckName}' is reserved."));
            }

            if (!string.Equals(deck.Name, normalizedName, StringComparison.OrdinalIgnoreCase))
            {
                var isNameTaken = await _context.Decks.AsNoTracking()
                    .AnyAsync(
                        d => d.UserId == request.UserId
                            && d.ActiveLanguagePair == deck.ActiveLanguagePair
                            && d.Name == normalizedName,
                        cancellationToken);

                if (isNameTaken)
                {
                    return Result.Failure(Error.Conflict("A deck with that name already exists."));
                }

                deck.Name = normalizedName;
            }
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
            return Result.Failure(Error.Conflict("A deck with that name already exists."));
        }

        return Result.Success();
    }
}
