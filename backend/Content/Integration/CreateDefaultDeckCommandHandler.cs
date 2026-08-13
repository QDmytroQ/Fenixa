using Content.Domain.Constants;
using Content.Domain.Entities;
using Content.Persistence;
using Shared.Contracts;

namespace Content.Integration
{
    public class CreateDefaultDeckCommandHandler
    {
        private readonly ContentDbContext _context;


        public CreateDefaultDeckCommandHandler(ContentDbContext context)
        {
            _context = context;
        }

        public async Task Handle(CreateDefaultDeck command, CancellationToken cancellationToken)
        {
            var normalizedName = "!DefaultDeck";
            
            var newDeck = new Deck
            {
                Id = Guid.NewGuid(),
                UserId = command.UserId,
                Name = normalizedName,
                TargetLanguage = command.TargetLanguage ?? "en",
                IsPublic = false, 
                IsMain = true,
                Code = DeckCodeGenerator.Generate(DeckConstants.DeckCodeLength)
            };
            _context.Decks.Add(newDeck);

            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
