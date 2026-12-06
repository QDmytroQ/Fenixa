using Shared.Abstractions;
using Study.Domain.DTO.Exercises;
using Study.Domain.Entities;
using Study.Domain.Interfaces;
using Study.Domain.Enums;

namespace Study.Features.GetStudySession
{
    public class StudySessionBuilder : IStudySessionBuilder
    {
        private readonly Random _random = new();
        private const double MinStabilityThreshold = 2.0;

        public List<BaseExerciseDto> BuildSession(List<CardProgress> progresses, Dictionary<Guid, CardContentDetails> contentMap)
        {
            var validProgresses = progresses.Where(p => contentMap.ContainsKey(p.CardId)).ToList();
            var finalSession = new List<BaseExerciseDto>();

            if (validProgresses.Count == 0) return finalSession;

            validProgresses = validProgresses.OrderBy(x => _random.Next()).ToList();

            // 1. Розбиваємо сесію на блоки (по 5 карток)
            var blocks = validProgresses.Chunk(5).ToList();

            var finalMatchWordsCandidates = new List<CardProgress>();

            for (int i = 0; i < blocks.Count; i++)
            {
                var blockCards = blocks[i].ToList();

                // --- ЗМІНА 1: Добиваємо "хвіст" до 5 карток ---
                if (blockCards.Count < 5 && validProgresses.Count >= 5)
                {
                    int needed = 5 - blockCards.Count;
                    var fillers = validProgresses
                        .Except(blockCards) // Беремо слова з інших блоків
                        .OrderBy(x => _random.Next())
                        .Take(needed)
                        .ToList();

                    blockCards.AddRange(fillers);
                }

                // Зберігаємо одне випадкове слово з блоку для фінального завдання
                finalMatchWordsCandidates.Add(blockCards[_random.Next(blockCards.Count)]);

                var blockExercises = new List<BaseExerciseDto>();

                // А. Флеш-картки блоку
                var flashcards = blockCards
                    .Select(c => CreateFlashcard(c, contentMap[c.CardId], isFsrsTarget: true))
                    .OrderBy(x => _random.Next())
                    .ToList();
                blockExercises.AddRange(flashcards);

                // Б. MatchWords для блоку
                MatchWordsExerciseDto? blockMatchWords = null;
                if (blockCards.Count >= 2)
                {
                    blockMatchWords = CreateMatchWords(blockCards, contentMap);
                    blockExercises.Add(blockMatchWords);
                }

                // В. Відбір кандидатів на додаткові вправи
                var extraCandidates = blockCards
                    .Where(c => c.Stability.HasValue && c.Stability.Value >= MinStabilityThreshold)
                    .OrderByDescending(c => c.Stability)
                    .Take(2)
                    .ToList();

                if (extraCandidates.Count == 0)
                {
                    extraCandidates.Add(blockCards[_random.Next(blockCards.Count)]);
                }

                // Г. Генерація додаткових вправ
                var extraExercises = extraCandidates
                    .Select((c, index) => CreatePriorityExercise(c, contentMap[c.CardId], index))
                    .ToList();

                // Д. Розподіл (Вставка)
                foreach (var extra in extraExercises)
                {
                    int fIndex = blockExercises.FindIndex(e => e is FlashcardExerciseDto && e.CardIds.Contains(extra.CardIds[0]));
                    int mIndex = blockMatchWords != null ? blockExercises.IndexOf(blockMatchWords) : -1;

                    int targetIndex = fIndex + 2;

                    if (mIndex != -1 && targetIndex > mIndex)
                    {
                        targetIndex = blockExercises.Count;
                    }
                    else if (targetIndex > blockExercises.Count)
                    {
                        targetIndex = blockExercises.Count;
                    }

                    blockExercises.Insert(targetIndex, extra);
                }

                finalSession.AddRange(blockExercises);
            }

            // 2. ФІНАЛЬНИЙ БЛОК (MatchWords + Буферні Флеш-картки)
            if (validProgresses.Count >= 4)
            {
                var finalCandidatesSet = finalMatchWordsCandidates.DistinctBy(c => c.CardId).ToList();

                while (finalCandidatesSet.Count < 5 && finalCandidatesSet.Count < validProgresses.Count)
                {
                    var randomWord = validProgresses[_random.Next(validProgresses.Count)];
                    if (!finalCandidatesSet.Any(c => c.CardId == randomWord.CardId))
                    {
                        finalCandidatesSet.Add(randomWord);
                    }
                }

                // --- ЗМІНА 2: Буферні флеш-картки перед фінальним MatchWords ---
                // Перемішуємо їх, щоб вони йшли у випадковому порядку
                var bufferFlashcards = finalCandidatesSet.OrderBy(x => _random.Next()).ToList();
                foreach (var candidate in bufferFlashcards)
                {
                    // Важливо: isFsrsTarget = false, щоб не дублювати оцінки для алгоритму
                    finalSession.Add(CreateFlashcard(candidate, contentMap[candidate.CardId], isFsrsTarget: false));
                }

                // Додаємо фінальний MatchWords
                finalSession.Add(CreateMatchWords(finalCandidatesSet, contentMap));
            }

            return finalSession;
        }

