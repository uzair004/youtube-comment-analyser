const { EMOTION_ENUMS, emotionsList } = require('../../../constants/emotions')
const { AnalysisResult } = require('../../../comment/analysed_comment_result')

class ChatGPTService {
  constructor(apiKey) {
    this.apiKey = apiKey
  }

  async analyzeComments(commentsArray) {
    const prompt = this.createPrompt(commentsArray)
    // console.log(`prompt: `, prompt)
    const response = await this.invokeService(prompt)
    return this.parse(response, commentsArray)
  }

  createPrompt(commentsArray) {
    const formattedComments = commentsArray
      .map((comment, index) => `${index}. "${comment}"`)
      .join('\n')

    return `Classify following YouTube comments per one of following emotions:${emotionsList}  and provide a JSON array response with the following structure for each comment:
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

  async invokeService(prompt) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        temperature: 0,
        top_p: 1,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    return response.json()
  }

  parse(data, commentsArray) {
    const responseArray = JSON.parse(data.choices[0].message.content)
    return responseArray.map((response) => {
      return {
        ...new AnalysisResult(
          response.index,
          EMOTION_ENUMS[response.emotion.toUpperCase()],
          parseFloat(response.certainty)
        ),
        comment: commentsArray[response.index],
      }
    })
  }
}

module.exports = { ChatGPTService }
