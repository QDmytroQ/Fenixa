using Identity.Persistence;
using Microsoft.EntityFrameworkCore;
using Shared.Abstractions;

namespace Identity.Integration;

public sealed class UserInfoReader : IUserInfoReader
{
    private readonly IdentityDbContext _dbContext;

    public UserInfoReader(IdentityDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<UserInfo?> GetByIdAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var user = await _dbContext.Users
            .AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => new UserInfo(u.Username, u.Email))
            .FirstOrDefaultAsync(cancellationToken);

        return user;
    }
}
