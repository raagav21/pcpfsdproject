const express = require('express');      // Express helps us create a web server
const mongoose = require('mongoose');    // Mongoose helps us talk to MongoDB
const cors = require('cors');            // CORS allows frontend to talk to backend
require('dotenv').config();              // Loads your .env file (secret config)

const app = express();
app.use(cors());                         // Allow cross-origin requests
app.use(express.json());                 // Allow app to read JSON data from requests

// Serve static frontend files
app.use(express.static('Knowledge Base project/frontend'));

// Tell the app where to find route files
app.use('/api/auth', require('./routes/auth'));
app.use('/api/articles', require('./routes/articles'));

// Serve index.html for root route and client-side routing
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/Knowledge Base project/frontend/index.html');
});

// Connect to MongoDB, then start the server
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(process.env.PORT || 5000, () =>
      console.log(`Server running on port ${process.env.PORT || 5000}`)
    );
  })
  .catch(err => console.error(err));