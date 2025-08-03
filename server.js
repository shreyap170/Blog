const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const { body, validationResult } = require('express-validator');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-here';

// Middleware
app.use(cors());
app.use(express.json());

// In-memory database (for simplicity - in production, use PostgreSQL)
let users = [];
let articles = [];
let userIdCounter = 1;
let articleIdCounter = 1;

// Utility functions
const generateToken = (userId) => {
    return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '24h' });
};

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid or expired token' });
        }
        req.user = user;
        next();
    });
};

// Routes

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        message: 'Blog Management Backend API',
        version: '1.0.0',
        endpoints: {
            'POST /register': 'Register a new user',
            'POST /login': 'Login user',
            'GET /articles': 'Get all articles (with search and pagination)',
            'POST /articles': 'Create new article (authenticated)',
            'GET /articles/:id': 'Get specific article',
            'PUT /articles/:id': 'Update article (authenticated, owner only)',
            'DELETE /articles/:id': 'Delete article (authenticated, owner only)',
            'GET /users/me': 'Get current user profile'
        }
    });
});

// User Registration
app.post('/register', [
    body('username').isLength({ min: 3 }).withMessage('Username must be at least 3 characters'),
    body('email').isEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').optional().isIn(['user', 'admin']).withMessage('Role must be user or admin')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { username, email, password, role = 'user' } = req.body;

    // Check if user already exists
    const existingUser = users.find(u => u.username === username || u.email === email);
    if (existingUser) {
        return res.status(400).json({ error: 'Username or email already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const newUser = {
        id: userIdCounter++,
        username,
        email,
        password: hashedPassword,
        role,
        createdAt: new Date().toISOString()
    };

    users.push(newUser);

    res.status(201).json({
        message: 'User registered successfully',
        user: {
            id: newUser.id,
            username: newUser.username,
            email: newUser.email,
            role: newUser.role,
            createdAt: newUser.createdAt
        }
    });
});

// User Login
app.post('/login', [
    body('username').notEmpty().withMessage('Username required'),
    body('password').notEmpty().withMessage('Password required')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { username, password } = req.body;

    // Find user
    const user = users.find(u => u.username === username);
    if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate token
    const token = generateToken(user.id);

    res.json({
        message: 'Login successful',
        token,
        user: {
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role
        }
    });
});

// Get current user profile
app.get('/users/me', authenticateToken, (req, res) => {
    const user = users.find(u => u.id === req.user.userId);
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }

    res.json({
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt
    });
});

// Get all articles (with search, filtering, and pagination)
app.get('/articles', (req, res) => {
    const { search, author, date, page = 1, limit = 10 } = req.query;
    let filteredArticles = [...articles];

    // Search functionality
    if (search) {
        filteredArticles = filteredArticles.filter(article =>
            article.title.toLowerCase().includes(search.toLowerCase()) ||
            article.content.toLowerCase().includes(search.toLowerCase())
        );
    }

    // Filter by author
    if (author) {
        filteredArticles = filteredArticles.filter(article =>
            article.author.toLowerCase().includes(author.toLowerCase())
        );
    }

    // Filter by date
    if (date) {
        const filterDate = new Date(date).toDateString();
        filteredArticles = filteredArticles.filter(article =>
            new Date(article.createdAt).toDateString() === filterDate
        );
    }

    // Sort by creation date (newest first)
    filteredArticles.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const paginatedArticles = filteredArticles.slice(startIndex, endIndex);

    res.json({
        articles: paginatedArticles,
        pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(filteredArticles.length / limit),
            totalArticles: filteredArticles.length,
            hasNext: endIndex < filteredArticles.length,
            hasPrev: startIndex > 0
        }
    });
});

// Create new article
app.post('/articles', authenticateToken, [
    body('title').isLength({ min: 1 }).withMessage('Title is required'),
    body('content').isLength({ min: 1 }).withMessage('Content is required')
], (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { title, content } = req.body;
    const user = users.find(u => u.id === req.user.userId);

    const newArticle = {
        id: articleIdCounter++,
        title,
        content,
        author: user.username,
        authorId: user.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    articles.push(newArticle);

    res.status(201).json({
        message: 'Article created successfully',
        article: newArticle
    });
});

// Get specific article
app.get('/articles/:id', (req, res) => {
    const articleId = parseInt(req.params.id);
    const article = articles.find(a => a.id === articleId);

    if (!article) {
        return res.status(404).json({ error: 'Article not found' });
    }

    res.json(article);
});

// Update article
app.put('/articles/:id', authenticateToken, [
    body('title').optional().isLength({ min: 1 }).withMessage('Title cannot be empty'),
    body('content').optional().isLength({ min: 1 }).withMessage('Content cannot be empty')
], (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const articleId = parseInt(req.params.id);
    const article = articles.find(a => a.id === articleId);

    if (!article) {
        return res.status(404).json({ error: 'Article not found' });
    }

    // Check if user is the author or admin
    const user = users.find(u => u.id === req.user.userId);
    if (article.authorId !== req.user.userId && user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized to update this article' });
    }

    // Update article
    const { title, content } = req.body;
    if (title) article.title = title;
    if (content) article.content = content;
    article.updatedAt = new Date().toISOString();

    res.json({
        message: 'Article updated successfully',
        article
    });
});

// Delete article
app.delete('/articles/:id', authenticateToken, (req, res) => {
    const articleId = parseInt(req.params.id);
    const articleIndex = articles.findIndex(a => a.id === articleId);

    if (articleIndex === -1) {
        return res.status(404).json({ error: 'Article not found' });
    }

    const article = articles[articleIndex];
    const user = users.find(u => u.id === req.user.userId);

    // Check if user is the author or admin
    if (article.authorId !== req.user.userId && user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized to delete this article' });
    }

    articles.splice(articleIndex, 1);

    res.json({ message: 'Article deleted successfully' });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Blog Management Backend running on port ${PORT}`);
});

module.exports = app;

