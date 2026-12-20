// Neon (PostgreSQL) storage, used when DATABASE_URL is set.
// Offers the same model methods as localStore.js, so the controllers do not change.
import pg from 'pg'
import { checkRequired, newId } from './localStore.js'

// Amounts are stored as DOUBLE PRECISION because pg returns NUMERIC columns as strings.
const TABLES = {
    users: {
        _id: 'TEXT PRIMARY KEY',
        name: 'TEXT NOT NULL',
        email: 'TEXT NOT NULL UNIQUE',
        password: 'TEXT NOT NULL',
        cartData: "JSONB NOT NULL DEFAULT '{}'",
    },
    foods: {
        _id: 'TEXT PRIMARY KEY',
        name: 'TEXT NOT NULL',
        description: 'TEXT NOT NULL',
        price: 'DOUBLE PRECISION NOT NULL',
        image: 'TEXT NOT NULL',
        category: 'TEXT NOT NULL',
    },
    orders: {
        _id: 'TEXT PRIMARY KEY',
        userId: 'TEXT NOT NULL',
        items: 'JSONB NOT NULL',
        amount: 'DOUBLE PRECISION NOT NULL',
        address: 'JSONB NOT NULL',
        status: 'TEXT NOT NULL',
        date: 'TIMESTAMPTZ NOT NULL',
        payment: 'BOOLEAN NOT NULL',
    },
}

const seeds = {}
let pool

const columnsOf = (table) => Object.keys(TABLES[table])
const selectList = (table) => columnsOf(table).map((column) => `"${column}"`).join(', ')

// Column names go into the SQL text, so only names listed in TABLES are ever accepted.
const column = (table, name) => {
    if (!Object.hasOwn(TABLES[table], name)) throw new Error(`Unknown column "${name}" in ${table}`)
    return `"${name}"`
}
const toParam = (table, name, value) => (TABLES[table][name].startsWith('JSONB') ? JSON.stringify(value) : value)

const insert = (client, table, doc) => {
    const names = columnsOf(table).filter((name) => doc[name] !== undefined)
    return client.query(
        `INSERT INTO ${table} (${names.map((name) => column(table, name)).join(', ')})
         VALUES (${names.map((_, i) => `$${i + 1}`).join(', ')})`,
        names.map((name) => toParam(table, name, doc[name])),
    )
}

// Creates missing tables. A table's starting rows are added only when the table is first created,
// so food that was deleted later does not come back after a restart.
export const connectNeon = async () => {
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5, connectionTimeoutMillis: 15000 })
    // Neon closes idle connections when it sleeps; without this handler that would stop the server.
    pool.on('error', (error) => console.error('Database connection closed:', error.message))

    const client = await pool.connect()
    try {
        await client.query('BEGIN')
        await client.query('SELECT pg_advisory_xact_lock(727001)')
        for (const [table, columns] of Object.entries(TABLES)) {
            const { rows } = await client.query('SELECT to_regclass($1) IS NOT NULL AS found', [table])
            if (rows[0].found) continue
            const definitions = Object.entries(columns).map(([name, type]) => `"${name}" ${type}`)
            await client.query(`CREATE TABLE ${table} (seq BIGSERIAL, ${definitions.join(', ')})`)
            for (const doc of seeds[table] ?? []) await insert(client, table, doc)
        }
        await client.query('COMMIT')
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {})
        throw error
    } finally {
        client.release()
    }
}

export const createNeonModel = (table, { required, prepare = (doc) => doc, seed = [] }) => {
    seeds[table] = seed

    return class NeonModel {
        constructor(doc) {
            Object.assign(this, prepare({ _id: newId(), ...doc }))
        }

        async save() {
            checkRequired(table, required, this)
            await insert(pool, table, this)
            return this
        }

        static async find() {
            return (await pool.query(`SELECT ${selectList(table)} FROM ${table} ORDER BY seq`)).rows
        }

        static async findOne(filter) {
            const names = Object.keys(filter)
            const where = names.map((name, i) => `${column(table, name)} = $${i + 1}`).join(' AND ')
            const { rows } = await pool.query(
                `SELECT ${selectList(table)} FROM ${table} WHERE ${where} LIMIT 1`,
                names.map((name) => filter[name]),
            )
            return rows[0] ?? null
        }

        static async findById(id) {
            return this.findOne({ _id: id })
        }

        static async findByIdAndUpdate(id, changes) {
            const names = Object.keys(changes)
            const set = names.map((name, i) => `${column(table, name)} = $${i + 2}`).join(', ')
            await pool.query(
                `UPDATE ${table} SET ${set} WHERE "_id" = $1`,
                [id, ...names.map((name) => toParam(table, name, changes[name]))],
            )
        }

        static async findByIdAndDelete(id) {
            await pool.query(`DELETE FROM ${table} WHERE "_id" = $1`, [id])
        }
    }
}
