using Content.Domain.Constants;
using Content.Domain.Entities;
using Content.Features.AddCard;
using Content.Features.CloneDeck;
using Content.Features.CreateDeck;
using Content.Features.GetDeckCards;
using Content.Features.UpdateDeck;

namespace Fenixa.UnitTests.Content;

public sealed class ContentDomainAndValidatorsTests
{
    [Fact]
    public void Card_UpdateDetails_DetectsLearningVsMetadataChangesAndCleansWhitespace()
    {
        var card = new Card
        {
            Id = Guid.NewGuid(),
            FrontText = "old front",
            BackText = "old back",
            ContextExample = "old context",
            AudioUrl = "old.mp3",
            ImageUrl = "https://cdn.test/old.png"
        };

        var noChangeResult = card.UpdateDetails("  old   front ", null, "old context", null, " https://cdn.test/old.png ");
        Assert.False(noChangeResult.HasChanges);
        Assert.False(noChangeResult.LearningDataChanged);

        var metadataOnlyResult = card.UpdateDetails(null, null, "  new   context ", null, "  https://cdn.test/new.png?a=1&b=2  ");
        Assert.True(metadataOnlyResult.HasChanges);
        Assert.False(metadataOnlyResult.LearningDataChanged);
        Assert.Equal("new context", card.ContextExample);
        Assert.Equal("https://cdn.test/new.png?a=1&b=2", card.ImageUrl);

        var learningResult = card.UpdateDetails("  new   front ", null, null, null);
        Assert.True(learningResult.HasChanges);
        Assert.True(learningResult.LearningDataChanged);
        Assert.Equal("new front", card.FrontText);
    }

    [Fact]
    public void Card_SyncTags_UpdatesOnlyWhenTagSetDiffers()
    {
        var tag1 = new Tag { Id = Guid.NewGuid(), Name = "noun" };
        var tag2 = new Tag { Id = Guid.NewGuid(), Name = "verb" };
        var tag3 = new Tag { Id = Guid.NewGuid(), Name = "travel" };

        var card = new Card { Id = Guid.NewGuid() };

        Assert.True(card.SyncTags([tag1, tag2]));
        Assert.Equal(2, card.CardTags.Count);

        // Same tags in reverse order -> no changes
        Assert.False(card.SyncTags([tag2, tag1]));

        // Different tag set -> updated
        Assert.True(card.SyncTags([tag2, tag3]));
        Assert.Equal(2, card.CardTags.Count);
        Assert.Contains(card.CardTags, ct => ct.TagId == tag3.Id);
        Assert.DoesNotContain(card.CardTags, ct => ct.TagId == tag1.Id);
    }

    [Fact]
    public void DeckCodeGenerator_GeneratesAlphanumericCodesOfRequestedLength()
    {
        var code = DeckCodeGenerator.Generate(12);

        Assert.Equal(12, code.Length);
        Assert.All(code, ch => Assert.True(char.IsLetterOrDigit(ch)));
    }

    [Fact]
    public void AddCardCommandValidator_RejectsDuplicateOrExcessiveTagsEmptyTextAndUnsafeImageUrls()
    {
        var validator = new AddCardCommandValidator();

        var valid = new AddCardCommand(
            Guid.NewGuid(),
            Guid.NewGuid(),
            "hello",
            "привіт",
            "Example",
            ["verbs", "basics"],
            "https://cdn.test/image.png");
        Assert.True(validator.Validate(valid).IsValid);

        var duplicateCaseInsensitiveTags = valid with { TagNames = ["Verbs", " verbs "] };
        Assert.False(validator.Validate(duplicateCaseInsensitiveTags).IsValid);

        var tooManyTags = valid with { TagNames = ["t1", "t2", "t3", "t4", "t5", "t6"] };
        Assert.False(validator.Validate(tooManyTags).IsValid);

        var emptyFront = valid with { FrontText = "" };
        Assert.False(validator.Validate(emptyFront).IsValid);

        var blobImageUrl = valid with { ImageUrl = "blob:http://localhost/123" };
        Assert.False(validator.Validate(blobImageUrl).IsValid);

        var jsImageUrl = valid with { ImageUrl = "javascript:alert(1)" };
        Assert.False(validator.Validate(jsImageUrl).IsValid);
    }

    [Theory]
    [InlineData("Travel & Food (A1)", "en_uk", true)]
    [InlineData("Українська мова 101!", "uk_en", true)]
    [InlineData(DeckConstants.MainDeckName, "en_uk", false)]
    [InlineData("Bad<script>", "en_uk", false)]
    [InlineData("Valid", "enuk", false)]
    public void CreateDeckCommandValidator_EnforcesNamePatternReservedNameAndLanguagePair(
        string name,
        string pair,
        bool expectedValid)
    {
        var validator = new CreateDeckCommandValidator();
        var command = new CreateDeckCommand(Guid.NewGuid(), name, pair, false);

        Assert.Equal(expectedValid, validator.Validate(command).IsValid);
    }

    [Fact]
    public void UpdateDeckCommandValidator_AllowsNullNameAndValidatesPatternWhenProvided()
    {
        var validator = new UpdateDeckCommandValidator();

        Assert.True(validator.Validate(new UpdateDeckCommand(Guid.NewGuid(), Guid.NewGuid(), null, true)).IsValid);
        Assert.True(validator.Validate(new UpdateDeckCommand(Guid.NewGuid(), Guid.NewGuid(), "Travel & Food", null)).IsValid);
        Assert.False(validator.Validate(new UpdateDeckCommand(Guid.NewGuid(), Guid.NewGuid(), "Bad<tag>", null)).IsValid);
    }

    [Fact]
    public void CloneDeckCommandValidator_RejectsReservedOrInvalidNewDeckName()
    {
        var validator = new CloneDeckCommandValidator();

        Assert.True(validator.Validate(new CloneDeckCommand(Guid.NewGuid(), Guid.NewGuid(), null)).IsValid);
        Assert.True(validator.Validate(new CloneDeckCommand(Guid.NewGuid(), Guid.NewGuid(), "Travel (Copy)")).IsValid);
        Assert.False(validator.Validate(new CloneDeckCommand(Guid.NewGuid(), Guid.NewGuid(), DeckConstants.MainDeckName)).IsValid);
        Assert.False(validator.Validate(new CloneDeckCommand(Guid.NewGuid(), Guid.NewGuid(), "Bad<name>")).IsValid);
    }

    [Fact]
    public void GetDeckCardsQueryValidator_RequiresActiveLanguagePairForDefaultDeck()
    {
        var validator = new GetDeckCardsQueryValidator();

        Assert.True(validator.Validate(new GetDeckCardsQuery(Guid.NewGuid(), Guid.NewGuid(), 1, 20, null)).IsValid);
        Assert.True(validator.Validate(new GetDeckCardsQuery(Guid.NewGuid(), null, 1, 20, "en_uk")).IsValid);
        Assert.False(validator.Validate(new GetDeckCardsQuery(Guid.NewGuid(), null, 1, 20, null)).IsValid);
        Assert.False(validator.Validate(new GetDeckCardsQuery(Guid.NewGuid(), null, 1, 20, "invalid")).IsValid);
    }
}
