using MediatR;
using Shared.Domain.Enums;
using System;
using System.Collections.Generic;
using System.Text;

namespace Shared.Contracts
{
    public record CreateDefaultDeck(Guid UserId, string TargetLanguage) : IRequest;
}
