const { Innertube, Log } = require('youtubei.js')

// The parser logs a page of text whenever YouTube ships a new UI element
Log.setLevel(Log.Level.NONE)

let client

/** One shared YouTube client; retried on the next call if creation fails. */
function createClient() {
  client ??= Innertube.create({ retrieve_player: false }).catch((error) => {
    client = undefined
    throw error
  })
  return client
}

module.exports = { createClient }
