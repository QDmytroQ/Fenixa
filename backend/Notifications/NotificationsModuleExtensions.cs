using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Notifications.Domain;
using Notifications.Infrastructure;
using Shared.Api;

namespace Notifications
{
    public static class NotificationsModuleExtensions
    {
        public static IServiceCollection AddNotificationsModule(
            this IServiceCollection services,
            IConfiguration configuration)
        {
            /*services.AddDbContext<IdentityDbContext>(options =>
                options.UseSqlServer(
                    configuration.GetConnectionString("DefaultConnection"),
                    sql => sql.MigrationsHistoryTable("__EFMigrationsHistory", "identity")));*/

            services.AddTransient<IEmailSender, MailKitEmailSender>();
            services.AddTransient<ITemplateRenderer, ScribanTemplateRenderer>();

            return services;
        }

        public static WebApplication MapNotificationsEndpoints(this WebApplication app)
        {
            var group = app.MapGroup(ApiRoutes.NotificationsBase).WithTags("Notifications");

            //group.MapRegisterUserEndpoint();


            return app;
        }
    }
}
