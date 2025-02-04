// Load environment variables from .env file
require("dotenv").config();
const PORT = process.env.PORT || 3001;
const frontendUrl = process.env.FRONTEND_URL;
console.log(frontendUrl);

// Import Modules
const connectToDatabase = require("./config/dbConfig");

const express = require("express");

const app = express();

app.use(express.json());
//app.use(cors({ origin: frontendUrl, credentials: true }));
//app.use(sessionConfig);

// Connect to Mongodb
connectToDatabase();

app.listen(PORT, () => {
  console.log(`Server listening on ${PORT}`);
});
