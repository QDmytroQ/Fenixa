
using System.Text.RegularExpressions;

namespace Shared.Extensions
{
    public static partial class StringExtensions
    {
        [GeneratedRegex(@"\s+")]
        private static partial Regex MultipleSpacesRegex();

        public static string CleanSpaces(this string? input)
        {
            if (string.IsNullOrWhiteSpace(input))
            {
                return string.Empty;
            }

            return MultipleSpacesRegex().Replace(input.Trim(), " ");
        }
    }
}