        private static FlashcardExerciseDto CreateFlashcard(CardProgress progress, CardContentDetails content, bool isFsrsTarget)
        {
            return new FlashcardExerciseDto
            {
                CardIds = new List<Guid> { progress.CardId },
                Direction = progress.Direction,
                IsFsrsTarget = isFsrsTarget,
                FrontText = content.FrontText,
                BackText = content.BackText,
                ContextExample = content.ContextExample,
                AudioUrl = content.AudioUrl,
                ImageUrl = content.ImageUrl
            };
        }

        private static MatchWordsExerciseDto CreateMatchWords(List<CardProgress> group, Dictionary<Guid, CardContentDetails> contentMap)
        {
            var prompts = group.Select(c => new MatchItemDto
            {
                CardId = c.CardId,
                Text = contentMap[c.CardId].FrontText
            }).ToList();

            var targets = group.Select(c => new MatchItemDto
            {
                CardId = c.CardId,
                Text = contentMap[c.CardId].BackText
            }).ToList();

            ShuffleList(prompts);
            ShuffleList(targets);

            return new MatchWordsExerciseDto
            {
                CardIds = group.Select(c => c.CardId).ToList(),
                IsFsrsTarget = false,
                Prompts = prompts,
                Targets = targets
            };
        }

        private static void ShuffleList<T>(List<T> list)
        {
            var random = new Random();
            int n = list.Count;
            while (n > 1)
            {
                n--;
                int k = random.Next(n + 1);
                T value = list[k];
                list[k] = list[n];
                list[n] = value;
            }
        }

        private static BaseExerciseDto CreatePriorityExercise(CardProgress progress, CardContentDetails content, int candidateIndex)
        {
            bool hasContext = !string.IsNullOrWhiteSpace(content.ContextExample);
            bool tryFillInTheBlank = (candidateIndex % 2 != 0)
                && hasContext
                && content.ContextExample.Contains(content.FrontText, StringComparison.OrdinalIgnoreCase);

            if (tryFillInTheBlank)
            {
                string blankedSentence = content.ContextExample.Replace(content.FrontText, "___", StringComparison.OrdinalIgnoreCase);
                return new FillInTheBlankExerciseDto
                {
                    CardIds = new List<Guid> { progress.CardId },
                    Direction = progress.Direction,
                    IsFsrsTarget = false,
                    SentenceWithBlank = blankedSentence,
                    WordToInsert = content.FrontText,
                    Translation = content.BackText,
                    ImageUrl = content.ImageUrl,
                };
            }
            else
            {
                bool isFrontToBack = progress.Direction == CardDirection.FrontToBack;
                return new WriteWordExerciseDto
                {
                    CardIds = new List<Guid> { progress.CardId },
                    Direction = progress.Direction,
                    IsFsrsTarget = false,
                    PromptText = isFrontToBack ? content.FrontText : content.BackText,
                    TargetWord = isFrontToBack ? content.BackText : content.FrontText,
                    AudioUrl = isFrontToBack ? content.AudioUrl : string.Empty,
                    ImageUrl = content.ImageUrl,
                };
            }
        }
    }
}
