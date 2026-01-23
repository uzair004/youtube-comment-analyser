const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function createVideo(youtubeId, title, totalComments) {
  return prisma.video.upsert({
    where: { youtubeId },
    update: { title, totalComments, analyzedAt: new Date() },
    create: { youtubeId, title, totalComments },
  })
}

async function saveComments(videoId, comments) {
  const operations = comments.map((comment) =>
    prisma.comment.upsert({
      where: { youtubeCommentId: comment.comment_id },
      update: {
        text: comment.text,
        authorName: comment.author_details?.name,
        authorId: comment.author_details?.id,
        likeCount: comment.like_count || 0,
        replyCount: comment.reply_count || 0,
        isPinned: comment.is_pinned || false,
        isMember: comment.is_member || false,
        authorIsChannelOwner: comment.author_is_channel_owner || false,
        emotion: comment.emotion,
        certainty: comment.certainty,
      },
      create: {
        videoId,
        youtubeCommentId: comment.comment_id,
        text: comment.text,
        authorName: comment.author_details?.name,
        authorId: comment.author_details?.id,
        likeCount: comment.like_count || 0,
        replyCount: comment.reply_count || 0,
        isPinned: comment.is_pinned || false,
        isMember: comment.is_member || false,
        authorIsChannelOwner: comment.author_is_channel_owner || false,
        emotion: comment.emotion,
        certainty: comment.certainty,
      },
    })
  )

  return prisma.$transaction(operations)
}

async function getVideoByYoutubeId(youtubeId) {
  return prisma.video.findUnique({
    where: { youtubeId },
    include: {
      comments: {
        orderBy: { likeCount: 'desc' },
      },
    },
  })
}

async function getVideoById(id) {
  return prisma.video.findUnique({
    where: { id: parseInt(id) },
    include: {
      comments: {
        orderBy: { likeCount: 'desc' },
      },
    },
  })
}

async function getAllVideos() {
  return prisma.video.findMany({
    orderBy: { analyzedAt: 'desc' },
    include: {
      _count: {
        select: { comments: true },
      },
    },
  })
}

async function getEmotionSummary(videoId) {
  const comments = await prisma.comment.groupBy({
    by: ['emotion'],
    where: { videoId: parseInt(videoId) },
    _count: { emotion: true },
  })

  return comments.reduce((acc, item) => {
    if (item.emotion) {
      acc[item.emotion] = item._count.emotion
    }
    return acc
  }, {})
}

async function disconnect() {
  await prisma.$disconnect()
}

module.exports = {
  prisma,
  createVideo,
  saveComments,
  getVideoByYoutubeId,
  getVideoById,
  getAllVideos,
  getEmotionSummary,
  disconnect,
}
