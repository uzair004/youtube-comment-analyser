const { Table, Entity } = require('dynamodb-toolbox')
const { schema } = require('dynamodb-toolbox/schema')
const { string } = require('dynamodb-toolbox/attributes/string')
const { number } = require('dynamodb-toolbox/attributes/number')
const { boolean } = require('dynamodb-toolbox/attributes/boolean')
const { map } = require('dynamodb-toolbox/attributes/map')
const { list } = require('dynamodb-toolbox/attributes/list')
const { set } = require('dynamodb-toolbox/attributes/set')
const DynamoDB = require('aws-sdk/clients/dynamodb')

const dbConfig = {
  region: process.env.AWS_REGION || 'us-east-1',
  // Add other config as needed
}

// Initialize DynamoDB client
const DocumentClient = new DynamoDB.DocumentClient(dbConfig)

// Define the Table
const YTAnalyzerTable = new Table({
  name: 'youtube-analyzer',
  partitionKey: 'PK',
  sortKey: 'SK',
  //   indexes: {
  // GSI1: { partitionKey: 'GSI1PK', sortKey: 'GSI1SK' },
  //   },
  DocumentClient,
})

// Channel schema definition
const channelSchema = schema({
  id: string(),
  name: string(),
  url: string(),
})

// Thumbnail schema definition
const thumbnailSchema = schema({
  url: string(),
  width: number(),
  height: number(),
})

// Embed schema definition
const embedSchema = schema({
  html: string(),
  width: number(),
  height: number(),
  iframeUrl: string(),
})

// Define the Video entity
const Video = new Entity({
  name: 'Video',
  table: YTAnalyzerTable,
  timestamps: true,

  attributes: {
    // Key attributes
    PK: string({ partitionKey: true, default: ({ id }) => `VIDEO#${id}` }),
    SK: string({ sortKey: true, default: () => `A` }),

    // GSI attributes
    // GSI1PK: string({ default: ({ channel_id }) => `CHANNEL#${channel_id}` }),
    // GSI1SK: string({ default: ({ id }) => `VIDEO#${id}` }),

    // Required attributes
    id: string({ required: true }),
    title: string({ required: true }),

    // Optional attributes
    duration: number(),
    short_description: string(),
    allow_ratings: boolean(),
    view_count: number({ default: 0 }),
    author_name: string(),

    // Boolean flags
    is_private: boolean({ default: false }),
    is_live: boolean({ default: false }),
    is_live_content: boolean({ default: false }),
    is_crawlable: boolean({ default: false }),
    is_family_safe: boolean({ default: true }),

    // Channel related attributes
    channel_id: string(),
    channel: map({ schema: channelSchema }),

    // Content metadata
    category: string(),
    like_count: number({ default: 0 }),
    keywords: set({ elementType: string() }),
    tags: set({ elementType: string() }),

    // Media attributes
    thumbnails: list({
      items: map({ schema: thumbnailSchema }),
    }),
    embed: map({ schema: embedSchema }),

    // System fields
    entityType: string({
      required: true,
      default: 'video',
    }),

    status: string({
      default: 'ACTIVE',
      validate: (value) => ['ACTIVE', 'DELETED', 'HIDDEN'].includes(value),
    }),

    // Timestamps handled by timestamps: true
    createdAt: string(),
    updatedAt: string(),
  },

  // Additional configuration
  typePrefix: 'VIDEO',
  autoParse: true,
  autoExecute: true,
})

// Service layer methods
const VideoService = {
  async createVideo(videoInfo) {
    try {
      return await Video.put(videoInfo)
    } catch (error) {
      console.error('[VideoService.createVideo]:', error)
      throw new Error(`Failed to create video: ${error.message}`)
    }
  },

  async getVideoById(videoId) {
    try {
      return await Video.get({ id: videoId })
    } catch (error) {
      console.error('[VideoService.getVideoById]:', error)
      throw new Error(`Failed to get video: ${error.message}`)
    }
  },
}

module.exports = {
  YTAnalyzerTable,
  Video,
  VideoService,
}
