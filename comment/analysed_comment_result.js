// Define a common response shape
class AnalysisResult {
  constructor(emotion, certainty) {
    this.emotion = emotion // Assigned emotion
    this.certainty = certainty // Certainty level for the assigned emotion
  }
}

module.exports = { AnalysisResult }
