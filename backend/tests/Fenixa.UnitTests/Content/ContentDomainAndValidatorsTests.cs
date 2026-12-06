using Content.Domain.Entities;
using Content.Features.AddCard;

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
            AudioUrl = "old.mp3"
        };

        var noChangeResult = card.UpdateDetails("  old   front ", null, "old context", null);
        Assert.False(noChangeResult.HasChanges);
        Assert.False(noChangeResult.LearningDataChanged);

        var metadataOnlyResult = card.UpdateDetails(null, null, "  new   context ", null);
        Assert.True(metadataOnlyResult.HasChanges);
        Assert.False(metadataOnlyResult.LearningDataChanged);
        Assert.Equal("new context", card.ContextExample);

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
    public void AddCardCommandValidator_RejectsDuplicateOrExcessiveTagsAndEmptyText()
    {
        var validator = new AddCardCommandValidator();

        var valid = new AddCardCommand(
            Guid.NewGuid(),
            Guid.NewGuid(),
            "hello",
            "привіт",
            "Example",
            ["verbs", "basics"]);
        Assert.True(validator.Validate(valid).IsValid);

        var duplicateCaseInsensitiveTags = valid with { TagNames = ["Verbs", " verbs "] };
        Assert.False(validator.Validate(duplicateCaseInsensitiveTags).IsValid);

        var tooManyTags = valid with { TagNames = ["t1", "t2", "t3", "t4", "t5", "t6"] };
        Assert.False(validator.Validate(tooManyTags).IsValid);

        var emptyFront = valid with { FrontText = "" };
        Assert.False(validator.Validate(emptyFront).IsValid);
    }
}
