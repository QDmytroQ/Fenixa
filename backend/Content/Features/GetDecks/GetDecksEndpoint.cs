using MediatR;
using Shared.Abstractions;
using Shared.Extensions;

namespace Content.Features.GetDecks;

public static class GetDecksEndpoint
{
    public static RouteGroupBuilder MapGetDecksEndpoint(this RouteGroupBuilder group)
    {
        group.MapGet("/decks", async (
            HttpContext httpContext,
            IMediator mediator,
            ICurrentUserContext currentUser,
            CancellationToken cancellationToken,
            string? visibility = null,
            string? searchTerm = null,
            string? category = null,
            int page = 1,
            int pageSize = 20) =>
        {
            if (!IsValidVisibility(visibility))
            {
                return Results.BadRequest(new { error = "visibility must be null, 'public', or 'private'." });
            }

            var isPublicRequest = string.Equals(visibility, "public", StringComparison.OrdinalIgnoreCase);

            if (!isPublicRequest
                && (httpContext.User.Identity?.IsAuthenticated != true
                    || !httpContext.User.HasClaim("tokenType", "access")
                    || currentUser.UserId == Guid.Empty))
            {
                return Results.Unauthorized();
            }

            Guid? userId = isPublicRequest ? null : currentUser.UserId;

            var query = new GetDecksQuery(
                userId,
                visibility,
                searchTerm,
                category,
                page,
                pageSize);

            var result = await mediator.Send(query, cancellationToken);
            return result.ToHttpResult(response => Results.Ok(response));
        });

        return group;
    }

    private static bool IsValidVisibility(string? visibility) =>
        string.IsNullOrWhiteSpace(visibility)
        || string.Equals(visibility, "public", StringComparison.OrdinalIgnoreCase)
        || string.Equals(visibility, "private", StringComparison.OrdinalIgnoreCase);
}
