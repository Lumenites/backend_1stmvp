require('dotenv').config();   // <-- this loads .env file

const express = require('express');
const mongoose = require('mongoose');
const config = require('./config');
const bodyParser = require('body-parser');

const app = express();
app.use(bodyParser.json());

const authRoutes = require('./routes/auth');
const planRoutes = require('./routes/plans');
const meRoutes = require('./routes/me');



app.use('/plans', planRoutes);
app.use('/me', meRoutes);

// routes
app.use('/auth', authRoutes);

mongoose.connect(config.mongoUri)
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(config.port, () => console.log(`Server running on port ${config.port}`));
  })
  .catch(err => console.error(err));
