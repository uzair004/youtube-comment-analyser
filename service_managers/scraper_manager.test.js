// scraper testing ----

const { CommentServiceManager } = require('./scraper_manager')

async function main() {
  const videoUrl = 'https://www.youtube.com/watch?v=zvbTDUSz8Cc'
  const commentManager = new CommentServiceManager({
    MAX_COMMENTS_LIMIT: 20,
    MAX_BATCHES_LIMIT: 8,
    MAX_COMMENT_LENGTH: 500,
  })

  let allComments = []

  try {
    // Initial fetch
    let comments = await commentManager.getComments('innerTube', videoUrl, {
      sortOrder: 'TOP_COMMENTS',
    })
    allComments = allComments.concat(commentManager.filterComments(comments))

    console.log(
      `- Comments in this batch: ${commentManager.getCurrentCommentsCount()}`
    )
    console.log(
      `- Total comments count: ${commentManager.getTotalAvailCommentsCount()}`
    )
    console.log(
      `- Total comments so far: ${commentManager.getTotalCommentsFetched()}`
    )

    // Fetch subsequent batches if available
    while (
      (await commentManager.hasMoreComments()) &&
      commentManager.shouldFetchNext()
    ) {
      comments = await commentManager.getNextComments()
      if (comments) {
        allComments = allComments.concat(
          commentManager.filterComments(comments)
        )

        console.log(
          `- Comments in this batch: ${commentManager.getCurrentCommentsCount()}`
        )
        console.log(
          `- Total comments count: ${commentManager.getTotalAvailCommentsCount()}`
        )
        console.log(
          `- Total comments so far: ${commentManager.getTotalCommentsFetched()}`
        )
      } else {
        break
      }
    }

    console.log(
      `Total batches fetched: ${commentManager.getTotalBatchesFetched()}`
    )
    console.log(`Total comments: ${allComments.length}`)
  } catch (error) {
    console.error('Error:', error)
  }
}

main().catch(console.error)
