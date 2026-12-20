// Chooses where data is kept:
//   DATABASE_URL set -> Neon (PostgreSQL)
//   MONGO_URI set    -> MongoDB
//   neither          -> JSON files in Backend/data
import 'dotenv/config'
import { createLocalModel } from './localStore.js'
import { createNeonModel } from './neonStore.js'

export const storage = process.env.DATABASE_URL ? 'neon' : process.env.MONGO_URI ? 'mongo' : 'local'

export const createModel = (name, options, createMongoModel) => {
    if (storage === 'neon') return createNeonModel(name, options)
    if (storage === 'mongo') return createMongoModel()
    return createLocalModel(name, options)
}
