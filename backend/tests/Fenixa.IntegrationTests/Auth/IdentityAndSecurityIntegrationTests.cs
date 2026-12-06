using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Fenixa.IntegrationTests.Infrastructure;

namespace Fenixa.IntegrationTests.Auth;

[Collection(IntegrationCollection.CollectionName)]
public sealed class IdentityAndSecurityIntegrationTests
{
    private readonly FenixaIntegrationFixture _fixture;

    public IdentityAndSecurityIntegrationTests(FenixaIntegrationFixture fixture)
    {
        _fixture = fixture;
    }

    [Fact]
    public async Task Register_VerifyEmail_LoginWith2Fa_EnforcesTokenSchemeIsolation()
    {
        var cookies = new CookieContainer();
        using var client = _fixture.CreateHttpsClient(cookies);
        var email = $"user_{Guid.NewGuid():N}@fenixa.test";
        const string password = "Strong1!Password";

        // 1. Register -> receives email-verification-token cookie
        var registerResponse = await client.PostAsJsonAsync(
            "/api/v1/identity/users",
            new { Username = "Alice", Email = email, Password = password });

        Assert.Equal(HttpStatusCode.OK, registerResponse.StatusCode);

        // 2. EmailVerification cookie MUST NOT grant access to DefaultPolicy endpoints
        var prematureOnboarding = await client.PostAsJsonAsync(
            "/api/v1/profile/onboarding/complete",
            new
            {
                ActiveLanguagePair = "en_uk",
                AppLanguage = "uk",
                Theme = "dark",
                Timezone = "Europe/Kyiv",
                DailyReminderTime = "09:00"
            });
        Assert.Equal(HttpStatusCode.Unauthorized, prematureOnboarding.StatusCode);

        // 3. Verify email with OTP captured from email inbox -> receives access + refresh cookies
        var emailOtp = _fixture.EmailInbox.GetLatestOtpForEmail(email);
        var verifyResponse = await client.PostAsJsonAsync(
            "/api/v1/identity/email-verifications",
            new { OtpCode = emailOtp });
        Assert.Equal(HttpStatusCode.OK, verifyResponse.StatusCode);

        // 4. Fresh session login -> triggers 2FA challenge and sets two-factor-token cookie
        var loginCookies = new CookieContainer();
        using var loginClient = _fixture.CreateHttpsClient(loginCookies);

        var loginResponse = await loginClient.PostAsJsonAsync(
            "/api/v1/identity/sessions",
            new { Email = email, Password = password });
        Assert.Equal(HttpStatusCode.OK, loginResponse.StatusCode);

        // Two-factor cookie MUST NOT grant access to DefaultPolicy endpoints
        var prematureProtectedCall = await loginClient.GetAsync(
            "/api/v1/study/learning-progress-summary?activeLanguagePair=en_uk");
        Assert.Equal(HttpStatusCode.Unauthorized, prematureProtectedCall.StatusCode);

        // 5. Complete 2FA challenge -> receives full access-token
        var twoFactorOtp = _fixture.EmailInbox.GetLatestOtpForEmail(email);
        var twoFactorResponse = await loginClient.PostAsJsonAsync(
            "/api/v1/identity/two-factor-verifications",
            new { OtpCode = twoFactorOtp });
        Assert.Equal(HttpStatusCode.OK, twoFactorResponse.StatusCode);

        var authorizedCall = await loginClient.GetAsync(
            "/api/v1/study/learning-progress-summary?activeLanguagePair=en_uk");
        Assert.Equal(HttpStatusCode.OK, authorizedCall.StatusCode);
    }

    [Fact]
    public async Task SessionRestore_RefreshTokenReuseDetection_RevokesAllActiveUserSessions()
    {
        var cookies = new CookieContainer();
        using var client = _fixture.CreateHttpsClient(cookies);
        var baseUri = new Uri("https://localhost");
        var email = $"reuse_{Guid.NewGuid():N}@fenixa.test";
        const string password = "Strong1!Password";

        await client.PostAsJsonAsync(
            "/api/v1/identity/users",
            new { Username = "Bob", Email = email, Password = password });

        var otp = _fixture.EmailInbox.GetLatestOtpForEmail(email);
        await client.PostAsJsonAsync("/api/v1/identity/email-verifications", new { OtpCode = otp });

        var initialRefreshCookie = cookies.GetCookies(baseUri)[IdentityCookieWriter.RefreshTokenCookieName];
        Assert.NotNull(initialRefreshCookie);
        var tokenV1 = initialRefreshCookie!.Value;

        // Simulate expired access-token so /sessions/current/restore uses refresh-token V1 -> rotates to V2
        var rotateCookies = new CookieContainer();
        rotateCookies.Add(baseUri, new Cookie(IdentityCookieWriter.RefreshTokenCookieName, tokenV1));
        using var rotateClient = _fixture.CreateHttpsClient(rotateCookies);

        var restoreOk = await rotateClient.PostAsync("/api/v1/identity/sessions/current/restore", null);
        Assert.Equal(HttpStatusCode.OK, restoreOk.StatusCode);

        var rotatedRefreshCookie = rotateCookies.GetCookies(baseUri)[IdentityCookieWriter.RefreshTokenCookieName];
        Assert.NotNull(rotatedRefreshCookie);
        var tokenV2 = rotatedRefreshCookie!.Value;
        Assert.NotEqual(tokenV1, tokenV2);

        // Replay already-rotated token V1 -> reuse detected!
        var attackerCookies = new CookieContainer();
        attackerCookies.Add(baseUri, new Cookie(IdentityCookieWriter.RefreshTokenCookieName, tokenV1));
        using var attackerClient = _fixture.CreateHttpsClient(attackerCookies);

        var replayResponse = await attackerClient.PostAsync("/api/v1/identity/sessions/current/restore", null);
        Assert.Equal(HttpStatusCode.Unauthorized, replayResponse.StatusCode);
        var replayBody = await replayResponse.Content.ReadAsStringAsync();
        Assert.Contains("reuse detected", replayBody, StringComparison.OrdinalIgnoreCase);

        // Verify legitimate token V2 was ALSO revoked as part of session lockdown
        var victimCookies = new CookieContainer();
        victimCookies.Add(baseUri, new Cookie(IdentityCookieWriter.RefreshTokenCookieName, tokenV2));
        using var victimClient = _fixture.CreateHttpsClient(victimCookies);

        var victimRestore = await victimClient.PostAsync("/api/v1/identity/sessions/current/restore", null);
        Assert.Equal(HttpStatusCode.Unauthorized, victimRestore.StatusCode);
    }

    [Fact]
    public async Task ValidationPipeline_InvalidRegistrationPayload_Returns400ValidationProblemDetails()
    {
        using var client = _fixture.CreateHttpsClient();

        var response = await client.PostAsJsonAsync(
            "/api/v1/identity/users",
            new { Username = "", Email = "not-an-email", Password = "weak" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.True(doc.RootElement.TryGetProperty("errors", out _));
    }
}
