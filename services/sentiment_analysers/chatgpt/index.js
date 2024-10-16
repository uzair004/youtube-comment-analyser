require('dotenv').config()

const { ChatGPTService } = require('./chatgpt')

module.exports = { ChatGPTService }

// testing ----------------

const { readFile } = require('fs/promises')

;(async () => {
  const comments = JSON.parse(
    await readFile('services/sentiment_analysers/chatgpt/model_inputs.json')
  )

  const firstXComments = []
  firstXComments.push(comments[0])
  firstXComments.push(comments[1])
  firstXComments.push(comments[2])

  const chatgptService = new ChatGPTService(process.env.OPEN_AI_API_KEY)
  const analysedComments = await chatgptService.analyzeComments(firstXComments)
  console.log(`analysedComments: `, analysedComments)
})()
