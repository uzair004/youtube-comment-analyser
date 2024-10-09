require('dotenv').config();  // Load environment variables from .env
const { Innertube } = require('youtubei.js');  // Import youtubei.js package
const axios = require('axios');

// Function to scrape YouTube comments using youtubei.js
async function scrapeYouTubeComments(videoId) {
    try {

        const youtube = await Innertube.create(/* options */);

        const comments = await youtube.getComments(videoId);


        // console.log(comments)
        return comments.contents[0].comment.content.text

        return comments.contents.map(comment => {
            return comment.comment.content.text
        })

    } catch (error) {
        console.error('Error fetching YouTube comments:', error);
        return [];
    }
}

// // Function to categorize comments using Jina AI Reader API
// async function categorizeComments(comments) {
//     const categorizedComments = {
//         funny: [],
//         informative: [],
//         critique: []
//     };

//     for (let comment of comments) {
//         const { username, content } = comment;

//         try {
//             const response = await axios.post('https://r.jina.ai/', {
//                 data: content,
//                 params: {
//                     apikey: process.env.JINA_AI_API_KEY  // Use your Jina AI API key from .env
//                 }
//             });

//             console.log(response)

//             // Example logic: Assume Jina AI returns an emotion in the response
//             const emotion = response.data.emotion;  // Adjust according to Jina AI's response structure

//             if (emotion === 'funny') {
//                 categorizedComments.funny.push({ username, comment: content });
//             } else if (emotion === 'informative') {
//                 categorizedComments.informative.push({ username, comment: content });
//             } else if (emotion === 'critique') {
//                 categorizedComments.critique.push({ username, comment: content });
//             }
//         } catch (error) {
//             console.error('Error with Jina AI API:', error);
//         }
//     }

//     return categorizedComments;
// }

// Main function to execute scraping and categorization
async function main() {
    const videoUrl = 'https://www.youtube.com/watch?v=_WprtiBCNfk';
    const videoId = videoUrl.split('v=')[1];  // Extract video ID from URL

    // Step 1: Scrape YouTube comments
    const comments = await scrapeYouTubeComments(videoId);

    // Step 2: Categorize the comments using Jina AI
    // const categorizedComments = await categorizeComments(comments);

    // Step 3: Output the categorized comments in the desired JSON format
    // console.log(JSON.stringify(categorizedComments, null, 2));
}

main();
