using Content.Persistence;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Shared.OperationResults;

namespace Content.Features.GetDecks;

public sealed class GetDecksHandler : IRequestHandler<GetDecksQuery, Result<GetDecksResponse>>
{
    private readonly ContentDbContext _context;

    public GetDecksHandler(ContentDbContext context)
    {
        _context = context;
    }

    public async Task<Result<GetDecksResponse>> Handle(GetDecksQuery request, CancellationToken cancellationToken)
    {
        if (IsPublicVisibility(request.Visibility))
        {
            return await GetPublicDecksAsync(request, cancellationToken);
        }

        if (request.UserId is null || request.UserId == Guid.Empty)
        {
            return Result<GetDecksResponse>.Failure(Error.Unauthorized("Authentication is required."));
        }

        return await GetUserDecksAsync(request, cancellationToken);
    }

    private async Task<Result<GetDecksResponse>> GetPublicDecksAsync(
        GetDecksQuery request,
        CancellationToken cancellationToken)
    {
        var page = request.Page <= 0 ? 1 : request.Page;
        var pageSize = request.PageSize <= 0 ? 20 : request.PageSize;

        var query = _context.Decks.AsNoTracking().Where(d => d.IsPublic);

        if (!string.IsNullOrWhiteSpace(request.SearchTerm))
        {
            query = query.Where(d => d.Name.Contains(request.SearchTerm));
        }

        if (!string.IsNullOrWhiteSpace(request.Category))
        {
            query = query.Where(d => d.ActiveLanguagePair == request.Category);
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var decks = await query
            .OrderBy(d => d.Name)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(d => new DeckSummaryDto(
                d.Id,
                d.Name,
                d.ActiveLanguagePair,
                d.IsMain,
                d.IsPublic,
                d.Cards.Count))
            .ToListAsync(cancellationToken);

        return Result<GetDecksResponse>.Success(new GetDecksResponse(decks, totalCount, page, pageSize));
    }

    private async Task<Result<GetDecksResponse>> GetUserDecksAsync(
        GetDecksQuery request,
        CancellationToken cancellationToken)
    {
        var query = _context.Decks.AsNoTracking()
            .Where(d => d.UserId == request.UserId);

        if (IsPrivateVisibility(request.Visibility))
        {
            query = query.Where(d => !d.IsPublic);
        }

        if (!string.IsNullOrWhiteSpace(request.SearchTerm))
        {
            query = query.Where(d => d.Name.Contains(request.SearchTerm));
        }

        if (!string.IsNullOrWhiteSpace(request.Category))
        {
            query = query.Where(d => d.ActiveLanguagePair == request.Category);
        }

        var decks = await query
            .OrderBy(d => d.Name)
            .Select(d => new DeckSummaryDto(
                d.Id,
                d.Name,
                d.ActiveLanguagePair,
                d.IsMain,
                d.IsPublic,
                d.Cards.Count))
            .ToListAsync(cancellationToken);

        return Result<GetDecksResponse>.Success(
            new GetDecksResponse(decks, decks.Count, 1, decks.Count == 0 ? 1 : decks.Count));
    }

    private static bool IsPublicVisibility(string? visibility) =>
        string.Equals(visibility, "public", StringComparison.OrdinalIgnoreCase);

    private static bool IsPrivateVisibility(string? visibility) =>
        string.Equals(visibility, "private", StringComparison.OrdinalIgnoreCase);
}
