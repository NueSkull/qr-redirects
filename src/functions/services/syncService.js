const { TableClient } = require("@azure/data-tables");
const ftp = require("basic-ftp");
const { parse } = require("csv-parse");
const { PassThrough } = require("stream");

const connectionString = process.env.AzureWebJobsStorage;
const client = TableClient.fromConnectionString(connectionString, "LinkTable");

async function performSync(context) {
    const ftpClient = new ftp.Client();
    const remotePath = "/Web Files/productpassports/finalurls/productpassportsfinalurl.csv";
    
    try {
        await ftpClient.access({
            host: process.env.FTP_HOST,
            user: process.env.FTP_USER,
            password: process.env.FTP_PASSWORD,
            secure: true
        });

        const fileSize = await ftpClient.size(remotePath).catch(() => null);
        
        if (fileSize === null) {
            throw new Error(`File not found at path: ${remotePath}.`);
        }

        context.log(`File confirmed (${fileSize} bytes). Clearing table...`);

        const entities = client.listEntities();
        for await (const entity of entities) {
            await client.deleteEntity(entity.partitionKey, entity.rowKey);
        }

        const tunnel = new PassThrough();
        const downloadPromise = ftpClient.downloadTo(tunnel, remotePath);
        const parser = tunnel.pipe(parse({ columns: true, skip_empty_lines: true }));

        let currentBatch = [];
        let count = 0;

        for await (const row of parser) {
            currentBatch.push(["create", { 
                partitionKey: "Links", 
                rowKey: row.RowKey, 
                TargetValue: row.TargetValue 
            }]);
            count++;

            if (currentBatch.length === 100) {
                await client.submitTransaction(currentBatch);
                currentBatch = [];
            }
        }
        
        if (currentBatch.length > 0) {
            await client.submitTransaction(currentBatch);
        }

        await downloadPromise;
        return `Sync Successful. Processed ${count} rows.`;
    } finally {
        ftpClient.close();
    }
}

module.exports = { performSync };