using MediatR;
using Shared.Messaging.IntegrationEvents;

namespace Shared.Infrastructure.Outbox;

public static class IntegrationEventRegistry
{
    private static readonly Dictionary<string, Type> NameToType = new(StringComparer.Ordinal)
    {
        ["profile.onboarding_completed.v1"] = typeof(OnboardingCompletedIntegrationEvent),
        ["profile.language_pair_created.v1"] = typeof(LanguagePairCreatedIntegrationEvent),
        ["content.cards_added.v1"] = typeof(CardsAddedIntegrationEvent),
        ["content.cards_deleted.v1"] = typeof(CardsDeletedIntegrationEvent),
        ["content.card_learning_data_changed.v1"] = typeof(CardChangedLearningData),
        ["identity.user_registered.v1"] = typeof(UserRegisteredIntegrationEvent),
        ["identity.user_email_verified.v1"] = typeof(UserEmailVerifiedIntegrationEvent),
        ["identity.email_verification_initiated.v1"] = typeof(EmailVerificationChallengeInitiatedIntegrationEvent),
        ["identity.two_factor_initiated.v1"] = typeof(TwoFactorChallengeInitiatedIntegrationEvent),
        ["identity.password_reset_initiated.v1"] = typeof(PasswordResetInitiatedIntegrationEvent)
    };

    private static readonly Dictionary<Type, string> TypeToName =
        NameToType.ToDictionary(kvp => kvp.Value, kvp => kvp.Key);

    public static string GetEventName(Type eventType)
    {
        ArgumentNullException.ThrowIfNull(eventType);

        if (TypeToName.TryGetValue(eventType, out var eventName))
        {
            return eventName;
        }

        throw new InvalidOperationException(
            $"Integration event type '{eventType.FullName}' is not registered in {nameof(IntegrationEventRegistry)}.");
    }

    public static Type? ResolveType(string eventNameOrQualifiedType)
    {
        if (string.IsNullOrWhiteSpace(eventNameOrQualifiedType))
        {
            return null;
        }

        if (NameToType.TryGetValue(eventNameOrQualifiedType, out var registeredType))
        {
            return registeredType;
        }

        // Fallback for legacy rows persisted with AssemblyQualifiedName
        var legacyType = Type.GetType(eventNameOrQualifiedType);
        return legacyType is not null && typeof(INotification).IsAssignableFrom(legacyType)
            ? legacyType
            : null;
    }
}
