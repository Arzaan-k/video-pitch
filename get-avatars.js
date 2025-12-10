async function getAvatars() {
    try {
        const response = await fetch('https://api.heygen.com/v2/avatars', {
            headers: {
                'X-Api-Key': 'sk_V2_hgu_kRhDTxxDeoy_C1K5wPoDAKT7U1KSvujOo9E2Wy3tbVqH'
            }
        });

        const data = await response.json();
        console.log(JSON.stringify(data, null, 2));

        // Filter and show male avatars
        if (data.data && data.data.avatars) {
            console.log('\n\n=== AVAILABLE AVATARS (First 10) ===');
            data.data.avatars.slice(0, 10).forEach(a => {
                console.log(`ID: ${a.avatar_id}`);
                console.log(`Name: ${a.avatar_name || 'N/A'}`);
                console.log(`---`);
            });
        }
    } catch (error) {
        console.error('Error:', error.message);
    }
}

getAvatars();
