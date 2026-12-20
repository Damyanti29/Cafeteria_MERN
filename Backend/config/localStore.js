// Local storage used when no database is set: each collection is a JSON file in Backend/data.
// It supports only the model methods the controllers use, so the same controllers work with MongoDB.
import fs from 'fs'
import path from 'path'
import { randomBytes } from 'crypto'
import { fileURLToPath } from 'url'

export const newId = () => randomBytes(12).toString('hex')

export const checkRequired = (name, required, doc) => {
    for (const field of required) {
        const value = doc[field]
        if (value === undefined || value === null || value === '' || Number.isNaN(value)) {
            throw new Error(`${name}: "${field}" is missing or invalid`)
        }
    }
}

const dataDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data')

// prepare(doc) fills defaults and converts types; seed is written the first time only.
export const createLocalModel = (name, { required, prepare = (doc) => doc, seed = [] }) => {
    const file = path.join(dataDir, `${name}.json`)

    const write = (docs) => {
        fs.mkdirSync(dataDir, { recursive: true })
        fs.writeFileSync(file, JSON.stringify(docs, null, 2))
    }
    const read = () => {
        if (!fs.existsSync(file)) write(seed)
        return JSON.parse(fs.readFileSync(file, 'utf8'))
    }

    return class LocalModel {
        constructor(doc) {
            Object.assign(this, prepare({ _id: newId(), ...doc }))
        }

        async save() {
            checkRequired(name, required, this)
            write([...read(), { ...this }])
            return this
        }

        static async find(filter = {}) {
            return read().filter((doc) => Object.entries(filter).every(([key, value]) => doc[key] === value))
        }

        static async findOne(filter) {
            return read().find((doc) => Object.entries(filter).every(([key, value]) => doc[key] === value)) ?? null
        }

        static async findById(id) {
            return this.findOne({ _id: id })
        }

        static async findByIdAndUpdate(id, changes) {
            write(read().map((doc) => (doc._id === id ? { ...doc, ...changes } : doc)))
        }

        static async findByIdAndDelete(id) {
            write(read().filter((doc) => doc._id !== id))
        }
    }
}
