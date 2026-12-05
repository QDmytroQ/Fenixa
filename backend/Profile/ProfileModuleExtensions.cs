using FluentValidation;
using Microsoft.AspNetCore.Builder;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Profile.Features.CompleteOnboarding;
using Profile.Features.GetAppSettings;
using Profile.Features.GetUserSettings;
using Profile.Features.LanguagePairs;
using Profile.Features.UpdateSettings;
using Profile.Persistence;
using Shared.Api;
using Shared.Infrastructure.Outbox;

namespace Profile;

public static class ProfileModuleExtensions
{
    public static IServiceCollection AddProfileModule(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddDbContext<ProfileDbContext>(options =>
            options.UseSqlServer(
                configuration.GetConnectionString("DefaultConnection"),
                sql => sql.MigrationsHistoryTable("__EFMigrationsHistory", "profile")));



        services.AddValidatorsFromAssembly(typeof(UpdateSettingsCommandValidator).Assembly);
        services.AddHostedService<OutboxWorker<ProfileDbContext>>();
        return services;
    }

    public static WebApplication MapProfileEndpoints(this WebApplication app)
    {
        var group = app.MapGroup(ApiRoutes.ProfileBase)
            .WithTags("Profile");

        group.MapGetUserSettingsEndpoint();
        group.MapGetAppSettingsEndpoint();
        group.MapUpdateSettingsEndpoint();
        group.MapCompleteOnboardingEndpoint();
        group.MapLanguagePairEndpoints();
        

        return app;
    }
}
