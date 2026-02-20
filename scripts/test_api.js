import 'dotenv/config';

async function testFetchTokens() {
    const wallet = '0x74564845e5AdfC5b83b20A462562834197f7DfdF';

    try {
        console.log('Testing health check...');
        const healthRes = await fetch('http://localhost:3001/api/health');
        console.log('Health Status:', healthRes.status);
        console.log('Health Body:', await healthRes.text());

        console.log(`Fetching tokens for wallet: ${wallet}`);
        const res = await fetch(`http://localhost:3001/api/tokens?wallet=${wallet}`);

        if (!res.ok) {
            console.error(`Error: ${res.status} ${res.statusText}`);
            const text = await res.text();
            console.error(text);
            return;
        }

        const data = await res.json();
        console.log('Success! Tokens found:');
        console.log(JSON.stringify(data, null, 2));
    } catch (error) {
        console.error('Fetch failed details:', error.cause || error);
    }
}

testFetchTokens();
