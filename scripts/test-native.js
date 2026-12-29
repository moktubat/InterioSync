
import dotenv from "dotenv";
import { MongoClient } from "mongodb";

dotenv.config();

async function test() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.error("MONGODB_URI is missing from .env");
    return;
  }

  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 15000,
    connectTimeoutMS: 10000,
  });

  try {
    console.log("Testing native MongoDB driver...");

    await client.connect();

    console.log("CONNECTED SUCCESSFULLY!");

    const result = await client.db("admin").command({ ping: 1 });

    console.log("Ping result:", result);
  } catch (error) {
    console.error("Connection failed:");
    console.error(error);
  } finally {
    await client.close().catch(() => {});
  }
}

test();
