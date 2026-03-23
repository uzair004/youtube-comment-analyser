const path = require('path')
const { createRouter } = require('pennyllm')
const { llmLogger } = require('../../api/lib/logger')

let _router = null

async function initRouter() {
  const configPath = path.resolve(__dirname, '../../pennyllm.config.yaml')

  _router = await createRouter(configPath)

  // Wire event hooks to pino structured logging
  _router.onChainResolved((e) => {
    llmLogger.info({
      event: 'chain_resolved',
      model: e.resolvedModel,
      position: e.chainPosition,
      fallback: e.fallbackUsed,
      latencyMs: e.latencyMs,
    }, 'LLM request resolved')
  })

  _router.onFallbackTriggered((e) => {
    llmLogger.warn({
      event: 'fallback_triggered',
      from: e.fromModel,
      to: e.toModel,
      reason: e.reason,
    }, 'LLM fallback triggered')
  })

  _router.onProviderDepleted((e) => {
    llmLogger.error({
      event: 'provider_depleted',
      provider: e.provider,
    }, 'LLM provider depleted')
  })

  _router.onError((e) => {
    llmLogger.error({
      event: 'llm_error',
      provider: e.provider,
      message: e.message,
    }, 'LLM error')
  })

  return _router
}

function getRouter() {
  if (!_router) throw new Error('LLM router not initialized. Call initRouter() first.')
  return _router
}

async function closeRouter() {
  if (_router) {
    await _router.close()
    _router = null
  }
}

module.exports = { initRouter, getRouter, closeRouter }
