import { MongoClient } from 'mongodb';
import { DB_NAME, URI, COLLECTION } from '../config/index.js';

let _client = null;
let _connectPromise = null;

export async function getClient() {
  if (!_client) {
    if (!URI) {
      throw new Error('MONGODB_ATLAS_URI is not configured');
    }
    _client = new MongoClient(URI);
  }
  if (!_connectPromise) {
    _connectPromise = _client.connect();
  }
  await _connectPromise;
  return _client;
}

export async function getDb() {
  const client = await getClient();
  return client.db(DB_NAME);
}

export async function getCollection(name = COLLECTION) {
  const database = await getDb();
  return database.collection(name);
}

export async function closeDb() {
  if (_client) {
    await _client.close();
    _client = null;
    _connectPromise = null;
  }
}
