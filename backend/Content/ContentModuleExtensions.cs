using Content.Features.AddCard;
using Content.Features.CloneDeck;
using Content.Features.CreateDeck;
using Content.Features.DeleteCard;
using Content.Features.DeleteDeck;
using Content.Features.GetCardById;
using Content.Features.GetDeckCards;
using Content.Features.GetDecks;
using Content.Features.UpdateCard;
using Content.Features.UpdateDeck;
using Content.Infrastructure;
using Content.Integration;
using Content.Persistence;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Shared.Abstractions;
using Shared.Api;
using Shared.Infrastructure.Outbox;

namespace Content;

public static class ContentModuleExtensions
{
    public static IServiceCollection AddContentModule(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddDbContext<ContentDbContext>(options =>
            options.UseSqlServer(
                configuration.GetConnectionString("DefaultConnection"),
                sql => sql.MigrationsHistoryTable("__EFMigrationsHistory", "content")));

        services.AddValidatorsFromAssembly(typeof(CreateDeckCommandValidator).Assembly);
        services.AddScoped<ITagService, TagService>();
        services.AddScoped<ICardContentReader, CardContentReader>();
        services.AddHostedService<OutboxWorker<ContentDbContext>>();
        services.AddSingleton<ILocalTranslator, BergamotLocalTranslator>();
        return services;
    }

    public static WebApplication MapContentEndpoints(this WebApplication app)
    {
        var group = app.MapGroup(ApiRoutes.ContentBase).WithTags("Content");

        group.MapCreateDeckEndpoint();
        group.MapGetDecksEndpoint();
        group.MapUpdateDeckEndpoint();
        group.MapDeleteDeckEndpoint();
        group.MapClonePublicDeckEndpoint();
        group.MapGetDeckCardsEndpoint();
        group.MapGetCardByIdEndpoint();
        group.MapAddCardEndpoint();
        group.MapUpdateCardEndpoint();
        group.MapDeleteCardEndpoint();

        return app;
    }
}

