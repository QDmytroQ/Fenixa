using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using FSRS.Core.Extensions;
using Shared.Api;
using Study.Features.GetStudyCardCounts;
using Study.Features.GetStudySession;
using Study.Features.GetStudyStatistics;
using Study.Features.LogDailyActivity;
using Study.Features.ReviewCard;
using Study.Persistence;
using Study.Domain.interfaces;
using Study.Domain.Interfaces;

namespace Study;

public static class StudyModuleExtensions
{
    public static IServiceCollection AddStudyModule(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddDbContext<StudyDbContext>(options =>
            options.UseSqlServer(
                configuration.GetConnectionString("DefaultConnection"),
                sql => sql.MigrationsHistoryTable("__EFMigrationsHistory", "study")));

        services.AddValidatorsFromAssembly(typeof(ReviewCardCommandValidator).Assembly);

        services.AddFSRS(options =>
        {
            options.DesiredRetention = 0.9;
            options.MaximumInterval = 365;
        });
        services.AddTransient<ISessionProgressProvider, SessionProgressProvider>();
        services.AddTransient<IStudySessionBuilder, StudySessionBuilder>();

        return services;
    }

    public static WebApplication MapStudyEndpoints(this WebApplication app)
    {
        var group = app.MapGroup(ApiRoutes.StudyBase)
            .WithTags("Study");

        group.MapGetStudyCardCountsEndpoint();
        group.MapGetStudySessionEndpoint();
        group.MapReviewCardsEndpoint();
        group.MapLogDailyActivityEndpoint();
        group.MapGetStudyStatisticsEndpoint();

        return app;
    }
}
