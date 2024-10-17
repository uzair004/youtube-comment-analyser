## NLP Solutions for Sentiment/Emotion Analysis

## Models
- AWS Comprehend (require custom data to handle new emotions)
- Hugging Face Models
    1. ~~`j-hartmann/emotion-english-distilroberta-base` (pre-trained on specific sentiment categories (usually positive/negative/neutral). They wouldn't be able to classify into our custom emotion categories without fine-tuning.)~~
    2. ~~https://github.com/pysentimiento/pysentimiento (built for social media tasks, doesn't have other emotions then postive, negative, neutral)~~
    3. [facebook/bart-large-mnli](https://huggingface.co/facebook/bart-large-mnli) (zero-shot-classification)

## Services
- openAI 3.5 (around $0.002 per 1k tokens (which equates to roughly 500-700 words)
- Hugging Face Inference API -> free tier with up to 30,000 tokens per month (around 15,000 words). After that, it's pay-per-use (confirmation required)
- Cohere API
- LLaMA Self Hosted
