using Fenixa.Api;
using Fenixa.Api.Behaviors;
using Fenixa.Api.Infrastructure;
using Fenixa.Api.Services;
using Content;
using Identity;
using Identity.Features.LoginUser;
using Identity.Features.RefreshToken;
using Identity.Features.RegisterUser;
using Identity.Features.TwoFactorAuth;
using Identity.Features.VerifyEmail;
using Identity.Features.LogOut;
using Identity.Features.UpdateGeminiKey;
using Identity.Infrastructure.Options;
using Profile;
using Profile.Features.GetUserSettings;
using Profile.Features.UpdateSettings;
using Shared.Abstractions;
using Study;
using Study.Features.GetStudySession;
using Study.Features.GetStudyStatistics;
using Study.Features.LogDailyActivity;
using Study.Features.ReviewCard;
using Content.Features.AddCard;
using Content.Features.CloneDeck;
using Content.Features.CreateDeck;
using Content.Features.DeleteCard;
using Content.Features.DeleteDeck;
using Content.Features.GetDeckCards;
using Content.Features.GetUserDecks;
using Content.Features.UpdateCard;
using Content.Features.UpdateDeck;
using Study.Features.CardProgressRegistration;

var builder = WebApplication.CreateBuilder(args);

string privateKeyPath = Path.Combine(builder.Environment.ContentRootPath, "keys", "private.pem");
string publicKeyPath = Path.Combine(builder.Environment.ContentRootPath, "keys", "public.pem");

string privateKey = File.ReadAllText(privateKeyPath);
string publicKey = File.ReadAllText(publicKeyPath);

string issuer = builder.Configuration.GetValue<string>("Jwt:Issuer")
    ?? throw new InvalidOperationException("Jwt:Issuer is missing in appsettings.json");

string audience = builder.Configuration.GetValue<string>("Jwt:Audience")
    ?? throw new InvalidOperationException("Jwt:Audience is missing in appsettings.json");

var cryptoOptions = new CryptoOptions
{
    PrivateKey = privateKey,
    PublicKey = publicKey,
    Issuer = issuer,
    Audience = audience
};

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUserContext, CurrentUserContext>();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddProblemDetails();

builder.Services.AddStackExchangeRedisCache(options =>
{
    options.Configuration = builder.Configuration.GetConnectionString("Redis");
    options.InstanceName = "Fenixa_";
});

builder.Services.AddMediatR(cfg =>
{
    cfg.RegisterServicesFromAssemblies(
        typeof(RegisterUserCommand).Assembly,
        typeof(TwoFactorAuthCommand).Assembly,
        typeof(LoginUserCommand).Assembly, 
        typeof(LogoutUserCommand).Assembly,
        typeof(VerifyEmailCommand).Assembly,
        typeof(RefreshTokenCommand).Assembly,

        typeof(AddCardCommand).Assembly,
        typeof(CloneDeckCommand).Assembly,
        typeof(CreateDeckCommand).Assembly,
        typeof(DeleteCardCommand).Assembly,
        typeof(DeleteDeckCommand).Assembly,
        typeof(GetDeckCardsQuery).Assembly,
        typeof(GetUserDecksQuery).Assembly,
        typeof(UpdateCardCommand).Assembly,
        typeof(UpdateDeckCommand).Assembly,

        typeof(RegisterCardsProgressCommand).Assembly,
        typeof(ReviewCardsCommand).Assembly,
        typeof(GetStudySessionQuery).Assembly,

        typeof(GetUserSettingsQuery).Assembly);

    cfg.AddOpenBehavior(typeof(ValidationBehavior<,>));
});

builder.Services
    .AddIdentityModule(builder.Configuration, cryptoOptions)
    .AddProfileModule(builder.Configuration)
    .AddContentModule(builder.Configuration)
    .AddStudyModule(builder.Configuration);

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

await app.ApplyDatabaseMigrationsAsync();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseExceptionHandler();
app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();

app.MapIdentityEndpoints();
app.MapProfileEndpoints();
app.MapContentEndpoints();
app.MapStudyEndpoints();

app.Run();
