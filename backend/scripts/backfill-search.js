require('dotenv').config();
const mongoose = require('mongoose');
const { backfill } = require('../services/searchService');
(async () => { await mongoose.connect(process.env.MONGO_URI); console.log(await backfill()); await mongoose.disconnect(); })().catch((error) => { console.error(error); process.exitCode = 1; });
