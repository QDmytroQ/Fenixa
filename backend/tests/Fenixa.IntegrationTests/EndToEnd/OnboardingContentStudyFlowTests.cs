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
        Assert.True(defaultDeck.IsMain);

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

        // 7. Main deck cannot be deleted, modified, or cloned
        var deleteMainDeckRes = await client.DeleteAsync($"/api/v1/content/decks/{defaultDeck.Id}");
        Assert.Equal(HttpStatusCode.Forbidden, deleteMainDeckRes.StatusCode);

        var updateMainDeckRes = await client.PutAsJsonAsync(
            $"/api/v1/content/decks/{defaultDeck.Id}",
            new { Name = "CustomName", IsPublic = true });
        Assert.Equal(HttpStatusCode.Forbidden, updateMainDeckRes.StatusCode);

        var cloneMainDeckRes = await client.PostAsJsonAsync(
            $"/api/v1/content/decks/{defaultDeck.Id}/copies",
            new { NewDeckName = "ClonedMain" });
        Assert.Equal(HttpStatusCode.Forbidden, cloneMainDeckRes.StatusCode);

        // 8. Quiz deck (IsMain = false): adding cards does NOT register Study CardProgress
        var createQuizRes = await client.PostAsJsonAsync(
            "/api/v1/content/decks",
            new { Name = "QuizWords", ActiveLanguagePair = "en_uk", IsPublic = false });
        Assert.Equal(HttpStatusCode.Created, createQuizRes.StatusCode);

        var refreshedDecksRes = await client.GetAsync("/api/v1/content/decks?page=1&pageSize=10");
        var refreshedDecks = await refreshedDecksRes.Content.ReadFromJsonAsync<GetDecksResponse>();
        var quizDeck = Assert.Single(refreshedDecks!.Decks, d => d.Name == "QuizWords");
        Assert.False(quizDeck.IsMain);

        var addQuizCardRes = await client.PostAsJsonAsync(
            $"/api/v1/content/decks/{quizDeck.Id}/cards",
            new
            {
                DeckId = quizDeck.Id,
                FrontText = "ephemeral",
                BackText = "ефемерний",
                ContextExample = "",
                TagNames = Array.Empty<string>()
            });
        Assert.Equal(HttpStatusCode.Created, addQuizCardRes.StatusCode);

        var quizCardProgressCount = await studyDb.CardProgress
            .AsNoTracking()
            .CountAsync(cp => cp.UserId == persistedProgress.UserId);
        Assert.Equal(4, quizCardProgressCount); // Still only the 2 main-deck cards x 2 directions

        // 9. UpdateCard with ResetProgress = true resets FSRS metrics in Study
        var resetCardRes = await client.PutAsJsonAsync(
            $"/api/v1/content/decks/{defaultDeck.Id}/cards/{reviewedCardId}",
            new
            {
                FrontText = "resilient-updated",
                ResetProgress = true
            });
        Assert.Equal(HttpStatusCode.NoContent, resetCardRes.StatusCode);

        var resetProgress = await studyDb.CardProgress
            .AsNoTracking()
            .SingleAsync(cp => cp.CardId == reviewedCardId && cp.Direction == reviewedDirection);
        Assert.Equal(CardStatus.New, resetProgress.Status);
        Assert.Null(resetProgress.Stability);
        Assert.Null(resetProgress.Difficulty);

        // 10. DeleteCard on main deck removes its Study CardProgress entries
        var deleteCardRes = await client.DeleteAsync($"/api/v1/content/decks/{defaultDeck.Id}/cards/{reviewedCardId}");
        Assert.Equal(HttpStatusCode.NoContent, deleteCardRes.StatusCode);

        var deletedCardProgressExists = await studyDb.CardProgress
            .AsNoTracking()
            .AnyAsync(cp => cp.CardId == reviewedCardId);
        Assert.False(deletedCardProgressExists);
    }
}
