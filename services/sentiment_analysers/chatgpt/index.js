// Enum for emotions
const Emotions = Object.freeze({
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
  AGREEMENT_SUPPORT: 'Agreement/Support',
  AGREEING: 'Agreeing',
  SUPPORTING: 'Supporting',
  AFFIRMING: 'Affirming',
  QUESTIONS: 'Questions',
  CLARIFYING_QUESTIONS: 'Clarifying Questions',
  CURIOSITY: 'Curiosity',
  REQUEST_FOR_MORE_INFO: 'Request for More Information',
  SUGGESTIONS_REQUESTS: 'Suggestions/Requests',
  FEATURE_REQUESTS: 'Feature Requests',
  VIDEO_SUGGESTIONS: 'Video Suggestions',
  SPAM_PROMOTION: 'Spam/Promotion',
  PROMOTIONAL_COMMENTS: 'Promotional Comments',
  UNRELATED_CONTENT: 'Unrelated Content',
  ENGAGEMENT_LIKES: 'Engagement (Likes, Thanks)',
  THANKS: 'Thanks',
  SHOUTOUTS: 'Shoutouts',
  ENGAGEMENT_BOOST: 'Engagement Boost',
  TROLLING_PROVOCATION: 'Trolling/Provocation',
  TROLLING: 'Trolling',
  PROVOCATIVE_REMARKS: 'Provocative Remarks',
})

// Main function to analyze comments using ChatGPT
async function analyzeCommentsWithChatGPT(
  commentsArray,
  includeComment = false
) {
  const OPENAI_API_KEY = 'your-openai-api-key' // Replace with your actual OpenAI API key
  const analysisResults = []

  for (let i = 0; i < commentsArray.length; i++) {
    const comment = commentsArray[i]
    const prompt = createPrompt(comment)

    const chatGPTResponse = await fetchChatGPTResponse(prompt, OPENAI_API_KEY)
    const { emotion, certainty } = parseChatGPTResponse(chatGPTResponse)

    const resultObject = {
      index: i,
      emotion: Emotions[emotion] || 'Unknown',
      certainty: parseFloat(certainty),
    }

    if (includeComment) {
      resultObject.comment = comment
    }

    analysisResults.push(resultObject)
  }

  return analysisResults
}

// Function to create a prompt for ChatGPT
function createPrompt(comment) {
  return `Detect the emotion from the following YouTube comment: "${comment}". Provide a JSON response with the following structure:
    {
      "emotion": "<one of the predefined emotions>",
      "certainty": "<number from 0 to 1>"
    }`
}

// Function to fetch response from ChatGPT API
async function fetchChatGPTResponse(prompt, apiKey) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo-0301',
      messages: [{ role: 'user', content: prompt }],
    }),
  })

  return response.json()
}

// Function to parse the response from ChatGPT
function parseChatGPTResponse(data) {
  const { emotion, certainty } = JSON.parse(data.choices[0].message.content)
  return { emotion, certainty }
}

// Example usage
;(async () => {
  const comments = [
    'Thank you. It was an awesome Podcast with too much learning.',
    'Very interesting and informative.',
    'Too much technical, sab upar se guzar.',
  ]

  const result = await analyzeCommentsWithChatGPT(comments, false) // Set true if you want to include original comments
  console.log(result)
})()
