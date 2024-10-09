## NLP Solutions for Sentiment/Emotion Analysis

## Models
- AWS Comprehend (require custom data to handle new emotions)
- Hugging Face Models
    1. j-hartmann/emotion-english-distilroberta-base (some emotions already exist, may need more data for custom emotions)
    2. https://github.com/pysentimiento/pysentimiento (built for social media tasks, require deployement & may need some training data)

## Services
- openAI 3.5 (around $0.002 per 1k tokens (which equates to roughly 500-700 words)
- Hugging Face Inference API -> free tier with up to 30,000 tokens per month (around 15,000 words). After that, it's pay-per-use (confirmation required)
- Cohere API
- LLaMA Self Hosted
- Aleph Alpha -> free tier with 100,000 characters per month,
