const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function testAPI() {
    console.log('Testing Blog Management Backend API');
    console.log('=' .repeat(50));

    try {
        // Test 1: Register a new user
        console.log('\n1. Testing User Registration');
        const registerData = {
            username: 'testuser',
            email: 'test@example.com',
            password: 'testpassword123',
            role: 'user'
        };

        const registerResponse = await axios.post(`${BASE_URL}/register`, registerData);
        console.log(`Status: ${registerResponse.status}`);
        console.log(`Response:`, registerResponse.data);

        // Test 2: Login
        console.log('\n2. Testing User Login');
        const loginData = {
            username: 'testuser',
            password: 'testpassword123'
        };

        const loginResponse = await axios.post(`${BASE_URL}/login`, loginData);
        console.log(`Status: ${loginResponse.status}`);
        console.log(`Response:`, loginResponse.data);

        const token = loginResponse.data.token;
        const headers = { Authorization: `Bearer ${token}` };

        // Test 3: Create an article
        console.log('\n3. Testing Create Article');
        const articleData = {
            title: 'My First Blog Post',
            content: 'This is the content of my first blog post. It contains some interesting information about web development.'
        };

        const createResponse = await axios.post(`${BASE_URL}/articles`, articleData, { headers });
        console.log(`Status: ${createResponse.status}`);
        console.log(`Response:`, createResponse.data);

        const articleId = createResponse.data.article.id;

        // Test 4: Get all articles
        console.log('\n4. Testing Get All Articles');
        const articlesResponse = await axios.get(`${BASE_URL}/articles`);
        console.log(`Status: ${articlesResponse.status}`);
        console.log(`Response:`, articlesResponse.data);

        // Test 5: Get specific article
        console.log(`\n5. Testing Get Article ${articleId}`);
        const articleResponse = await axios.get(`${BASE_URL}/articles/${articleId}`);
        console.log(`Status: ${articleResponse.status}`);
        console.log(`Response:`, articleResponse.data);

        // Test 6: Update article
        console.log(`\n6. Testing Update Article ${articleId}`);
        const updateData = {
            title: 'Updated Blog Post Title',
            content: 'This is the updated content of my blog post.'
        };

        const updateResponse = await axios.put(`${BASE_URL}/articles/${articleId}`, updateData, { headers });
        console.log(`Status: ${updateResponse.status}`);
        console.log(`Response:`, updateResponse.data);

        // Test 7: Search articles
        console.log('\n7. Testing Search Articles');
        const searchResponse = await axios.get(`${BASE_URL}/articles?search=updated`);
        console.log(`Status: ${searchResponse.status}`);
        console.log(`Response:`, searchResponse.data);

        // Test 8: Get user profile
        console.log('\n8. Testing Get User Profile');
        const profileResponse = await axios.get(`${BASE_URL}/users/me`, { headers });
        console.log(`Status: ${profileResponse.status}`);
        console.log(`Response:`, profileResponse.data);

        // Test 9: Delete article
        console.log(`\n9. Testing Delete Article ${articleId}`);
        const deleteResponse = await axios.delete(`${BASE_URL}/articles/${articleId}`, { headers });
        console.log(`Status: ${deleteResponse.status}`);
        console.log(`Response:`, deleteResponse.data);

        console.log('\n✅ All tests completed successfully!');

    } catch (error) {
        if (error.response) {
            console.log(`❌ Error: ${error.response.status}`);
            console.log(`Response:`, error.response.data);
        } else if (error.request) {
            console.log('❌ Error: Could not connect to the API. Make sure the server is running on http://localhost:3000');
        } else {
            console.log('❌ Error:', error.message);
        }
    }
}

// Install axios if not already installed
const { exec } = require('child_process');
exec('npm list axios', (error, stdout, stderr) => {
    if (error) {
        console.log('Installing axios...');
        exec('npm install axios', (installError) => {
            if (installError) {
                console.log('Failed to install axios. Please run: npm install axios');
            } else {
                testAPI();
            }
        });
    } else {
        testAPI();
    }
});

