const { EMOTION_ENUMS } = require('../../../constants/emotions')

// Main function to analyze multiple comments using ChatGPT in bulk
async function gptAnalyser(commentsArray, includeComment = false) {
  const OPENAI_API_KEY = process.env.OPENAI_API_KEY

  const prompt = createPrompt(commentsArray)

  const chatGPTResponse = await callChatGPT(prompt, OPENAI_API_KEY)

  // Parse response and map to original comments
  const analysisResults = parseChatGPTResponse(
    chatGPTResponse,
    commentsArray,
    includeComment
  )

  return analysisResults
}

function createPrompt(commentsArray) {
  const formattedComments = commentsArray
    .map((comment, index) => {
      return `${index + 1}. "${comment}"`
    })
    .join('\n')

  return `Detect the emotion from the following YouTube comments and provide a JSON array response with the following structure for each comment:
    [
      {
        "index": <index of the comment in the original array>,
        "emotion": "<one of the predefined emotions>",
        "certainty": "<number from 0 to 1>"
      }
    ] for each comment, corresponding to the original order.
    Comments:
    ${formattedComments}`
}

async function callChatGPT(prompt, apiKey) {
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

// Function to parse bulk response from ChatGPT
function parseChatGPTResponse(data, commentsArray, includeComment) {
  const responseArray = JSON.parse(data.choices[0].message.content)
  return responseArray.map((response, index) => {
    const resultObject = {
      index: response.index, // Use index to map to original comment
      emotion: EMOTION_ENUMS[response.emotion] || 'Unknown',
      certainty: parseFloat(response.certainty),
    }

    if (includeComment) {
      resultObject.comment = commentsArray[response.index]
    }

    return resultObject
  })
}

// // Example usage
// ;(async () => {
//   const comments = [
//     'Thank you. It was an awesome Podcast with too much learning.',
//     'Very interesting and informative.',
//     'Too much technical, sab upar se guzar.',
//   ]

//   const result = await gptAnalyser(comments, true) // Set true if you want to include original comments
//   console.log(result)
// })()

module.exports = { gptAnalyser }
