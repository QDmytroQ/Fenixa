using MediatR;
using Shared.Abstractions;
using Shared.OperationResults;
using Study.Domain.interfaces;

namespace Study.Features.GetStudySession;

public sealed class GetStudySessionHandler : IRequestHandler<GetStudySessionQuery, Result<GetStudySessionResponse>>
{
    private readonly ISessionProgressProvider _progressProvider;
    private readonly ICardContentReader _contentReader;

    public GetStudySessionHandler(
        ISessionProgressProvider progressProvider,
        ICardContentReader contentReader)
    {
        _progressProvider = progressProvider;
        _contentReader = contentReader;
    }

    public async Task<Result<GetStudySessionResponse>> Handle(
        GetStudySessionQuery request,
        CancellationToken cancellationToken)
    {
        var progresses = await _progressProvider.GetProgressesForSessionAsync(
            request.UserId,
            request.ActiveLanguagePair,
            request.MaxCards,
            cancellationToken);

        if (progresses.Count == 0)
        {
            return Result.Success(new GetStudySessionResponse(Array.Empty<StudyCardDto>()));
        }

        var cardIds = progresses.Select(x => x.CardId).ToList();
        var contentDetails = await _contentReader.GetByIdsAsync(cardIds, cancellationToken);
        var contentMap = contentDetails.ToDictionary(x => x.CardId);

        var cards = progresses
            .Where(p => contentMap.ContainsKey(p.CardId))
            .Select(p =>
            {
                var content = contentMap[p.CardId];
                return new StudyCardDto(
                    p.CardId,
                    p.Direction,
                    content.FrontText,
                    content.BackText,
                    content.ContextExample ?? string.Empty,
                    content.AudioUrl ?? string.Empty,
                    content.ImageUrl ?? string.Empty,
                    p.Status,
                    p.Stability);
            })
            .ToList();

        return Result.Success(new GetStudySessionResponse(cards));
    }
}
