namespace Content.Domain.Constants
{
    public static class DeckConstants
    {
        public const int DeckNameMaxLength = 200;
        public const int ActiveLanguagePairMaxLength = 16;
        public const int DeckCodeLength = 8;
        public const int MaxDecksForUser = 20;
        public const string MainDeckName = "!DefaultDeck";
        public const string DeckNamePattern = @"^[\p{L}\p{M}\p{N} \-_.,:;!?'" + "\"" + @"()/&+#]+$";
    }
}
