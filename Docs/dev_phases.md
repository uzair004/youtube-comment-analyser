# Phase 1
- Process only top level comments
- Store only top level comments
- Use one or two scrapper
- Place a limit on how big video can be scrapped (if needed)
![diagram-export-09-10-2024-00_55_51](https://github.com/user-attachments/assets/a6fc14fe-62ff-4b5f-878c-835e23e54b83)

# Phase 2
- Process all comments
- Process comments using hybrid approach for models
i.e Top comments using accurate service (external service or self hosted models like Hugging Face transformer on EC2 or AWS SageMaker)
    remaining using VADER or TextBlob
- Incase of lambda timeout and memory issues, scrap data in batches.
i.e Use EventBridge to scrape batch of data and process those, add those to appropriate place.
On every batch fire next batch event in event bridge.
Once all batches are complete, trigger a lambda that would get the aggregate response from db, s3 link and notify to user via sockets or some other event driven mechanism or use polling from frontend.
