using Content.Domain.Constants;
using Content.Domain.Entities;
using Content.Persistence;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Shared.Extensions;
using Shared.OperationResults;
using System.Text.RegularExpressions;

namespace Content.Features.CreateDeck;

public sealed class CreateDeckCommandValidator : AbstractValidator<CreateDeckCommand>
{
    public CreateDeckCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
        RuleFor(x => x.Name)
            .NotEmpty()
            .MaximumLength(DeckConstants.DeckNameMaxLength).WithMessage($"Deck name must not exceed {DeckConstants.DeckNameMaxLength} characters.")
            .Matches(@"^\p{L}+$")
            .WithMessage("Deck name must contain only letters.");
        RuleFor(x => x.ActiveLanguagePair).NotEmpty().MaximumLength(DeckConstants.ActiveLanguagePairMaxLength);
    }
}

public sealed class CreateDeckHandler : IRequestHandler<CreateDeckCommand, Result<CreateDeckResponse>>
{
    private readonly ContentDbContext _context;

    public CreateDeckHandler(ContentDbContext context)
    {
        _context = context;
    }
    public async Task<Result<CreateDeckResponse>> Handle(CreateDeckCommand request, CancellationToken cancellationToken)
    {
        var normalizedName = request.Name.CleanSpaces();

        var deckCount = await _context.Decks.CountAsync(d => d.UserId == request.UserId, cancellationToken);

        if (deckCount >= DeckConstants.MaxDecksForUser)
        {
            return Result<CreateDeckResponse>.Failure(Error.Conflict("You may have no more than 20 decks"));
        }

        var deckExists = await _context.Decks.AnyAsync(d => d.Name == normalizedName && d.UserId == request.UserId, cancellationToken);

        if (deckExists)
        {
            return Result<CreateDeckResponse>.Failure(Error.Conflict("A deck with the same name already exists for this user."));
        }

        var newDeck = new Deck
        {
            Id = Guid.NewGuid(),
            UserId = request.UserId,
            Name = normalizedName,
            ActiveLanguagePair = request.ActiveLanguagePair,
            IsPublic = request.IsPublic,
            IsMain = false,
            Code = DeckCodeGenerator.Generate(DeckConstants.DeckCodeLength)
        };

        _context.Decks.Add(newDeck);

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (DbUpdateExceptionExtensions.IsUniqueConstraintViolation(ex))
        {
            var deckId = await _context.Decks.FirstOrDefaultAsync(d => d.Name == request.Name && d.UserId == request.UserId, cancellationToken);
            if(deckId != null && deckId.Id != Guid.Empty) {
                return Result<CreateDeckResponse>.Success(new CreateDeckResponse(deckId.Id));
            }
            return Result<CreateDeckResponse>.Failure(Error.Conflict("Failed to create a deck"));
        }

        return Result<CreateDeckResponse>.Success(new CreateDeckResponse(newDeck.Id));
    }
}
