namespace Shared.Abstractions;

public interface IUserInfoReader
{
    Task<UserInfo?> GetByIdAsync(Guid userId, CancellationToken cancellationToken = default);
}

public sealed record UserInfo(string Username, string Email);
