// Define a common response shape
class AnalysisResult {
  constructor(index, emotion, certainty) {
    this.index = index // Index of the comment in the original array
    this.emotion = emotion // Assigned emotion
    this.certainty = certainty // Certainty level for the assigned emotion
  }
}

module.exports = { AnalysisResult }
