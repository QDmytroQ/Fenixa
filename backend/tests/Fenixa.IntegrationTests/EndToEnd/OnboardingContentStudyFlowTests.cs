using System.Net;
using System.Net.Http.Json;
using Content.Features.GetDecks;
using Fenixa.IntegrationTests.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Study.Domain.Enums;
using Study.Features.GetStudySession;
using Study.Features.ReviewCard;
using Study.Persistence;

namespace Fenixa.IntegrationTests.EndToEnd;

[Collection(IntegrationCollection.CollectionName)]
public sealed class OnboardingContentStudyFlowTests
{
    private readonly FenixaIntegrationFixture _fixture;

    public OnboardingContentStudyFlowTests(FenixaIntegrationFixture fixture)
    {
        _fixture = fixture;
    }

    [Fact]
    public async Task FullUserJourney_OnboardingCreatesMainDeck_AddingCardsRegistersStudyProgress_AndSessionReviewsUpdateFsrs()
    {
        var cookies = new CookieContainer();
        using var client = _fixture.CreateHttpsClient(cookies);
        var email = $"journey_{Guid.NewGuid():N}@fenixa.test";

        // 1. Register & verify email
        var regRes = await client.PostAsJsonAsync(
            "/api/v1/identity/users",
            new { Username = "Learner", Email = email, Password = "Strong1!Password" });
        Assert.Equal(HttpStatusCode.OK, regRes.StatusCode);

        var otp = _fixture.EmailInbox.GetLatestOtpForEmail(email);
        var verifyRes = await client.PostAsJsonAsync(
            "/api/v1/identity/email-verifications",
            new { OtpCode = otp });
        Assert.Equal(HttpStatusCode.OK, verifyRes.StatusCode);

        // 2. Complete onboarding -> triggers Profile Outbox -> creates !DefaultDeck in Content
        var onboardingRes = await client.PostAsJsonAsync(
            "/api/v1/profile/onboarding/complete",
            new
            {
                ActiveLanguagePair = "en_uk",
                AppLanguage = "uk",
                Theme = "dark",
                Timezone = "Europe/Kyiv",
                DailyReminderTime = "08:30"
            });
        Assert.Equal(HttpStatusCode.NoContent, onboardingRes.StatusCode);

        // Duplicate onboarding attempt must return 409 Conflict
        var duplicateOnboardingRes = await client.PostAsJsonAsync(
            "/api/v1/profile/onboarding/complete",
            new
            {
                ActiveLanguagePair = "en_uk",
                AppLanguage = "uk",
                Theme = "dark",
                Timezone = "Europe/Kyiv",
                DailyReminderTime = "08:30"
            });
        Assert.Equal(HttpStatusCode.Conflict, duplicateOnboardingRes.StatusCode);

        // 3. Fetch user's decks and locate !DefaultDeck
        var decksRes = await client.GetAsync("/api/v1/content/decks?page=1&pageSize=10");
        Assert.Equal(HttpStatusCode.OK, decksRes.StatusCode);

        var decksPayload = await decksRes.Content.ReadFromJsonAsync<GetDecksResponse>();
        Assert.NotNull(decksPayload);
        var defaultDeck = Assert.Single(decksPayload!.Decks, d => d.Name == "!DefaultDeck");

        // 4. Add two cards with tags -> triggers Content Outbox -> registers CardProgress in Study
        var addCard1Res = await client.PostAsJsonAsync(
            $"/api/v1/content/decks/{defaultDeck.Id}/cards",
            new
            {
                DeckId = defaultDeck.Id,
                FrontText = "resilient",
                BackText = "стійкий",
                ContextExample = "A resilient architecture recovers quickly.",
                TagNames = new[] { "architecture", "adjectives" }
            });
        Assert.Equal(HttpStatusCode.Created, addCard1Res.StatusCode);

        var addCard2Res = await client.PostAsJsonAsync(
            $"/api/v1/content/decks/{defaultDeck.Id}/cards",
            new
            {
                DeckId = defaultDeck.Id,
                FrontText = "idempotent",
                BackText = "ідемпотентний",
                ContextExample = "Consumers must be idempotent.",
                TagNames = new[] { "architecture" }
            });
        Assert.Equal(HttpStatusCode.Created, addCard2Res.StatusCode);

        // Duplicate card FrontText in the same deck -> Conflict (409)
        var duplicateCardRes = await client.PostAsJsonAsync(
            $"/api/v1/content/decks/{defaultDeck.Id}/cards",
            new
            {
                DeckId = defaultDeck.Id,
                FrontText = "  resilient  ",
                BackText = "інший переклад",
                ContextExample = "",
                TagNames = Array.Empty<string>()
            });
        Assert.Equal(HttpStatusCode.Conflict, duplicateCardRes.StatusCode);

        // 5. Request Study Session -> reads CardProgress (Study) + CardContentReader (Content)
        var sessionRes = await client.GetAsync("/api/v1/study/sessions?activeLanguagePair=en_uk&maxCards=20");
        Assert.Equal(HttpStatusCode.OK, sessionRes.StatusCode);

        var sessionPayload = await sessionRes.Content.ReadFromJsonAsync<GetStudySessionResponse>();
        Assert.NotNull(sessionPayload);
        Assert.NotEmpty(sessionPayload!.Cards);

        var targetFlashcards = sessionPayload.Cards
            .Where(e => e.IsFsrsTarget)
            .ToList();
        Assert.Equal(4, targetFlashcards.Count); // 2 cards x 2 directions

        // 6. Submit FSRS reviews for two exercises
        var reviewsToSubmit = targetFlashcards
            .Take(2)
            .Select(e => new CardReviewItem(
                e.CardIds[0],
                e.Direction ?? CardDirection.FrontToBack,
                ReviewRating.Easy))
            .ToList();

        var reviewRes = await client.PostAsJsonAsync(
            "/api/v1/study/reviews",
            new ReviewCardsRequest(reviewsToSubmit));
        Assert.Equal(HttpStatusCode.OK, reviewRes.StatusCode);

        var reviewPayload = await reviewRes.Content.ReadFromJsonAsync<ReviewCardsResponse>();
        Assert.NotNull(reviewPayload);
        Assert.Equal(2, reviewPayload!.Results.Count);

        // Verify FSRS state persisted in Study schema
        using var scope = _fixture.Services.CreateScope();
        var studyDb = scope.ServiceProvider.GetRequiredService<StudyDbContext>();
        var reviewedCardId = reviewsToSubmit[0].CardId;
        var reviewedDirection = reviewsToSubmit[0].Direction;

        var persistedProgress = await studyDb.CardProgress
            .AsNoTracking()
            .SingleAsync(cp => cp.CardId == reviewedCardId && cp.Direction == reviewedDirection);

        Assert.Equal(CardStatus.Review, persistedProgress.Status);
        Assert.NotNull(persistedProgress.Stability);
        Assert.NotNull(persistedProgress.Difficulty);
    }
}
