// Enum for EMOTION_ENUMS
const allEmotions = Object.freeze({
  JOY: 'Joy',
  FUNNY: 'Funny',
  AMUSED: 'Amused',
  ENTERTAINED: 'Entertained',
  SURPRISE: 'Surprise',
  AMAZED: 'Amazed',
  IMPRESSED: 'Impressed',
  CONFUSED: 'Confused',
  ANGER: 'Anger',
  FRUSTRATED: 'Frustrated',
  ANNOYED: 'Annoyed',
  OFFENDED: 'Offended',
  CRITIQUE_DISCONTENT: 'Critique/Discontent',
  CONSTRUCTIVE_CRITICISM: 'Constructive Criticism',
  NEGATIVE_FEEDBACK: 'Negative Feedback',
  DISAPPROVAL: 'Disapproval',
  SADNESS: 'Sadness',
  DISAPPOINTED: 'Disappointed',
  HEARTBROKEN: 'Heartbroken',
  FEAR_ANXIETY: 'Fear/Anxiety',
  CONCERNED: 'Concerned',
  AFRAID: 'Afraid',
  LOVE_ADMIRATION: 'Love/Admiration',
  PRAISING: 'Praising',
  INSPIRED: 'Inspired',
  INFORMATIVE: 'Informative',
  INSIGHTFUL: 'Insightful',
  EDUCATIONAL: 'Educational',
  CLARIFYING: 'Clarifying',
  AGREEING: 'Agreeing',
  SUPPORTING: 'Supporting',
  AFFIRMING: 'Affirming',
  QUESTIONS: 'Questions',
  CURIOSITY: 'Curiosity',
  REQUEST: 'Request for More Information',
  SUGGESTION: 'Suggestions/Requests',
  VIDEO_SUGGESTIONS: 'Video Suggestions',
  PROMOTION: 'Promotional Comments',
  UNRELATED_CONTENT: 'Unrelated Content',
  THANKS: 'Thanks',
  SHOUTOUTS: 'Shoutouts',
  TROLLING_PROVOCATION: 'Trolling/Provocation',
})

// gemini list

const emotion_gemini = {
  JOY: 'Positive reactions reflecting humor or enjoyment, important for understanding audience engagement.',
  SURPRISE:
    'Reactions to unexpected content, ranging from amazement to confusion, indicating content clarity or impact.',
  ANGER:
    'Negative emotional reactions such as dissatisfaction or offense, important for identifying controversial content.',
  CRITIQUE:
    'Non-emotional evaluative feedback, crucial for understanding where improvements are needed.',
  SADNESS:
    'Negative emotions like disappointment, indicating unmet expectations or emotional impact.',
  FEAR: 'Reactions related to safety, misinformation, or sensitive content, which can signal concerns among viewers.',
  LOVE: 'Positive emotional reactions, reflecting admiration for the content or creator, often motivating or inspiring the audience.',
  INFORMATIVE:
    'Comments providing factual information, explanations, or useful insights, particularly relevant for educational or tutorial videos.',
  AGREEMENT:
    'Comments expressing agreement with the content or other users, useful for understanding audience consensus.',
  QUESTIONS:
    'Reflects viewers’ need for more information or clarification, highlighting areas where content might be unclear.',
  SUGGESTIONS:
    'Audience suggestions for future content or improvements, providing valuable input for content creators.',
  SPAM: "Comments that don't contribute to meaningful discussion or are purely promotional, helping to filter irrelevant content.",
  ENGAGEMENT:
    'Reflects simple interactions like thanking the creator or boosting engagement, which don’t add deep insights but show audience involvement.',
  TROLLING:
    'Comments aimed at provoking emotional responses without contributing value, essential for maintaining productive discussions.',
}

// chatgpt list

const emotions_chatgpt = {
  JOY: 'Joy',
  FUNNY: 'Funny',
  SURPRISE: 'Surprise',
  AMAZED: 'Amazed',
  IMPRESSED: 'Impressed',
  CONFUSED: 'Confused',
  ANGER: 'Anger',
  IRRITATED: 'Irritated',
  OFFENDED: 'Offended',
  CRITIQUE: 'Critique',
  CONSTRUCTIVE_CRITICISM: 'Constructive Criticism',
  NEGATIVE_FEEDBACK: 'Negative Feedback',
  DISCONTENT: 'Discontent',
  SADNESS: 'Sadness',
  DISAPPOINTED: 'Disappointed',
  HEARTBROKEN: 'Heartbroken',
  FEAR: 'Fear',
  CONCERNED: 'Concerned',
  LOVE: 'Love',
  PRAISING: 'Praising',
  INFORMATIVE: 'Informative',
  INSIGHTFUL: 'Insightful',
  AGREEMENT: 'Agreement',
  SUPPORTING: 'Supporting',
  QUESTIONS: 'Questions',
  CLARIFYING_QUESTIONS: 'Clarifying Questions',
  SUGGESTIONS: 'Suggestions',
  FEATURE_REQUESTS: 'Feature Requests',
  SPAM: 'Spam',
  ENGAGEMENT: 'Engagement',
  THANKS: 'Thanks',
  TROLLING: 'Trolling',
  PROVOCATIVE_REMARKS: 'Provocative Remarks',
}

// cohere list
const emotions_cohere = {
  PROMOTION: '',
  SPAM: '',
  JOY: 'Positive emotions reflecting humor, enjoyment, and lightheartedness.',
  SURPRISE:
    'Reactions to unexpected content, ranging from amazement to confusion.',
  SADNESS:
    'Negative emotions indicating disappointment, sorrow, or unmet expectations.',
  FEAR: 'Emotions related to safety concerns, apprehension, or discomfort.',
  LOVE: 'Positive emotional reactions, reflecting admiration, appreciation, and inspiration.',
  INFORMATIVE:
    'Comments providing valuable information, explanations, or insights.',
  AGREEMENT: 'Comments expressing agreement, support, or affirmation.',
  QUESTIONS:
    'Comments seeking clarification, curiosity, or additional information.',
  SUGGESTIONS:
    'Audience suggestions for future content, improvements, or ideas.',
  IRRELEVANT:
    'Comments that are off-topic, promotional, or do not contribute to meaningful discussion.',
  GRATITUDE: 'Comments expressing gratitude, thanks, or acknowledgment.',
  PROVOCATION:
    'Comments aimed at provoking emotional responses without adding value.',
}

const emotionsList = Object.keys(emotions_cohere).map((key) => key)

const EMOTION_ENUMS = emotions_cohere

module.exports = { EMOTION_ENUMS, emotionsList }
