using MediatR;
using Shared.Abstractions;
using Study.Domain.DTO.Exercises;
using Study.Domain.interfaces;
using Study.Domain.Interfaces;



namespace Study.Features.GetStudySession;

public sealed class GetStudySessionHandler : IRequestHandler<GetStudySessionQuery, GetStudySessionResponse>
{
    private readonly ISessionProgressProvider _progressProvider;
    private readonly ICardContentReader _contentReader; 
    private readonly IStudySessionBuilder _sessionBuilder;

    public GetStudySessionHandler(
        ISessionProgressProvider progressProvider,
        ICardContentReader contentReader,
        IStudySessionBuilder sessionBuilder)
    {
        _progressProvider = progressProvider;
        _contentReader = contentReader;
        _sessionBuilder = sessionBuilder;
    }

    public async Task<GetStudySessionResponse> Handle(
        GetStudySessionQuery request,
        CancellationToken cancellationToken)
    {
        // 1. Витягуємо прогрес слів для сесії (FSRS логіка)
        var progresses = await _progressProvider.GetProgressesForSessionAsync(
            request.UserId,
            request.ActiveLanguagePair,
            request.MaxCards,
            cancellationToken);

        if (progresses.Count == 0)
        {
            return new GetStudySessionResponse(Array.Empty<BaseExerciseDto>());
        }

        // 2. Отримуємо контент карток з іншого модуля
        var cardIds = progresses.Select(x => x.CardId).ToList();
        var contentDetails = await _contentReader.GetByIdsAsync(cardIds, cancellationToken);
        var contentMap = contentDetails.ToDictionary(x => x.CardId);

        // 3. Формуємо вправи
        var exercises = _sessionBuilder.BuildSession(progresses, contentMap);

        // 4. Повертаємо результат клієнту
        return new GetStudySessionResponse(exercises);
    }
}