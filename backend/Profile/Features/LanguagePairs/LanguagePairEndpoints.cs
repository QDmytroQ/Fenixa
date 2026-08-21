using MediatR;
using Shared.Abstractions;
using Shared.Extensions;

namespace Profile.Features.LanguagePairs;

public sealed record CreateLanguagePairRequest(string LearningLanguage, string TranslationLanguage);
public sealed record SetCurrentLanguagePairRequest(Guid LanguagePairId);

public static class LanguagePairEndpoints
{
    public static RouteGroupBuilder MapLanguagePairEndpoints(this RouteGroupBuilder group)
    {
        group.MapGet("/language-pairs", async (IMediator mediator, ICurrentUserContext currentUser, CancellationToken cancellationToken) =>
        {
            var result = await mediator.Send(new GetLanguagePairsQuery(currentUser.UserId), cancellationToken);
            return result.ToHttpResult(Results.Ok);
        }).RequireAuthorization();

        group.MapPost("/language-pairs", async (CreateLanguagePairRequest request, IMediator mediator, ICurrentUserContext currentUser, CancellationToken cancellationToken) =>
        {
            var result = await mediator.Send(new CreateLanguagePairCommand(currentUser.UserId, request.LearningLanguage, request.TranslationLanguage), cancellationToken);
            return result.ToHttpResult(() => Results.Created("/api/v1/profile/language-pairs", result.Value));
        }).RequireAuthorization();

        group.MapPatch("/language-pairs/current", async (SetCurrentLanguagePairRequest request, IMediator mediator, ICurrentUserContext currentUser, CancellationToken cancellationToken) =>
        {
            var result = await mediator.Send(new SetCurrentLanguagePairCommand(currentUser.UserId, request.LanguagePairId), cancellationToken);
            return result.ToHttpResult(Results.Ok);
        }).RequireAuthorization();

        return group;
    }
}
