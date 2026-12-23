/**
 * LLM provider router.
 *
 * Any one of these keys is enough. When several are set, providers are tried
 * in this order and a failing one (rate limit, outage, bad output) falls
 * through to the next.
 */
const { generateText, Output } = require('ai')
const { createGoogleGenerativeAI } = require('@ai-sdk/google')
const { createGroq } = require('@ai-sdk/groq')
const { createCerebras } = require('@ai-sdk/cerebras')
const { LLMError, ERROR_CODES } = require('../../constants/errors')
const { llmLogger } = require('../../api/lib/logger')

const PROVIDERS = [
  {
    id: 'google',
    keyVar: 'GEMINI_API_KEY',
    modelVar: 'GEMINI_MODEL',
    defaultModel: 'gemini-flash-lite-latest',
    create: createGoogleGenerativeAI,
  },
  {
    id: 'groq',
    keyVar: 'GROQ_API_KEY',
    modelVar: 'GROQ_MODEL',
    defaultModel: 'openai/gpt-oss-20b',
    create: createGroq,
  },
  {
    id: 'cerebras',
    keyVar: 'CEREBRAS_API_KEY',
    modelVar: 'CEREBRAS_MODEL',
    defaultModel: 'gpt-oss-120b',
    create: createCerebras,
  },
]

function configuredProviders(env = process.env) {
  return PROVIDERS.filter((p) => env[p.keyVar]?.trim()).map((p) => ({
    id: p.id,
    modelId: env[p.modelVar]?.trim() || p.defaultModel,
    model: () =>
      p.create({ apiKey: env[p.keyVar].trim() })(
        env[p.modelVar]?.trim() || p.defaultModel
      ),
  }))
}

function isConfigured() {
  return configuredProviders().length > 0
}

function getStatus() {
  return configuredProviders().map(({ id, modelId }) => ({
    provider: id,
    model: modelId,
  }))
}

/**
 * Ask the first working provider for output matching a Zod object schema.
 * `check` may throw to reject a well-formed but unusable answer, which moves
 * on to the next provider.
 */
async function generateStructured({
  schema,
  prompt,
  check = () => {},
  providers = configuredProviders(),
  generate = generateText,
}) {
  if (providers.length === 0) {
    throw new LLMError(
      'No LLM key configured. Set GEMINI_API_KEY, GROQ_API_KEY or CEREBRAS_API_KEY in .env (all have free tiers), then restart.',
      ERROR_CODES.LLM_NOT_CONFIGURED
    )
  }

  let lastError
  for (const provider of providers) {
    const startedAt = Date.now()
    try {
      const { output } = await generate({
        model: provider.model(),
        output: Output.object({ schema }),
        prompt,
        maxRetries: 2,
        abortSignal: AbortSignal.timeout(90_000),
      })
      check(output)
      llmLogger.info(
        {
          event: 'llm_ok',
          provider: provider.id,
          model: provider.modelId,
          latencyMs: Date.now() - startedAt,
        },
        'LLM request resolved'
      )
      return output
    } catch (error) {
      lastError = error
      llmLogger.warn(
        { event: 'llm_failed', provider: provider.id, message: error.message },
        'LLM provider failed'
      )
    }
  }

  throw new LLMError(
    `Every configured LLM provider failed. Last error: ${lastError.message}`,
    ERROR_CODES.LLM_ALL_PROVIDERS_EXHAUSTED,
    true
  )
}

module.exports = { generateStructured, isConfigured, getStatus }
