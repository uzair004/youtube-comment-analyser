// import all services implementation

const { gptAnalyser } = require('./chatgpt')

// Example usage
;(async () => {
  const comments = [
    'Thank you. It was an awesome Podcast with too much learning.',
    'Very interesting and informative.',
    'Too much technical, sab upar se guzar.',
  ]

  const result = await gptAnalyser(comments, true) // Set true if you want to include original comments
  console.log(result)
})()
