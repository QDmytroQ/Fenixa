using System.Text.Json;
using MediatR;
using Shared.Domain;
using Shared.Extensions;
using Shared.Infrastructure.Outbox;
using Shared.Messaging.IntegrationEvents;
using Shared.OperationResults;

namespace Fenixa.UnitTests.Shared;

public sealed class OutboxAndSharedPrimitivesTests
{
    private sealed record UnregisteredFakeEvent(Guid Id) : INotification;

    [Fact]
    public void OutboxMessage_Create_SerializesConcretePayloadAndAppliesDefaultLease()
    {
        var cardId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        INotification evt = new CardsAddedIntegrationEvent(
            userId,
            [new CardAddedInfo(cardId, "en_uk")]);

        var before = DateTime.UtcNow;
        var message = OutboxMessage.Create(evt);
        var after = DateTime.UtcNow;

        Assert.NotEqual(Guid.Empty, message.Id);
        Assert.Equal("content.cards_added.v1", message.Type);
        Assert.Equal(0, message.RetryCount);
        Assert.Null(message.ProcessedOnUtc);
        Assert.Null(message.FailedOnUtc);
        Assert.NotNull(message.NextRetryAtUtc);
        Assert.InRange(
            message.NextRetryAtUtc!.Value,
            before.AddSeconds(29),
            after.AddSeconds(31));

        var deserialized = JsonSerializer.Deserialize<CardsAddedIntegrationEvent>(message.Content);
        Assert.NotNull(deserialized);
        Assert.Equal(userId, deserialized!.UserId);
        Assert.Single(deserialized.Cards);
        Assert.Equal(cardId, deserialized.Cards[0].CardId);
    }

    [Fact]
    public void OutboxMessage_Create_WithZeroLease_LeavesNextRetryNull()
    {
        var evt = new OnboardingCompletedIntegrationEvent(Guid.NewGuid(), "en_uk");

        var message = OutboxMessage.Create(evt, TimeSpan.Zero);

        Assert.Null(message.NextRetryAtUtc);
    }

    [Fact]
    public void OutboxMessage_TruncateError_EnforcesMaxLength()
    {
        Assert.Null(OutboxMessage.TruncateError(null));
        Assert.Equal(string.Empty, OutboxMessage.TruncateError(string.Empty));

        var shortError = "Short failure";
        Assert.Equal(shortError, OutboxMessage.TruncateError(shortError));

        var oversized = new string('x', OutboxMessage.MaxErrorLength + 250);
        var truncated = OutboxMessage.TruncateError(oversized);

        Assert.NotNull(truncated);
        Assert.Equal(OutboxMessage.MaxErrorLength, truncated!.Length);
    }

    [Theory]
    [InlineData(typeof(OnboardingCompletedIntegrationEvent), "profile.onboarding_completed.v1")]
    [InlineData(typeof(LanguagePairCreatedIntegrationEvent), "profile.language_pair_created.v1")]
    [InlineData(typeof(CardsAddedIntegrationEvent), "content.cards_added.v1")]
    [InlineData(typeof(CardsDeletedIntegrationEvent), "content.cards_deleted.v1")]
    [InlineData(typeof(CardChangedLearningData), "content.card_learning_data_changed.v1")]
    [InlineData(typeof(UserRegisteredIntegrationEvent), "identity.user_registered.v1")]
    [InlineData(typeof(UserEmailVerifiedIntegrationEvent), "identity.user_email_verified.v1")]
    [InlineData(typeof(EmailVerificationChallengeInitiatedIntegrationEvent), "identity.email_verification_initiated.v1")]
    [InlineData(typeof(TwoFactorChallengeInitiatedIntegrationEvent), "identity.two_factor_initiated.v1")]
    [InlineData(typeof(PasswordResetInitiatedIntegrationEvent), "identity.password_reset_initiated.v1")]
    public void IntegrationEventRegistry_RoundTripsAllRegisteredEvents(Type expectedType, string expectedName)
    {
        var name = IntegrationEventRegistry.GetEventName(expectedType);
        var resolvedType = IntegrationEventRegistry.ResolveType(name);

        Assert.Equal(expectedName, name);
        Assert.Equal(expectedType, resolvedType);
    }

    [Fact]
    public void IntegrationEventRegistry_FallbackSupportsLegacyAssemblyQualifiedName()
    {
        var legacyQualifiedName = typeof(OnboardingCompletedIntegrationEvent).AssemblyQualifiedName!;

        var resolved = IntegrationEventRegistry.ResolveType(legacyQualifiedName);

        Assert.Equal(typeof(OnboardingCompletedIntegrationEvent), resolved);
        Assert.Null(IntegrationEventRegistry.ResolveType(typeof(string).AssemblyQualifiedName!));
        Assert.Null(IntegrationEventRegistry.ResolveType("unknown.event.v99"));
    }

    [Fact]
    public void IntegrationEventRegistry_GetEventName_ThrowsForUnregisteredType()
    {
        Assert.Throws<InvalidOperationException>(() =>
            IntegrationEventRegistry.GetEventName(typeof(UnregisteredFakeEvent)));
    }

    [Fact]
    public void ResultAndErrorPrimitives_EnforceInvariants()
    {
        var ok = Result.Success(42);
        Assert.True(ok.IsSuccess);
        Assert.Equal(42, ok.Value);

        var fail = Result.Failure<int>(Error.Conflict("Duplicate"));
        Assert.True(fail.IsFailure);
        Assert.Equal(ErrorType.Conflict, fail.Error.Type);
        Assert.Throws<InvalidOperationException>(() => _ = fail.Value);
    }

    [Theory]
    [InlineData(null, "")]
    [InlineData("   ", "")]
    [InlineData("  hello    world \t\n test  ", "hello world test")]
    public void CleanSpaces_NormalizesWhitespace(string? input, string expected)
    {
        Assert.Equal(expected, input.CleanSpaces());
    }
}
